import React, { useState, useEffect, useRef } from "react";
import './App.css';

const ROWS = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["Z", "X", "C", "V", "B", "N", "M"],
];

export default function EyeGazeAAC() {
  const [message, setMessage] = useState("");
  const [language, setLanguage] = useState("EN");
  const [isTracking, setIsTracking] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [navigationMode, setNavigationMode] = useState("arrows"); // "arrows" or "eyes"
  const [faceDetected, setFaceDetected] = useState(false);
  
  // Eye tracking state
  const [leftEyeFrame, setLeftEyeFrame] = useState(null);
  const [rightEyeFrame, setRightEyeFrame] = useState(null);
  const [leftWinking, setLeftWinking] = useState(false);
  const [rightWinking, setRightWinking] = useState(false);
  const [bothBlinking, setBothBlinking] = useState(false);
  const [leftEar, setLeftEar] = useState(0);
  const [rightEar, setRightEar] = useState(0);
  
  // Selection state
  const [selectedRow, setSelectedRow] = useState(0);
  const [selectedCol, setSelectedCol] = useState(0);
  
  const wsRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const lastActionTimeRef = useRef(0);

  // Get current key
  const getCurrentKey = () => {
    const row = ROWS[selectedRow];
    if (selectedCol < row.length) {
      return row[selectedCol];
    }
    // Check action row
    const actions = ["SPACE", "DELETE", "CLEAR", "SPEAK"];
    if (selectedRow === 4 && selectedCol < actions.length) {
      return actions[selectedCol];
    }
    return null;
  };

  // Manual navigation controls
  const moveUp = () => {
    setSelectedRow(prev => Math.max(0, prev - 1));
    setSelectedCol(0);
  };

  const moveDown = () => {
    setSelectedRow(prev => Math.min(4, prev + 1));
    setSelectedCol(0);
  };

  const moveLeft = () => {
    const currentRow = selectedRow;
    if (currentRow < 4) {
      const cols = ROWS[currentRow].length;
      setSelectedCol(prev => Math.max(0, prev - 1));
    } else {
      setSelectedCol(prev => Math.max(0, prev - 1));
    }
  };

  const moveRight = () => {
    const currentRow = selectedRow;
    if (currentRow < 4) {
      const cols = ROWS[currentRow].length;
      setSelectedCol(prev => Math.min(cols - 1, prev + 1));
    } else {
      setSelectedCol(prev => Math.min(3, prev + 1));
    }
  };

  const centerClick = () => {
    const selected = getCurrentKey();
    if (selected) {
      handleKeyPress(selected);
    }
  };

  // Handle wink navigation (when in eyes mode)
  const handleWinkNavigation = (direction) => {
    if (navigationMode !== "eyes") return;
    
    const now = Date.now();
    if (now - lastActionTimeRef.current < 150) return;
    lastActionTimeRef.current = now;

    switch (direction) {
      case 'left':
        moveLeft();
        break;
      case 'right':
        moveRight();
        break;
      case 'up':
        moveUp();
        break;
      case 'down':
        moveDown();
        break;
    }
  };

  // Handle selection on blink
  const handleSelection = () => {
    if (navigationMode !== "eyes") return;
    
    const now = Date.now();
    if (now - lastActionTimeRef.current < 400) return;
    lastActionTimeRef.current = now;
    centerClick();
  };

  const handleKeyPress = (key) => {
    if (key === "SPACE") setMessage((m) => m + " ");
    else if (key === "DELETE") setMessage((m) => m.slice(0, -1));
    else if (key === "CLEAR") setMessage("");
    else if (key === "SPEAK") speakMessage();
    else setMessage((m) => m + key);
  };

  const speakMessage = () => {
    if (!message) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'tts',
        text: message,
        language: language.toLowerCase()
      }));
    }
  };

  const playAudio = (base64Audio, sampleRate) => {
    setIsSpeaking(true);
    const audioData = atob(base64Audio);
    const arrayBuffer = new ArrayBuffer(audioData.length);
    const view = new Uint8Array(arrayBuffer);
    for (let i = 0; i < audioData.length; i++) {
      view[i] = audioData.charCodeAt(i);
    }
    
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    audioContext.decodeAudioData(arrayBuffer, (buffer) => {
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContext.destination);
      source.onended = () => setIsSpeaking(false);
      source.start();
    });
  };

  // Keyboard event listener for arrow keys
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (navigationMode !== "arrows") return;
      
      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          moveUp();
          break;
        case 'ArrowDown':
          e.preventDefault();
          moveDown();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          moveLeft();
          break;
        case 'ArrowRight':
          e.preventDefault();
          moveRight();
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          centerClick();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedRow, selectedCol, navigationMode]);

  // WebSocket connection
  useEffect(() => {
    wsRef.current = new WebSocket('ws://localhost:8000/ws');
    
    wsRef.current.onopen = () => {
      setIsConnected(true);
      console.log('WebSocket connected');
    };
    
    wsRef.current.onclose = () => {
      setIsConnected(false);
      console.log('WebSocket disconnected');
    };
    
    wsRef.current.onmessage = (event) => {
      const message = JSON.parse(event.data);
      
      if (message.type === 'gaze') {
        const data = message.data;
        setLeftEyeFrame(data.left_eye_frame);
        setRightEyeFrame(data.right_eye_frame);
        setLeftWinking(data.left_winking);
        setRightWinking(data.right_winking);
        setBothBlinking(data.both_blinking);
        setLeftEar(data.left_ear);
        setRightEar(data.right_ear);
        setFaceDetected(true);
        
        // Handle wink navigation (only in eyes mode)
        if (navigationMode === "eyes") {
          if (data.left_winking) {
            handleWinkNavigation('left');
          } else if (data.right_winking) {
            handleWinkNavigation('right');
          }
          
          // Handle selection on blink
          if (data.both_blinking) {
            handleSelection();
          }
        }
      } else if (message.type === 'no_face') {
        setFaceDetected(false);
      } else if (message.type === 'audio') {
        playAudio(message.data, message.sample_rate);
      } else if (message.type === 'error') {
        console.error('Server error:', message.message);
      }
    };
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [selectedRow, selectedCol, navigationMode]);

  // Webcam setup
  useEffect(() => {
    if (isTracking && navigationMode === "eyes") {
      startWebcam();
    } else {
      stopWebcam();
    }
    return () => {
      stopWebcam();
    };
  }, [isTracking, navigationMode]);

  const startWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        
        const sendFrame = () => {
          if (videoRef.current && wsRef.current?.readyState === WebSocket.OPEN && isTracking) {
            const canvas = canvasRef.current;
            canvas.width = 480;
            canvas.height = 360;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(videoRef.current, 0, 0, 480, 360);
            
            const frameData = canvas.toDataURL('image/jpeg', 0.6);
            wsRef.current.send(JSON.stringify({
              type: 'frame',
              data: frameData
            }));
          }
          requestAnimationFrame(sendFrame);
        };
        sendFrame();
      }
    } catch (err) {
      console.error('Webcam error:', err);
      setFaceDetected(false);
    }
  };

  const stopWebcam = () => {
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
  };

  const renderKey = (key, rowIndex, colIndex) => {
    const isSelected = rowIndex === selectedRow && colIndex === selectedCol;
    const isSpecial = ["SPACE", "DELETE", "CLEAR", "SPEAK"].includes(key);
    
    return (
      <button
        key={`${rowIndex}-${colIndex}`}
        className={`key ${isSelected ? 'selected' : ''} ${isSpecial ? 'special' : ''}`}
        onClick={() => {
          setSelectedRow(rowIndex);
          setSelectedCol(colIndex);
          handleKeyPress(key);
        }}
      >
        {key}
      </button>
    );
  };

  return (
    <div className="app">
      <video ref={videoRef} style={{ display: 'none' }} />
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      
      {/* Header */}
      <header className="header">
        <div className="logo">
          <div className="logo-icon">👁️</div>
          <div>
            <h1>EYE GAZE AAC</h1>
            <p>Neural Assistive Interface</p>
          </div>
        </div>
        <div className="controls">
          {/* Navigation Mode Toggle */}
          <div className="mode-toggle">
            <button 
              className={navigationMode === 'arrows' ? 'active' : ''} 
              onClick={() => setNavigationMode('arrows')}
            >
              ⌨️ Arrows
            </button>
            <button 
              className={navigationMode === 'eyes' ? 'active' : ''} 
              onClick={() => setNavigationMode('eyes')}
            >
              👁️ Eyes
            </button>
          </div>
          
          <div className="lang-toggle">
            <button className={language === 'EN' ? 'active' : ''} onClick={() => setLanguage('EN')}>EN</button>
            <button className={language === 'SW' ? 'active' : ''} onClick={() => setLanguage('SW')}>SW</button>
          </div>
          
          {navigationMode === 'eyes' && (
            <button 
              className={`tracking-btn ${isConnected && isTracking ? 'active' : ''}`}
              onClick={() => setIsTracking(!isTracking)}
            >
              {isTracking ? '⏸ Pause' : '▶ Start'}
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="main">
        {/* Left Panel */}
        <div className="left-panel">
          {/* Eye Tracking - Only show in eyes mode */}
          {navigationMode === 'eyes' && (
            <div className="card eye-card">
              <div className="card-header">
                <span>👁️ OPTICAL TRACKING</span>
                <span className={`status-dot ${faceDetected ? 'detected' : 'not-detected'}`}></span>
              </div>
              
              {!faceDetected && (
                <div className="detection-warning">
                  <p>⚠️ Face not detected</p>
                  <p className="warning-details">Please check:</p>
                  <ul>
                    <li>Camera permission is allowed</li>
                    <li>Good lighting (face well-lit)</li>
                    <li>Face is clearly visible to camera</li>
                    <li>Sit 50-100cm from camera</li>
                    <li>No glasses or obstructions</li>
                  </ul>
                  <p className="switch-hint">Or switch to "⌨️ Arrows" mode for keyboard navigation</p>
                </div>
              )}
              
              <div className="eyes-grid">
                <div className={`eye-box ${leftWinking ? 'winking' : ''}`}>
                  <span>Right Eye</span>
                  {leftEyeFrame ? (
                    <img src={`data:image/jpeg;base64,${leftEyeFrame}`} alt="" />
                  ) : (
                    <div className="no-eye">No eye detected</div>
                  )}
                  <span className="ear-value">EAR: {leftEar.toFixed(2)}</span>
                  <span className="hint">← Move Left</span>
                </div>
                <div className={`eye-box ${rightWinking ? 'winking' : ''}`}>
                  <span>Left Eye</span>
                  {rightEyeFrame ? (
                    <img src={`data:image/jpeg;base64,${rightEyeFrame}`} alt="" />
                  ) : (
                    <div className="no-eye">No eye detected</div>
                  )}
                  <span className="ear-value">EAR: {rightEar.toFixed(2)}</span>
                  <span className="hint">Move Right →</span>
                </div>
              </div>
              <div className={`blink-indicator ${bothBlinking ? 'active' : ''}`}>
                {bothBlinking ? '✨ BLINK TO SELECT! ✨' : 'Blink both eyes to select'}
              </div>
            </div>
          )}

          {/* Directional Controls - Only show in arrows mode */}
          {navigationMode === 'arrows' && (
            <div className="card controls-card">
              <div className="card-header">
                <span>⌨️ KEYBOARD CONTROLS</span>
              </div>
              <div className="d-pad">
                <button className="d-btn up" onClick={moveUp}>▲</button>
                <button className="d-btn left" onClick={moveLeft}>◀</button>
                <button className="d-btn center" onClick={centerClick}>●</button>
                <button className="d-btn right" onClick={moveRight}>▶</button>
                <button className="d-btn down" onClick={moveDown}>▼</button>
              </div>
              <p className="controls-hint">Use arrow keys or click buttons to navigate</p>
            </div>
          )}

          {/* Message */}
          <div className="card message-card">
            <div className="card-header">
              <span>💬 MESSAGE TERMINAL</span>
            </div>
            <div className="message-box">
              <span className="cursor">|</span>
              {message || <span className="placeholder">Start typing...</span>}
            </div>
            <button 
              className="speak-btn"
              onClick={speakMessage}
              disabled={!message || isSpeaking}
            >
              {isSpeaking ? 'Speaking...' : '🔊 SPEAK'}
            </button>
          </div>
        </div>

        {/* Right Panel - Keyboard */}
        <div className="right-panel">
          <div className="card keyboard-card">
            <div className="card-header">
              <span>⌨️ GAZE MATRIX KEYBOARD</span>
              <span className="hint-text">
                {navigationMode === 'arrows' 
                  ? 'Use arrow keys to navigate • Enter/Space to select' 
                  : 'Wink to navigate • Blink to select'}
              </span>
            </div>
            <div className="keyboard">
              {ROWS.map((row, rowIndex) => (
                <div key={rowIndex} className="keyboard-row">
                  {row.map((key, colIndex) => renderKey(key, rowIndex, colIndex))}
                </div>
              ))}
              {/* Action Row */}
              <div className="keyboard-row action-row">
                {renderKey("SPACE", 4, 0)}
                {renderKey("DELETE", 4, 1)}
                {renderKey("CLEAR", 4, 2)}
                {renderKey("SPEAK", 4, 3)}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
