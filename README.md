# Eye Gaze AAC System for Stroke Patients

An Augmentative and Alternative Communication (AAC) system that enables stroke patients to communicate using eye gaze or finger movements (Morse code). The system supports both English and Swahili text-to-speech output.

## Features

- **Eye Gaze Input**: Uses webcam and MediaPipe FaceMesh to track eye movements
- **Morse Code Input**: Alternative input method using finger movements (short/long press)
- **Dwell-Time Selection**: Gaze at a button for 1.5 seconds to select it
- **Blink Detection**: Eye blinks can be used as confirmation
- **Bilingual TTS**: English and Swahili speech synthesis using Chatterbox
- **Calibration**: 9-point calibration system for accurate eye tracking
- **Large Button Interface**: Designed for easy eye-gaze navigation
- **Quick Phrases**: Pre-set common phrases for faster communication

## Architecture

```
┌─────────────────┐         WebSocket         ┌─────────────────┐
│   React Frontend│◄────────────────────────►│  Python Backend │
│                 │                            │                 │
│  - Large UI     │                            │  - MediaPipe   │
│  - Dwell timer  │                            │  - FaceMesh    │
│  - Calibration  │                            │  - TTS Engine  │
│  - Audio player │                            │  - OpenCV      │
└─────────────────┘                            └─────────────────┘
```

## Technology Stack

### Backend (Python)
- **FastAPI**: Web framework and WebSocket server
- **MediaPipe**: Face and eye tracking
- **OpenCV**: Video processing
- **Chatterbox TTS**: Multilingual text-to-speech (English + Swahili)
- **PyTorch/TorchAudio**: Audio processing

### Frontend (React)
- **React**: UI framework
- **WebSocket**: Real-time communication with backend
- **Canvas API**: Video frame capture

## Installation

### Prerequisites
- Python 3.9+
- Node.js 18+
- Webcam
- (Optional) CUDA-capable GPU for faster TTS

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
```

### Frontend Setup

```bash
cd frontend
npm install
```

## Usage

### 1. Start the Backend Server

```bash
cd backend
python server.py
```

The server will start on `http://localhost:8000`

### 2. Start the React Frontend

```bash
cd frontend
npm run dev
```

The frontend will open in your browser (typically `http://localhost:5173`)

### 3. Calibrate Eye Tracking

1. Click the "Calibrate" button in the header
2. Follow the on-screen instructions to look at each of the 9 calibration points
3. Hold your gaze at each point for 2 seconds
4. Calibration data will be saved automatically

### 4. Using the System

#### Gaze Mode (Default)
- Position yourself in front of the webcam
- Look at buttons to select them (1.5 second dwell time)
- The button will highlight green when being selected
- Common phrases are at the top for quick access
- Use the keyboard to type custom messages
- Click "SPEAK" to generate speech

#### Morse Mode
- Switch to Morse mode using the toggle button
- Short press (<200ms) = dot (.)
- Long press (>200ms) = dash (-)
- Pause to auto-commit the letter
- Example: "...." = H, ".-" = A

#### Language Selection
- Toggle between English and Swahili using the language buttons
- The TTS will use the selected language for speech output

## Quick Phrases

The system includes these pre-set phrases:
- I need help
- I'm in pain
- I need water
- I want to rest
- Call someone
- Yes
- No
- Thank you
- I am hungry
- I need to use the bathroom

## Customization

### Adjusting Dwell Time

Edit `frontend/src/App.jsx`:
```javascript
const DWELL_TIME = 1500; // milliseconds
```

### Adding More Phrases

Edit `frontend/src/App.jsx`:
```javascript
const COMMON_PHRASES = [
  "Your phrase here",
  // ... existing phrases
];
```

### Calibration Points

Edit `frontend/src/Calibration.jsx` to change the calibration pattern:
```javascript
const CALIBRATION_POINTS = [
  { x: 0.1, y: 0.1 },
  // ... add more points
];
```

## Troubleshooting

### Webcam not working
- Ensure browser has camera permissions
- Check if another application is using the camera
- Try a different browser (Chrome/Edge recommended)

### Eye tracking inaccurate
- Ensure good lighting (avoid backlighting)
- Recalibrate the system
- Stay at a consistent distance from the camera (recommended: 50-70cm)
- Keep your head relatively still

### TTS not working
- First run may take time to download the model
- Check if PyTorch is installed correctly
- For GPU acceleration, ensure CUDA is properly installed

### WebSocket connection issues
- Ensure the backend server is running
- Check that the port 8000 is not blocked by firewall
- Verify the WebSocket URL in `frontend/src/App.jsx`

## Performance Optimization

### For faster TTS (GPU)
Edit `backend/server.py`:
```python
tts_device = "cuda"  # Requires CUDA-enabled GPU
```

### For lower latency
- Reduce video resolution in `frontend/src/App.jsx`:
```javascript
canvas.width = 320;  // Reduce from 640
canvas.height = 240; // Reduce from 480
```

## Future Enhancements

- [ ] Add more language support
- [ ] Voice banking (recreate patient's original voice)
- [ ] Word prediction for faster typing
- [ ] Save/load message history
- [ ] Mobile app version
- [ ] Integration with smart home devices
- [ ] EEG-based input for patients with no eye movement

## References

This system builds upon research and open-source projects:
- ConnectTone: React-based eye-gaze AAC interface
- ClarityBoard: Dwell-time selection with WebGazer.js
- MorseTalk: Morse code communication system
- MediaPipe: Face and hand tracking
- Chatterbox: Multilingual TTS with Swahili support

## License

This project is for educational and personal use. Please ensure compliance with local regulations for medical devices.

## Support

For issues or questions, please refer to the documentation or create an issue in the repository.
