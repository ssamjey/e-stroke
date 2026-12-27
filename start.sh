#!/bin/bash

# Eye Gaze AAC System - Startup Script

echo "Starting Eye Gaze AAC System..."
echo "=================================="

# Check if Python virtual environment exists
if [ ! -d "backend/venv" ]; then
    echo "Creating Python virtual environment..."
    cd backend
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
    cd ..
else
    echo "Python virtual environment already exists"
fi

# Start backend in background
echo "Starting Python backend..."
cd backend
source venv/bin/activate
python server.py &
BACKEND_PID=$!
cd ..

echo "Backend started with PID: $BACKEND_PID"

# Wait for backend to start
sleep 3

# Start frontend
echo "Starting React frontend..."
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

echo "Frontend started with PID: $FRONTEND_PID"

echo ""
echo "=================================="
echo "System is running!"
echo "Backend: http://localhost:8000"
echo "Frontend: Check terminal for URL (usually http://localhost:5173)"
echo ""
echo "Press Ctrl+C to stop both servers"
echo "=================================="

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "Stopping servers..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    echo "Servers stopped"
    exit 0
}

# Trap Ctrl+C
trap cleanup INT TERM

# Wait for both processes
wait
