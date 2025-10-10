#!/bin/bash

#==============================================================================
# To-Do List Application - Unified Startup Script
#==============================================================================
# This script starts both the backend API and frontend development server
# in a single command for convenient development.
#
# Usage:
#   ./start.sh              - Start both backend and frontend
#   ./start.sh --backend    - Start only backend
#   ./start.sh --frontend   - Start only frontend
#   ./start.sh --help       - Show help
#==============================================================================

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color
BOLD='\033[1m'

# Get the directory where this script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"

# PID files to track running processes
BACKEND_PID_FILE="/tmp/todoapp_backend.pid"
FRONTEND_PID_FILE="/tmp/todoapp_frontend.pid"

#==============================================================================
# Helper Functions
#==============================================================================

print_header() {
    echo ""
    echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${NC}                 ${BOLD}🚀 To-Do List Application Launcher${NC}                 ${CYAN}║${NC}"
    echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
}

print_section() {
    echo ""
    echo -e "${MAGENTA}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BOLD}$1${NC}"
    echo -e "${MAGENTA}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

#==============================================================================
# Check Prerequisites
#==============================================================================

check_prerequisites() {
    print_section "🔍 Checking Prerequisites"
    
    local all_good=true
    
    # Check Python
    if command -v python3 &> /dev/null; then
        PYTHON_VERSION=$(python3 --version 2>&1 | awk '{print $2}')
        print_success "Python 3 found: $PYTHON_VERSION"
    else
        print_error "Python 3 not found. Please install Python 3.12+"
        all_good=false
    fi
    
    # Check Node.js
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version)
        print_success "Node.js found: $NODE_VERSION"
    else
        print_error "Node.js not found. Please install Node.js 18+"
        all_good=false
    fi
    
    # Check npm
    if command -v npm &> /dev/null; then
        NPM_VERSION=$(npm --version)
        print_success "npm found: $NPM_VERSION"
    else
        print_error "npm not found. Please install Node.js with npm"
        all_good=false
    fi
    
    # Check backend directory
    if [ -d "$BACKEND_DIR" ]; then
        print_success "Backend directory found"
    else
        print_error "Backend directory not found: $BACKEND_DIR"
        all_good=false
    fi
    
    # Check frontend directory
    if [ -d "$FRONTEND_DIR" ]; then
        print_success "Frontend directory found"
    else
        print_error "Frontend directory not found: $FRONTEND_DIR"
        all_good=false
    fi
    
    # Check backend venv
    if [ -d "$BACKEND_DIR/venv" ]; then
        print_success "Backend virtual environment found"
    else
        print_warning "Backend venv not found. Creating it now..."
        cd "$BACKEND_DIR"
        python3 -m venv venv
        source venv/bin/activate
        pip install --upgrade pip -q
        pip install -r requirements.txt -q
        print_success "Backend virtual environment created"
    fi
    
    # Check frontend node_modules
    if [ -d "$FRONTEND_DIR/node_modules" ]; then
        print_success "Frontend dependencies found"
    else
        print_warning "Frontend node_modules not found. Installing dependencies..."
        cd "$FRONTEND_DIR"
        npm install --silent
        print_success "Frontend dependencies installed"
    fi
    
    # Check backend .env
    if [ -f "$BACKEND_DIR/.env" ]; then
        print_success "Backend .env file found"
    else
        print_warning "Backend .env file not found"
        print_info "Please create $BACKEND_DIR/.env with MongoDB connection string"
        print_info "See SETUP.md for instructions"
    fi
    
    # Check frontend .env.local
    if [ -f "$FRONTEND_DIR/.env.local" ]; then
        print_success "Frontend .env.local file found"
    else
        print_warning "Frontend .env.local not found. Creating default..."
        echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > "$FRONTEND_DIR/.env.local"
        print_success "Frontend .env.local created"
    fi
    
    if [ "$all_good" = false ]; then
        print_error "Prerequisites check failed. Please fix the issues above."
        exit 1
    fi
    
    print_success "All prerequisites met!"
}

#==============================================================================
# Kill Processes on Port
#==============================================================================

kill_port() {
    local port=$1
    local pids=$(lsof -ti:$port 2>/dev/null)
    
    if [ -n "$pids" ]; then
        print_info "Killing processes on port $port: $pids"
        echo "$pids" | xargs kill -9 2>/dev/null
        sleep 1
        print_success "Port $port cleared"
        return 0
    fi
    return 1
}

#==============================================================================
# Start Backend
#==============================================================================

