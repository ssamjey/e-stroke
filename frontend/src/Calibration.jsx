import { useState, useEffect } from 'react';
import './Calibration.css';

const CALIBRATION_POINTS = [
  { x: 0.1, y: 0.1 },   // Top-left
  { x: 0.5, y: 0.1 },   // Top-center
  { x: 0.9, y: 0.1 },   // Top-right
  { x: 0.1, y: 0.5 },   // Middle-left
  { x: 0.5, y: 0.5 },   // Center
  { x: 0.9, y: 0.5 },   // Middle-right
  { x: 0.1, y: 0.9 },   // Bottom-left
  { x: 0.5, y: 0.9 },   // Bottom-center
  { x: 0.9, y: 0.9 },   // Bottom-right
];

function Calibration({ gazePosition, onComplete, onCancel }) {
  const [currentPoint, setCurrentPoint] = useState(0);
  const [collectedData, setCollectedData] = useState([]);
  const [isCollecting, setIsCollecting] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (currentPoint < CALIBRATION_POINTS.length) {
      // Start collecting data for current point
      setIsCollecting(true);
      setProgress(0);
      
      const interval = setInterval(() => {
        setCollectedData(prev => {
          const point = CALIBRATION_POINTS[currentPoint];
          return [...prev, {
            target: point,
            gaze: { ...gazePosition },
            timestamp: Date.now()
          }];
        });
        setProgress(prev => Math.min(prev + 10, 100));
      }, 200);

      // Move to next point after 2 seconds
      const timeout = setTimeout(() => {
        clearInterval(interval);
        setIsCollecting(false);
        setCurrentPoint(prev => prev + 1);
      }, 2000);

      return () => {
        clearInterval(interval);
        clearTimeout(timeout);
      };
    } else {
      // Calibration complete
      handleComplete();
    }
  }, [currentPoint, gazePosition]);

  const handleComplete = () => {
    // Calculate calibration offset
    const offsets = collectedData.map(data => ({
      dx: data.gaze.x - data.target.x,
      dy: data.gaze.y - data.target.y
    }));

    const avgDx = offsets.reduce((sum, o) => sum + o.dx, 0) / offsets.length;
    const avgDy = offsets.reduce((sum, o) => sum + o.dy, 0) / offsets.length;

    onComplete({ offsetX: avgDx, offsetY: avgDy });
  };

  const currentCalibrationPoint = CALIBRATION_POINTS[currentPoint];

  return (
    <div className="calibration-overlay">
      <div className="calibration-container">
        <h2>Eye Tracking Calibration</h2>
        <p>Look at each point and hold your gaze for 2 seconds</p>
        
        <div className="calibration-progress">
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${((currentPoint + (isCollecting ? progress / 100 : 0)) / CALIBRATION_POINTS.length) * 100}%` }}
            />
          </div>
          <span>{currentPoint + 1} / {CALIBRATION_POINTS.length}</span>
        </div>

        <div className="calibration-area">
          {currentCalibrationPoint && (
            <>
              <div 
                className="calibration-point"
                style={{
                  left: `${currentCalibrationPoint.x * 100}%`,
                  top: `${currentCalibrationPoint.y * 100}%`
                }}
              >
                <div className={`point-dot ${isCollecting ? 'active' : ''}`} />
                {isCollecting && (
                  <div className="progress-ring">
                    <svg width="60" height="60">
                      <circle
                        cx="30"
                        cy="30"
                        r="25"
                        fill="none"
                        stroke="#e9ecef"
                        strokeWidth="4"
                      />
                      <circle
                        cx="30"
                        cy="30"
                        r="25"
                        fill="none"
                        stroke="#4CAF50"
                        strokeWidth="4"
                        strokeDasharray={`${progress * 1.57} 157`}
                        strokeLinecap="round"
                        transform="rotate(-90 30 30)"
                      />
                    </svg>
                  </div>
                )}
              </div>
              
              {/* Show all calibration points as small dots */}
              {CALIBRATION_POINTS.slice(0, currentPoint).map((point, idx) => (
                <div
                  key={idx}
                  className="calibration-point completed"
                  style={{
                    left: `${point.x * 100}%`,
                    top: `${point.y * 100}%`
                  }}
                >
                  <div className="point-dot small" />
                </div>
              ))}
              
              {CALIBRATION_POINTS.slice(currentPoint + 1).map((point, idx) => (
                <div
                  key={idx}
                  className="calibration-point pending"
                  style={{
                    left: `${point.x * 100}%`,
                    top: `${point.y * 100}%`
                  }}
                >
                  <div className="point-dot small" />
                </div>
              ))}
            </>
          )}
        </div>

        <div className="calibration-actions">
          <button className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export default Calibration;
