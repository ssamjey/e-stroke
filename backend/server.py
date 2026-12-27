import asyncio
import base64
import json
import cv2
import mediapipe as mp
import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import torch
import torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
import soundfile as sf
import io
import os
import urllib.request

app = FastAPI()

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Download the FaceLandmarker model if needed
model_path = 'face_landmarker.task'
if not os.path.exists(model_path):
    print("Downloading FaceLandmarker model...")
    urllib.request.urlretrieve(
        "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
        model_path
    )
    print("Model downloaded")

# Initialize MediaPipe FaceLandmarker
from mediapipe.tasks import python
from mediapipe.tasks.python import vision

base_options = python.BaseOptions(model_asset_path=model_path)
options = vision.FaceLandmarkerOptions(
    base_options=base_options,
    output_face_blendshapes=False,
    output_facial_transformation_matrixes=False,
    num_faces=1
)
face_landmarker = vision.FaceLandmarker.create_from_options(options)

# Initialize TTS model (lazy loading)
tts_model = None
tts_device = "cuda" if torch.cuda.is_available() else "cpu"

def get_tts_model():
    global tts_model
    if tts_model is None:
        print(f"Loading Chatterbox TTS model on {tts_device}...")
        tts_model = ChatterboxMultilingualTTS.from_pretrained(device=tts_device)
        print("TTS model loaded successfully")
    return tts_model

class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def send_personal_message(self, message: dict, websocket: WebSocket):
        await websocket.send_json(message)

manager = ConnectionManager()

def calculate_ear(landmarks, eye_indices):
    """Calculate Eye Aspect Ratio for blink detection"""
    top = landmarks[eye_indices[1]]
    bottom = landmarks[eye_indices[5]]
    left = landmarks[eye_indices[0]]
    right = landmarks[eye_indices[3]]
    
    vertical = np.linalg.norm(np.array([top.x, top.y]) - np.array([bottom.x, bottom.y]))
    horizontal = np.linalg.norm(np.array([left.x, left.y]) - np.array([right.x, right.y]))
    
    ear = vertical / horizontal if horizontal > 0 else 0
    return ear

def process_gaze_from_landmarks(landmarks, frame, frame_rgb):
    """Extract eye states from face landmarks"""
    landmark_list = list(landmarks)
    
    # Eye landmarks indices
    left_eye_indices = [33, 160, 158, 133, 153, 144]
    right_eye_indices = [362, 385, 387, 263, 373, 380]
    
    try:
        left_ear = calculate_ear(landmark_list, left_eye_indices)
        right_ear = calculate_ear(landmark_list, right_eye_indices)
    except IndexError:
        left_ear = 0.3
        right_ear = 0.3
    
    # Blink detection - much more sensitive threshold
    blink_threshold = 0.35
    
    # Detect individual eye winks
    left_winking = left_ear < blink_threshold and right_ear >= blink_threshold
    right_winking = right_ear < blink_threshold and left_ear >= blink_threshold
    both_blinking = left_ear < blink_threshold and right_ear < blink_threshold
    
    # Extract eye regions
    h, w = frame.shape[:2]
    try:
        left_eye_x = int(landmark_list[33].x * w)
        left_eye_y = int(landmark_list[33].y * h)
        right_eye_x = int(landmark_list[362].x * w)
        right_eye_y = int(landmark_list[362].y * h)
        
        eye_size = 50
        left_eye_region = frame_rgb[max(0, left_eye_y-eye_size):min(h, left_eye_y+eye_size),
                                     max(0, left_eye_x-eye_size):min(w, left_eye_x+eye_size)]
        right_eye_region = frame_rgb[max(0, right_eye_y-eye_size):min(h, right_eye_y+eye_size),
                                      max(0, right_eye_x-eye_size):min(w, right_eye_x+eye_size)]
        
        left_eye_b64 = base64.b64encode(cv2.imencode('.jpg', cv2.cvtColor(left_eye_region, cv2.COLOR_RGB2BGR))[1]).decode('utf-8')
        right_eye_b64 = base64.b64encode(cv2.imencode('.jpg', cv2.cvtColor(right_eye_region, cv2.COLOR_RGB2BGR))[1]).decode('utf-8')
    except:
        left_eye_b64 = None
        right_eye_b64 = None
    
    return {
        "left_ear": float(left_ear),
        "right_ear": float(right_ear),
        "left_winking": bool(left_winking),
        "right_winking": bool(right_winking),
        "both_blinking": bool(both_blinking),
        "left_eye_frame": left_eye_b64,
        "right_eye_frame": right_eye_b64
    }

@app.get("/")
async def root():
    return {"status": "Eye Gaze AAC Server Running"}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            if message["type"] == "frame":
                frame_data = message["data"]
                frame_bytes = base64.b64decode(frame_data.split(",")[1])
                nparr = np.frombuffer(frame_bytes, np.uint8)
                frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                
                if frame is not None:
                    frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                    
                    # Create MediaPipe Image
                    mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=frame_rgb)
                    
                    # Detect face landmarks
                    results = face_landmarker.detect(mp_image)
                    
                    if results.face_landmarks:
                        landmarks = results.face_landmarks[0]
                        gaze_data = process_gaze_from_landmarks(landmarks, frame, frame_rgb)
                        
                        await manager.send_personal_message({
                            "type": "gaze",
                            "data": gaze_data
                        }, websocket)
                    else:
                        await manager.send_personal_message({
                            "type": "no_face"
                        }, websocket)
            
            elif message["type"] == "tts":
                text = message["text"]
                language = message.get("language", "en")
                
                try:
                    model = get_tts_model()
                    wav = model.generate(text, language_id=language)
                    
                    buffer = io.BytesIO()
                    ta.save(buffer, wav, model.sr, format="wav")
                    audio_bytes = buffer.getvalue()
                    audio_base64 = base64.b64encode(audio_bytes).decode('utf-8')
                    
                    await manager.send_personal_message({
                        "type": "audio",
                        "data": audio_base64,
                        "sample_rate": model.sr
                    }, websocket)
                except Exception as e:
                    await manager.send_personal_message({
                        "type": "error",
                        "message": str(e)
                    }, websocket)
    
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        print("Client disconnected")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
