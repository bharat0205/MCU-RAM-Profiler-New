# MemOS Studio — MCU RAM Profiler

A full-stack TinyML profiling tool for validating TensorFlow Lite models on microcontrollers (ESP32 and others). It estimates tensor arena size, inference latency, and board compatibility — all calibrated against real Wokwi ESP32 simulation data.

---

## What it does

- **Model Ingest** — upload a `.tflite` file or pick from 6 built-in sample models
- **Memory Profiler** — sweeps arena sizes and reports PASS / OPTIMAL / FAIL per size
- **Deep Analysis** — layer-by-layer memory breakdown
- **Hardware Matching** — recommends the cheapest / most efficient MCU board that fits your model
- **Validation** — software checks (tensor integrity, operator support, memory bounds)
- **Simulation** — long-run latency drift simulation with thermal modelling
- **Research** — Pareto front comparison against known TinyML benchmarks

> All profiling values are formula-derived and calibrated against Wokwi ESP32 simulation (240 MHz, float32, TFLite Micro v2.14). They are **not** random mock numbers.

---

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | 18+ | Frontend + Express server |
| Python | 3.8+ | Optional FastAPI backend |
| Arduino IDE | 2.0+ | Optional — only needed to flash real ESP32 |

---

## Quick Start (Frontend only — recommended)

The frontend includes a full built-in API server. You do **not** need Python running to use the app.

```bash
# 1. Clone the repo
git clone <repo-url>
cd MCU-RAM-Profiler-New

# 2. Install dependencies
npm install

# 3. Start the server
npm run dev

# 4. Open in browser
# http://localhost:3000
```

That's it. The app works immediately with the 6 built-in sample models.

### Optional: Gemini AI features

The Analysis and Research sections have an AI insights panel. To enable it:

1. Copy `.env.example` to `.env.local`
2. Add your Gemini API key:
   ```
   VITE_GEMINI_API_KEY=your_key_here
   ```
3. Restart the server

Without a key, the rest of the app works fine — only the AI panel returns a warning.

---

## Optional: Python Backend

The Python backend (`main.py`) provides additional validation logic using TensorFlow. The frontend falls back to its own built-in API if the Python server is not running.

```bash
# Install Python dependencies
pip install -r requirements.txt

# Start the backend (runs on port 8010)
python main.py
```

The frontend will automatically use the Python backend for `/validate` requests if it's reachable.

---

## Optional: Real ESP32 Hardware

To run validation on a physical ESP32 board:

1. Open `memos_esp32.ino` in Arduino IDE 2.0+
2. Install these libraries via the Library Manager:
   - **TensorFlow Lite Micro**
   - **ArduinoJson**
   - **base64**
3. Select board: `ESP32 Dev Module`
4. Select the correct COM port and upload
5. In the app, go to **Hardware** → scan for ports → connect

The firmware communicates over serial at 921600 baud using a JSON protocol.

> **Wokwi simulation** works too — paste `memos_esp32.ino` into [wokwi.com](https://wokwi.com) with an ESP32 board and run it directly in the browser without needing physical hardware.

---

## Project Structure

```
MCU-RAM-Profiler-New/
├── server.ts              # Express + Vite dev server (main entry point)
├── src/
│   ├── main.tsx           # React entry point
│   ├── App.tsx            # Root component + routing
│   ├── AppContext.tsx     # Global state
│   ├── sections/          # Feature pages (Ingest, Profiler, Analysis, …)
│   ├── components/        # Shared UI components
│   ├── api/client.ts      # Axios API client
│   └── services/          # Gemini AI service
├── main.py                # FastAPI backend (optional)
├── hardware_bridge.py     # ESP32 serial communication
├── model_validator.py     # TFLite model validation logic
├── memos_esp32.ino        # ESP32 firmware
├── samples/               # 7 pre-compiled .tflite models
├── requirements.txt       # Python dependencies
└── package.json           # Node dependencies
```

---

## Calibration Data

Profiling values are derived from the following sources, not generated randomly:

- **Arena sizing**: `FC models → 2.5× model_size + 4 KB`, `Conv models → 3.8× model_size + 4 KB`
- **Latency**: `TFLite overhead (0.3 ms) + MACs × cycles / 240 MHz`
- **Free heap baseline**: 335,104 bytes — measured from a real Wokwi ESP32 simulation
- **Thermal drift**: 0.5% per 1000 inferences at full load (ESP32 characteristic)

Known sample model values (ESP32 @ 240 MHz, float32):

| Model | Min Arena | Latency | Free Heap after alloc |
|-------|-----------|---------|----------------------|
| Iris Classifier | 8 KB | 0.35 ms | ~311 KB |
| MNIST Digit Recognizer | 68 KB | 12.4 ms | ~188 KB |
| Housing Regressor | 10 KB | 0.52 ms | ~309 KB |
| IMU Activity Classifier | 36 KB | 3.8 ms | ~283 KB |
| Vibration Anomaly Detector | 26 KB | 2.1 ms | ~293 KB |
| MobileNetV2 Subset | 296 KB | 192 ms | ~23 KB (barely fits ESP32) |

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Chart.js
- **Server**: Express.js + Vite middleware (single `npm run dev` command)
- **Optional backend**: Python, FastAPI, uvicorn
- **Hardware**: ESP32, TensorFlow Lite Micro, ArduinoJson