start_backend() {
    print_section "🔧 Starting Backend API"
    
    cd "$BACKEND_DIR"
    
    # Kill any processes on port 8000
    kill_port 8000
    
    # Check if backend is already running
    if [ -f "$BACKEND_PID_FILE" ]; then
        OLD_PID=$(cat "$BACKEND_PID_FILE")
        if ps -p "$OLD_PID" > /dev/null 2>&1; then
            print_warning "Backend already running (PID: $OLD_PID)"
            print_info "Stop it first with: kill $OLD_PID"
            return 1
        else
            rm "$BACKEND_PID_FILE"
        fi
    fi
    
    # Activate virtual environment and start backend
    source venv/bin/activate
    
    print_info "Starting FastAPI server on http://localhost:8000"
    print_info "API Docs available at http://localhost:8000/docs"
    
    # Start uvicorn in background
    nohup uvicorn app.Main:app --host 0.0.0.0 --port 8000 --reload \
        > "$SCRIPT_DIR/backend.log" 2>&1 &
    
    BACKEND_PID=$!
    echo $BACKEND_PID > "$BACKEND_PID_FILE"
    
    # Wait a moment and check if it started successfully
    sleep 2
    
    if ps -p "$BACKEND_PID" > /dev/null; then
        print_success "Backend started successfully (PID: $BACKEND_PID)"
        print_info "Logs: tail -f $SCRIPT_DIR/backend.log"
        
        # Test health endpoint
        sleep 1
        if curl -s http://localhost:8000/health > /dev/null 2>&1; then
            print_success "Backend health check passed"
        else
            print_warning "Backend started but health check pending..."
        fi
    else
        print_error "Backend failed to start. Check backend.log for details"
        rm "$BACKEND_PID_FILE"
        return 1
    fi
}

#==============================================================================
# Start Frontend
#==============================================================================

start_frontend() {
    print_section "🎨 Starting Frontend Development Server"
    
    cd "$FRONTEND_DIR"
    
    # Kill any processes on port 3000
    kill_port 3000
    
    # Check if frontend is already running
    if [ -f "$FRONTEND_PID_FILE" ]; then
        OLD_PID=$(cat "$FRONTEND_PID_FILE")
        if ps -p "$OLD_PID" > /dev/null 2>&1; then
            print_warning "Frontend already running (PID: $OLD_PID)"
            print_info "Stop it first with: kill $OLD_PID"
            return 1
        else
            rm "$FRONTEND_PID_FILE"
        fi
    fi
    
    print_info "Starting Next.js on http://localhost:3000"
    
    # Start npm dev server in background
    nohup npm run dev > "$SCRIPT_DIR/frontend.log" 2>&1 &
    
    FRONTEND_PID=$!
    echo $FRONTEND_PID > "$FRONTEND_PID_FILE"
    
    # Wait a moment and check if it started
    sleep 3
    
    if ps -p "$FRONTEND_PID" > /dev/null; then
        print_success "Frontend started successfully (PID: $FRONTEND_PID)"
        print_info "Logs: tail -f $SCRIPT_DIR/frontend.log"
    else
        print_error "Frontend failed to start. Check frontend.log for details"
        rm "$FRONTEND_PID_FILE"
        return 1
    fi
}

#==============================================================================
# Stop Services
#==============================================================================

stop_services() {
    print_section "🛑 Stopping Services"
    
    local stopped_any=false
    
    # Stop backend
    if [ -f "$BACKEND_PID_FILE" ]; then
        BACKEND_PID=$(cat "$BACKEND_PID_FILE")
        if ps -p "$BACKEND_PID" > /dev/null 2>&1; then
            kill "$BACKEND_PID"
            print_success "Backend stopped (PID: $BACKEND_PID)"
            stopped_any=true
        fi
        rm "$BACKEND_PID_FILE"
    fi
    
    # Stop frontend
    if [ -f "$FRONTEND_PID_FILE" ]; then
        FRONTEND_PID=$(cat "$FRONTEND_PID_FILE")
        if ps -p "$FRONTEND_PID" > /dev/null 2>&1; then
            kill "$FRONTEND_PID"
            print_success "Frontend stopped (PID: $FRONTEND_PID)"
            stopped_any=true
        fi
        rm "$FRONTEND_PID_FILE"
    fi
    
    if [ "$stopped_any" = false ]; then
        print_info "No services were running"
    fi
}

#==============================================================================
# Show Status
#==============================================================================

