#!/bin/bash
echo "🚀 Starting Backend API..."
echo ""
source venv/bin/activate
uvicorn app.Main:app --reload --host 0.0.0.0 --port 8000
