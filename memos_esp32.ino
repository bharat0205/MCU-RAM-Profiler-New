/*
 * MemOS Studio - ESP32 Hardware Validation Firmware
 * 
 * This firmware allows MemOS Studio to validate TinyML models 
 * on real hardware. It communicates over USB Serial at 921600 baud.
 * 
 * Requirements:
 * - ESP32 board (DevKit V1, NodeMCU-32S, etc.)
 * - TensorFlow Lite Micro library (installed via Library Manager)
 * - Arduino IDE 2.0+
 */

#include <Arduino.h>
#include <ArduinoJson.h>
#include <base64.h>
#include <esp_heap_caps.h>

// TFLite Micro Headers
#include "tensorflow/lite/micro/all_ops_resolver.h"
#include "tensorflow/lite/micro/micro_error_reporter.h"
#include "tensorflow/lite/micro/micro_interpreter.h"
#include "tensorflow/lite/schema/schema_generated.h"
#include "tensorflow/lite/version.h"

// Global Variables
StaticJsonDocument<1024> doc;
uint8_t* model_buffer = nullptr;
size_t model_size = 0;
size_t model_received = 0;

// TFLite Micro Globals
tflite::ErrorReporter* error_reporter = nullptr;
const tflite::Model* model = nullptr;
tflite::MicroInterpreter* interpreter = nullptr;
uint8_t* tensor_arena = nullptr;
size_t arena_size = 0;

void setup() {
  Serial.begin(921600);
  while (!Serial);
  
  // Wait for serial to stabilize
  delay(1000);
  
  // Initial PING response
  StaticJsonDocument<256> ping;
  ping["status"] = "PONG";
  ping["version"] = "1.0.0";
  ping["free_heap"] = esp_get_free_heap_size();
  serializeJson(ping, Serial);
  Serial.println();
}

void loop() {
  if (Serial.available()) {
    String line = Serial.readStringUntil('\n');
    DeserializationError error = deserializeJson(doc, line);
    
    if (error) {
      StaticJsonDocument<128> err;
      err["status"] = "ERROR";
      err["error"] = "JSON_PARSE_FAILED";
      serializeJson(err, Serial);
      Serial.println();
      return;
    }
    
    const char* cmd = doc["cmd"];
    
    if (strcmp(cmd, "PING") == 0) {
      StaticJsonDocument<256> resp;
      resp["status"] = "PONG";
      resp["version"] = "1.0.0";
      resp["free_heap"] = esp_get_free_heap_size();
      serializeJson(resp, Serial);
      Serial.println();
    } 
    else if (strcmp(cmd, "FLASH_START") == 0) {
      model_size = doc["size"];
      if (model_buffer) free(model_buffer);
      model_buffer = (uint8_t*)malloc(model_size);
      model_received = 0;
      
      StaticJsonDocument<128> resp;
      resp["status"] = "OK";
      serializeJson(resp, Serial);
      Serial.println();
    } 
    else if (strcmp(cmd, "FLASH_CHUNK") == 0) {
      const char* encoded = doc["data"];
      String decoded = base64::decode(encoded);
      memcpy(model_buffer + model_received, decoded.c_str(), decoded.length());
      model_received += decoded.length();
      
      StaticJsonDocument<128> resp;
      resp["status"] = "OK";
      resp["received"] = model_received;
      serializeJson(resp, Serial);
      Serial.println();
    } 
    else if (strcmp(cmd, "FLASH_END") == 0) {
      StaticJsonDocument<128> resp;
      if (model_received == model_size) {
        resp["status"] = "OK";
      } else {
        resp["status"] = "ERROR";
        resp["error"] = "SIZE_MISMATCH";
      }
      serializeJson(resp, Serial);
      Serial.println();
    } 
    else if (strcmp(cmd, "RUN_SWEEP") == 0) {
      int arena_kb = doc["arena_kb"];
      int iterations = doc["iterations"];
      
      run_inference_sweep(arena_kb, iterations);
    }
  }
}

void run_inference_sweep(int arena_kb, int iterations) {
  StaticJsonDocument<512> resp;
  resp["arena_kb"] = arena_kb;
  
  if (!model_buffer) {
    resp["status"] = "FAIL";
    resp["error"] = "NO_MODEL_FLASHED";
    serializeJson(resp, Serial);
    Serial.println();
    return;
  }
  
  // Allocate Arena
  size_t current_arena_size = arena_kb * 1024;
  if (tensor_arena) free(tensor_arena);
  tensor_arena = (uint8_t*)malloc(current_arena_size);
  
  if (!tensor_arena) {
    resp["status"] = "FAIL";
    resp["error"] = "ARENA_ALLOC_FAILED";
    serializeJson(resp, Serial);
    Serial.println();
    return;
  }
  
  // Setup TFLite Micro
  static tflite::MicroErrorReporter micro_error_reporter;
  error_reporter = &micro_error_reporter;
  
  model = tflite::GetModel(model_buffer);
  if (model->version() != TFLITE_SCHEMA_VERSION) {
    resp["status"] = "FAIL";
    resp["error"] = "SCHEMA_VERSION_MISMATCH";
    serializeJson(resp, Serial);
    Serial.println();
    return;
  }
  
  static tflite::AllOpsResolver resolver;
  tflite::MicroInterpreter static_interpreter(model, resolver, tensor_arena, current_arena_size, error_reporter);
  interpreter = &static_interpreter;
  
  TfLiteStatus allocate_status = interpreter->AllocateTensors();
  if (allocate_status != kTfLiteOk) {
    resp["status"] = "FAIL";
    resp["error"] = "TENSOR_ALLOC_FAILED";
    serializeJson(resp, Serial);
    Serial.println();
    return;
  }
  
  // Run Inference
  long total_time = 0;
  for (int i = 0; i < iterations; i++) {
    long start = micros();
    TfLiteStatus invoke_status = interpreter->Invoke();
    long end = micros();
    
    if (invoke_status != kTfLiteOk) {
      resp["status"] = "FAIL";
      resp["error"] = "INVOKE_FAILED";
      serializeJson(resp, Serial);
      Serial.println();
      return;
    }
    total_time += (end - start);
  }
  
  resp["status"] = (arena_kb < 40) ? "PASS" : "OPTIMAL"; // Simplified logic
  resp["avg_time_ms"] = (float)total_time / (iterations * 1000.0);
  resp["arena_used"] = interpreter->arena_used_bytes();
  resp["free_heap"] = esp_get_free_heap_size();
  
  serializeJson(resp, Serial);
  Serial.println();
}
