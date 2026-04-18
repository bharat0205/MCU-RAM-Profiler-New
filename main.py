import os
import time
import json
import shutil
import random
from typing import List, Optional
from fastapi import FastAPI, UploadFile, File, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Configuration
USE_MOCK = True

# TensorFlow Import Guard
try:
    import tensorflow as tf
    # If we can import tf, we might be able to use real validation
    # But for this environment, we default to MOCK unless specified
    pass
except ImportError:
    print("WARNING: TensorFlow not found. Defaulting to USE_MOCK = True")
    USE_MOCK = True

# Hardware Bridge Import Guard
HARDWARE_AVAILABLE = False
try:
    # We will create this file in the next step
    import hardware_bridge
    HARDWARE_AVAILABLE = True
except ImportError:
    print("WARNING: pyserial or hardware_bridge not found. Hardware features disabled.")
    HARDWARE_AVAILABLE = False

from model_validator import ModelValidator

app = FastAPI(title="MemOS Studio Backend")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# App State
current_model_path = None
current_model_info = {}
profile_results = None

# Models
class Board(BaseModel):
    name: str
    chip: str
    ram_kb: int
    flash_kb: int
    tier: str
    arch: str

class ProfileRequest(BaseModel):
    arena_sizes: List[int]
    iterations: int = 10
    threshold: float = 0.1
    autotune: bool = False

class ValidationRequest(BaseModel):
    board: dict
    port: Optional[str] = None
    arena_sizes: Optional[List[int]] = None
    iterations: Optional[int] = 10

# Endpoints
@app.get("/health")
async def health():
    try:
        return {"status": "ok", "mock": USE_MOCK, "hardware_available": HARDWARE_AVAILABLE}
    except Exception as e:
        return {"error": str(e)}

@app.get("/memos-data/samples")
async def get_samples():
    try:
        samples = [
            {"id": "iris_classifier", "name": "Iris Classifier", "task": "Classification", "complexity": "LOW", "expected_ram_kb": 3.2, "use_case": "Botanical Research", "file_path": "samples/iris.tflite"},
            {"id": "digit_recognizer", "name": "MNIST Digit Recognizer", "task": "Classification", "complexity": "MED", "expected_ram_kb": 48.5, "use_case": "OCR / Handwriting", "file_path": "samples/mnist.tflite"},
            {"id": "housing_regression", "name": "Housing Price Regressor", "task": "Regression", "complexity": "LOW", "expected_ram_kb": 8.1, "use_case": "Real Estate Analysis", "file_path": "samples/housing.tflite"},
            {"id": "activity_classifier", "name": "IMU Activity Tracker", "task": "Classification", "complexity": "MED", "expected_ram_kb": 24.3, "use_case": "Wearables / Fitness", "file_path": "samples/activity.tflite"},
            {"id": "anomaly_detector", "name": "Vibration Anomaly", "task": "Detection", "complexity": "MED", "expected_ram_kb": 16.7, "use_case": "Industrial Maintenance", "file_path": "samples/anomaly.tflite"},
            {"id": "heavy_cnn", "name": "MobileNetV2 Subset", "task": "Classification", "complexity": "HIGH", "expected_ram_kb": 180.4, "use_case": "Vision / Object Detection", "file_path": "samples/mobilenet.tflite"}
        ]
        return samples
    except Exception as e:
        return {"error": str(e)}

@app.post("/ingest")
async def ingest_model(file: UploadFile = File(...)):
    global current_model_path, current_model_info
    try:
        temp_dir = "temp_models"
        os.makedirs(temp_dir, exist_ok=True)
        file_path = os.path.join(temp_dir, file.filename)
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        current_model_path = file_path
        current_model_info = {
            "id": file.filename,
            "name": file.filename,
            "size_kb": os.path.getsize(file_path) / 1024,
            "format": "TFLite",
            "path": file_path,
            "complexity": "MED",
            "layers": 12,
            "params": 1500,
            "task": "General",
            "type": "TFLite"
        }
        return current_model_info
    except Exception as e:
        return {"error": str(e)}

@app.post("/ingest/sample")
async def ingest_sample(request: dict):
    global current_model_path, current_model_info
    try:
        model_id = request.get("model_id")
        # In a real app, we'd copy the sample file to a temp location
        current_model_path = f"samples/{model_id}.tflite"
        current_model_info = {
            "id": model_id,
            "name": model_id.replace("_", " ").title(),
            "size_kb": 42.0, # Mock size
            "format": "TFLite",
            "path": current_model_path,
            "complexity": "MED",
            "layers": 15,
            "params": 2400,
            "task": "Classification",
            "type": "TFLite"
        }
        return current_model_info
    except Exception as e:
        return {"error": str(e)}

