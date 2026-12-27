# Quick Setup Guide

## Step 1: Install Python Dependencies

```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## Step 2: Test TTS (Optional but Recommended)

```bash
cd backend
source venv/bin/activate
python test_tts.py
```

This will generate two test audio files (`test_en.wav` and `test_sw.wav`) to verify TTS is working.

## Step 3: Install Node Dependencies

```bash
cd frontend
npm install
```

## Step 4: Start the System

### Option A: Using the startup script (Recommended)

```bash
cd /Users/migod/Documents/home/e-stroke
./start.sh
```

### Option B: Manual startup

Terminal 1 (Backend):
```bash
cd backend
source venv/bin/activate
python server.py
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

## Step 5: Use the System

1. Open the frontend URL in your browser (usually `http://localhost:5173`)
2. Allow camera permissions when prompted
3. Click "Calibrate" to set up eye tracking
4. Start communicating!

## Troubleshooting

### Port already in use
If port 8000 is already in use, edit `backend/server.py` and change the port:
```python
uvicorn.run(app, host="0.0.0.0", port=8001)  # Change to 8001
```
Then update the WebSocket URL in `frontend/src/App.jsx`:
```javascript
wsRef.current = new WebSocket('ws://localhost:8001/ws');
```

### Camera not working
- Check browser permissions
- Try Chrome or Edge
- Ensure no other app is using the camera

### TTS model download slow
The first run will download the Chatterbox model (~500MB). Be patient during this step.
