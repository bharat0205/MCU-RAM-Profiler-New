import time
import json
import base64
import serial
import serial.tools.list_ports

def list_esp32_ports():
    """
    Scans for serial ports and identifies ESP32 boards using common Vendor IDs.
    """
    ports = serial.tools.list_ports.comports()
    result = []
    for p in ports:
        # Common ESP32 USB-to-Serial chips: CP210x, CH340
        is_esp32 = False
        if p.vid in [0x10C4, 0x1A86, 0x0403]: # CP210x, CH340, FTDI
            is_esp32 = True
            
        result.append({
            "path": p.device,
            "name": p.description,
            "hwid": p.hwid,
            "is_esp32": is_esp32
        })
    return result

class ESP32Bridge:
    def __init__(self, port=None, baud=921600):
        self.port = port
        self.baud = baud
        self.ser = None

    def connect(self):
        """
        Connects to the ESP32 and waits for it to wake up.
        """
        if not self.port:
            # Auto-detect
            ports = list_esp32_ports()
            esp32_ports = [p['path'] for p in ports if p['is_esp32']]
            if not esp32_ports:
                raise Exception("No ESP32 board detected. Please specify a port.")
            self.port = esp32_ports[0]

        try:
            self.ser = serial.Serial(self.port, self.baud, timeout=2)
            # ESP32 resets on serial connection. Wait for boot.
            time.sleep(3) 
            self.ser.flushInput()
            
            # Send PING
            self.ser.write(b'{"cmd":"PING"}\n')
            line = self.ser.readline().decode('utf-8').strip()
            if not line:
                raise Exception("No response from board. Is the firmware flashed?")
            
            resp = json.loads(line)
            if resp.get('status') == 'PONG':
                return {
                    "connected": True,
                    "info": {
                        "port": self.port,
                        "version": resp.get('version', '1.0'),
                        "heap": resp.get('free_heap', 0) // 1024
                    }
                }
            else:
                raise Exception(f"Unexpected response: {line}")
        except Exception as e:
            if self.ser: self.ser.close()
            raise e

    def disconnect(self):
        if self.ser:
            self.ser.close()
            self.ser = None

    def flash_model(self, model_path):
        """
        Sends the model file to the ESP32 in chunks.
        """
        if not self.ser: self.connect()
        
        with open(model_path, 'rb') as f:
            model_data = f.read()
            
        size = len(model_data)
        self.ser.write(json.dumps({"cmd": "FLASH_START", "size": size}).encode() + b'\n')
        
        # Read ACK
        line = self.ser.readline().decode('utf-8').strip()
        
        # Send in 512-byte chunks
        chunk_size = 512
        for i in range(0, size, chunk_size):
            chunk = model_data[i:i+chunk_size]
            encoded = base64.b64encode(chunk).decode()
            self.ser.write(json.dumps({"cmd": "FLASH_CHUNK", "data": encoded}).encode() + b'\n')
            # Wait for chunk ACK to prevent buffer overflow
            self.ser.readline()
            
        self.ser.write(json.dumps({"cmd": "FLASH_END"}).encode() + b'\n')
        line = self.ser.readline().decode('utf-8').strip()
        resp = json.loads(line)
        if resp.get('status') != 'OK':
            raise Exception(f"Flash failed: {resp.get('error')}")

    def run_full_sweep(self, arena_sizes, iterations=10):
        """
        Runs inference for each arena size and collects results.
        """
        if not self.ser: self.connect()
        
        results = []
        for size in arena_sizes:
            self.ser.write(json.dumps({
                "cmd": "RUN_SWEEP", 
                "arena_kb": size, 
                "iterations": iterations
            }).encode() + b'\n')
            
            line = self.ser.readline().decode('utf-8').strip()
            if not line:
                results.append({"arena_kb": size, "status": "FAIL", "error": "Timeout"})
                continue
                
            try:
                resp = json.loads(line)
                results.append({
                    "arena_kb": size,
                    "status": resp.get('status'),
                    "time_ms": resp.get('avg_time_ms'),
                    "arena_used_bytes": resp.get('arena_used'),
                    "free_heap": resp.get('free_heap')
                })
            except:
                results.append({"arena_kb": size, "status": "FAIL", "error": "Invalid response"})
                
        return results