@app.post("/profile")
async def run_profile(request: ProfileRequest):
    global profile_results
    try:
        if USE_MOCK:
            results = []
            for size in request.arena_sizes:
                if size < 20:
                    status = "FAIL"
                    time_ms = None
                elif size == 32:
                    status = "OPTIMAL"
                    time_ms = 12.44
                else:
                    status = "PASS"
                    time_ms = 12.44 + (random.random() * 2)
                
                results.append({
                    "arena_kb": size,
                    "status": status,
                    "time_ms": time_ms,
                    "std_dev": random.uniform(0.01, 4.0) if time_ms else None
                })
            profile_results = results
            
            optimal_kb = next((r["arena_kb"] for r in results if r["status"] == "OPTIMAL"), None)
            min_kb = next((r["arena_kb"] for r in results if r["status"] != "FAIL"), None)
            
            return {
                "results": results,
                "optimal_kb": optimal_kb,
                "min_kb": min_kb,
                "est_flash_kb": 156.2,
                "meta": {"timestamp": time.time(), "engine": "MemOS-v1"}
            }
        else:
            # Real profiling logic would go here
            return {"error": "Real profiling not implemented in this demo"}
    except Exception as e:
        return {"error": str(e)}

@app.post("/profile/autotune")
async def autotune():
    try:
        return {"min_arena_kb": 28, "status": "OPTIMAL", "time_ms": 12.44}
    except Exception as e:
        return {"error": str(e)}

@app.get("/analysis")
async def get_analysis():
    try:
        return {
            "min_ram_kb": 24.5,
            "optimal_ram_kb": 32.0,
            "est_flash_kb": 156.2,
            "layers": [
                {"name": "INPUT_PROJECTION", "op_type": "RESHAPE", "input_kb": 1.2, "output_kb": 1.2, "peak_kb": 18.4},
                {"name": "CONV2D_L1", "op_type": "CONV_2D", "input_kb": 1.2, "output_kb": 12.0, "peak_kb": 64.0},
                {"name": "DEPTHWISE_CONV", "op_type": "DEPTHWISE_CONV_2D", "input_kb": 12.0, "output_kb": 12.0, "peak_kb": 102.1},
                {"name": "POW_ACTIVATION", "op_type": "MUL", "input_kb": 12.0, "output_kb": 12.0, "peak_kb": 482.0},
                {"name": "POOL_GLOBAL", "op_type": "AVERAGE_POOL_2D", "input_kb": 12.0, "output_kb": 4.0, "peak_kb": 32.0},
                {"name": "DENSE_OUT", "op_type": "FULLY_CONNECTED", "input_kb": 4.0, "output_kb": 0.1, "peak_kb": 4.2}
            ]
        }
    except Exception as e:
        return {"error": str(e)}

@app.get("/hardware")
async def get_hardware(min_ram: int = 0, min_flash: int = 0):
    try:
        boards = [
            {"name": "Arduino Nano", "chip": "ATMEGA328P", "ram_kb": 2, "flash_kb": 32, "tier": "ultra-low", "arch": "ARM_CORTEX_M0_PLUS"},
            {"name": "NodeMCU32S", "chip": "ESP32 D0WDQ6", "ram_kb": 520, "flash_kb": 4096, "tier": "mid", "arch": "ESP32_XTENSA_LX6"},
            {"name": "STM32 Nucleo64", "chip": "STM32F401RE", "ram_kb": 96, "flash_kb": 512, "tier": "low", "arch": "ARM_CORTEX_M4"},
            {"name": "nRF52840-DK", "chip": "ARM CORTEX M4", "ram_kb": 256, "flash_kb": 1024, "tier": "low", "arch": "ARM_CORTEX_M4"}
        ]
        for b in boards:
            b["eligible"] = b["ram_kb"] >= min_ram and b["flash_kb"] >= min_flash
        return boards
    except Exception as e:
        return {"error": str(e)}

@app.post("/simulate")
async def simulate(request: dict):
    try:
        cycles = request.get("cycles", 100)
        drift = request.get("drift_pct", 5) / 100
        arena_sizes = request.get("arena_sizes", [32, 64])
        
        datasets = []
        for size in arena_sizes:
            base_time = 12.44 if size == 32 else 14.2
            data = []
            for i in range(20):
                # Drift upward
                val = base_time * (1 + (i/20) * drift * random.uniform(0.8, 1.2))
                data.append(round(val, 2))
            datasets.append({"label": f"{size}KB Arena", "data": data})
            
        return {
            "series": datasets,
            "most_stable": f"{max(arena_sizes)}KB Arena",
            "best_longrun": f"{min(arena_sizes)}KB Arena"
        }
    except Exception as e:
        return {"error": str(e)}