show_status() {
    print_section "📊 Service Status"
    
    # Check backend
    if [ -f "$BACKEND_PID_FILE" ]; then
        BACKEND_PID=$(cat "$BACKEND_PID_FILE")
        if ps -p "$BACKEND_PID" > /dev/null 2>&1; then
            print_success "Backend: Running (PID: $BACKEND_PID)"
            print_info "         http://localhost:8000"
            print_info "         http://localhost:8000/docs"
        else
            print_error "Backend: Not running (stale PID file)"
            rm "$BACKEND_PID_FILE"
        fi
    else
        print_warning "Backend: Not running"
    fi
    
    # Check frontend
    if [ -f "$FRONTEND_PID_FILE" ]; then
        FRONTEND_PID=$(cat "$FRONTEND_PID_FILE")
        if ps -p "$FRONTEND_PID" > /dev/null 2>&1; then
            print_success "Frontend: Running (PID: $FRONTEND_PID)"
            print_info "          http://localhost:3000"
        else
            print_error "Frontend: Not running (stale PID file)"
            rm "$FRONTEND_PID_FILE"
        fi
    else
        print_warning "Frontend: Not running"
    fi
}

#==============================================================================
# Show Help
#==============================================================================

show_help() {
    print_header
    echo "Usage: ./start.sh [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  (no args)         Start both backend and frontend"
    echo "  --backend         Start only backend API"
    echo "  --frontend        Start only frontend"
    echo "  --stop            Stop all running services"
    echo "  --status          Show status of services"
    echo "  --restart         Restart all services"
    echo "  --logs            Show logs (tail -f both logs)"
    echo "  --help            Show this help message"
    echo ""
    echo "Examples:"
    echo "  ./start.sh                 # Start everything"
    echo "  ./start.sh --backend       # Start only backend"
    echo "  ./start.sh --stop          # Stop all services"
    echo "  ./start.sh --status        # Check if services are running"
    echo ""
    echo "Service URLs:"
    echo "  Frontend:     http://localhost:3000"
    echo "  Backend API:  http://localhost:8000"
    echo "  API Docs:     http://localhost:8000/docs"
    echo ""
    echo "Log Files:"
    echo "  Backend:  $SCRIPT_DIR/backend.log"
    echo "  Frontend: $SCRIPT_DIR/frontend.log"
    echo ""
}

#==============================================================================
# Cleanup on Exit
#==============================================================================

cleanup() {
    echo ""
    print_warning "Caught interrupt signal. Cleaning up..."
    stop_services
    exit 0
}

trap cleanup SIGINT SIGTERM

#==============================================================================
# Main Logic
#==============================================================================

main() {
    case "${1:-}" in
        --help|-h)
            show_help
            ;;
        --backend)
            print_header
            check_prerequisites
            start_backend
            print_success "Backend started! Access API at http://localhost:8000"
            ;;
        --frontend)
            print_header
            check_prerequisites
            start_frontend
            print_success "Frontend started! Access app at http://localhost:3000"
            ;;
        --stop)
            print_header
            stop_services
            ;;
        --status)
            print_header
            show_status
            ;;
        --restart)
            print_header
            stop_services
            check_prerequisites
            start_backend
            start_frontend
            print_section "🎉 Services Restarted"
            show_status
            ;;
        --logs)
            print_info "Showing logs (Ctrl+C to exit)..."
            tail -f "$SCRIPT_DIR/backend.log" "$SCRIPT_DIR/frontend.log"
            ;;
        "")
            print_header
            check_prerequisites
            start_backend
            start_frontend
            
            print_section "🎉 Application Started Successfully!"
            echo ""
            print_success "Frontend:  http://localhost:3000"
            print_success "Backend:   http://localhost:8000"
            print_success "API Docs:  http://localhost:8000/docs"
            echo ""
            print_info "Logs:"
            print_info "  Backend:  tail -f $SCRIPT_DIR/backend.log"
            print_info "  Frontend: tail -f $SCRIPT_DIR/frontend.log"
            echo ""
            print_info "To stop services: ./start.sh --stop"
            print_info "To check status:  ./start.sh --status"
            print_info "To view logs:     ./start.sh --logs"
            echo ""
            echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════════════╗${NC}"
            echo -e "${CYAN}║${NC}               ${GREEN}✅ Both services are running in background!${NC}            ${CYAN}║${NC}"
            echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════════════╝${NC}"
            echo ""
            ;;
        *)
            print_error "Unknown option: $1"
            echo "Use --help for usage information"
            exit 1
            ;;
    esac
}

# Run main function
main "$@"