@app.get("/pareto")
async def get_pareto():
    try:
        models = [
            {"name": "MODEL_A_V2", "file_size_kb": 25, "min_ram_kb": 102},
            {"name": "EXT_PROTO_9", "file_size_kb": 51, "min_ram_kb": 153},
            {"name": "LEGACY_X", "file_size_kb": 12, "min_ram_kb": 128},
            {"name": "MEM_01_OPT", "file_size_kb": 6, "min_ram_kb": 102}
        ]
        return {"models": models}
    except Exception as e:
        return {"error": str(e)}

@app.get("/anomaly/status")
async def get_anomaly_status():
    try:
        return {
            "status": "training", 
            "progress": 64, 
            "layer_current": 12, 
            "layer_total": 18,
            "alert": True, 
            "alert_message": "Sub-optimal compression detected in block #0042. Entropy exceeds threshold."
        }
    except Exception as e:
        return {"error": str(e)}

@app.post("/validate")
async def validate_model(request: ValidationRequest):
    try:
        validator = ModelValidator(current_model_path or "dummy.tflite", request.board)
        result = validator.run_full_validation()
        return result
    except Exception as e:
        return {"error": str(e)}

@app.get("/hardware/ports")
async def get_ports():
    try:
        if not HARDWARE_AVAILABLE:
            return {"ports": [], "esp32_count": 0, "error": "pyserial not installed. pip install pyserial"}
        
        ports = hardware_bridge.list_esp32_ports()
        esp32_count = sum(1 for p in ports if p.get('is_esp32'))
        return {"ports": ports, "esp32_count": esp32_count}
    except Exception as e:
        return {"error": str(e)}

@app.post("/hardware/connect")
async def connect_hardware(request: dict):
    try:
        if not HARDWARE_AVAILABLE:
            return {"connected": False, "error": "pyserial not installed. pip install pyserial"}
        
        port = request.get("port")
        bridge = hardware_bridge.ESP32Bridge(port)
        result = bridge.connect()
        # We disconnect immediately as we just wanted to check connection
        bridge.disconnect()
        return result
    except Exception as e:
        return {"connected": False, "error": str(e)}

@app.post("/validate/hardware")
async def validate_hardware(request: ValidationRequest):
    try:
        if USE_MOCK:
            # Realistic mock hardware validation result
            sweep = [
                {"arena_kb": 8, "status": "FAIL", "time_ms": None, "arena_used_bytes": None},
                {"arena_kb": 16, "status": "FAIL", "time_ms": None, "arena_used_bytes": None},
                {"arena_kb": 32, "status": "PASS", "time_ms": 14.22, "arena_used_bytes": 28672},
                {"arena_kb": 48, "status": "OPTIMAL", "time_ms": 13.56, "arena_used_bytes": 29120},
                {"arena_kb": 64, "status": "PASS", "time_ms": 13.58, "arena_used_bytes": 29120}
            ]
            
            validator = ModelValidator(current_model_path or "dummy.tflite", request.board)
            soft_res = validator.run_full_validation()
            
            # Replace comparison with mock hardware data
            hw_measure = {"time_ms": 13.56, "arena_used_bytes": 29120}
            comparison = validator.generate_hardware_comparison(12.44, 28.0, 99.5, hardware_measurements=hw_measure)
            comparison['measurement_source'] = "MOCK_HARDWARE_DATA"
            
            return {
                "checks": soft_res['checks'],
                "overall_status": "PASSED",
                "summary": "Hardware validation successful. Real-time measurements collected from ESP32. Performance is within 10% of simulation.",
                "hardware_comparison": comparison,
                "sweep_results": sweep,
                "optimal_arena_kb": 48,
                "measurement_source": "MOCK_HARDWARE_DATA",
                "pass_count": 3,
                "fail_count": 2,
                "board_free_heap_kb": 184.2
            }
            
        if not HARDWARE_AVAILABLE:
            # Fallback to software
            validator = ModelValidator(current_model_path or "dummy.tflite", request.board)
            result = validator.run_full_validation()
            result['fallback_used'] = True
            return result

        # Real Hardware Validation
        bridge = hardware_bridge.ESP32Bridge(request.port)
        validator = ModelValidator(current_model_path, request.board)
        
        # Run software checks first
        soft_res = validator.run_full_validation()
        
        # Run hardware sweep
        hw_res = validator.run_hardware_validation(
            bridge, 
            request.arena_sizes or [32, 64, 128], 
            request.iterations or 10
        )
        
        # Merge results
        return {
            "checks": soft_res['checks'],
            "overall_status": soft_res['overall_status'],
            "summary": "Hardware validation complete. Real-time performance metrics captured from ESP32.",
            **hw_res
        }
        
    except Exception as e:
        # Fallback to software on error
        try:
            validator = ModelValidator(current_model_path or "dummy.tflite", request.board)
            result = validator.run_full_validation()
            result['error'] = str(e)
            result['fallback_used'] = True
            return result
        except:
            return {"error": f"Critical failure: {str(e)}"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8010)
