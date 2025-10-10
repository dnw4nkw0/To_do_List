# Setup Guide 🛠️

Complete setup instructions for the To-Do List Application.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [MongoDB Setup](#mongodb-setup)
3. [Backend Setup](#backend-setup)
4. [Frontend Setup](#frontend-setup)
5. [Quick Start Scripts](#quick-start-scripts)
6. [Environment Configuration](#environment-configuration)
7. [Verification](#verification)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

1. **Python 3.12 or higher**
   ```bash
   python3 --version  # Should be 3.12+
   ```
   Download from: https://www.python.org/downloads/

2. **Node.js 18 or higher**
   ```bash
   node --version     # Should be 18+
   npm --version      # Should be 9+
   ```
   Download from: https://nodejs.org/

3. **MongoDB Account**
   - Option A: MongoDB Atlas (free tier, cloud-hosted) - **Recommended**
   - Option B: Local MongoDB installation

4. **Git** (for version control)
   ```bash
   git --version
   ```

### Optional but Recommended
- **VS Code** or similar IDE
- **Postman** or **Insomnia** for API testing
- **MongoDB Compass** for database visualization

---

## MongoDB Setup

### Option A: MongoDB Atlas (Recommended)

#### 1. Create Free Account
1. Go to https://www.mongodb.com/cloud/atlas/register
2. Sign up with email or Google
3. Verify your email

#### 2. Create a Cluster
1. Click "Build a Database"
2. Choose **FREE** tier (M0 Sandbox)
3. Select your cloud provider (AWS recommended)
4. Choose nearest region
5. Name your cluster: `todo-cluster`
6. Click "Create"

#### 3. Configure Security

**Database User:**
1. Click "Database Access" in left sidebar
2. Click "Add New Database User"
3. Choose "Password" authentication
4. Username: `todoapp_user`
5. Password: Generate secure password (save it!)
6. Database User Privileges: "Read and write to any database"
7. Click "Add User"

**Network Access:**
1. Click "Network Access" in left sidebar
2. Click "Add IP Address"
3. Choose "Allow Access from Anywhere" (0.0.0.0/0)
   - For production, whitelist specific IPs only
4. Click "Confirm"

#### 4. Get Connection String
1. Click "Database" in left sidebar
2. Click "Connect" on your cluster
3. Choose "Connect your application"
4. Driver: Python, Version: 3.12 or later
5. Copy the connection string:
   ```
   mongodb+srv://todoapp_user:<password>@todo-cluster.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Replace `<password>` with your actual password
7. Add database name: `/?retryWrites=true` → `/todo_app?retryWrites=true`

**Final Connection String Format:**
```
mongodb+srv://todoapp_user:YourActualPassword@todo-cluster.xxxxx.mongodb.net/todo_app?retryWrites=true&w=majority
```

### Option B: Local MongoDB

```bash
# macOS
brew tap mongodb/brew
brew install mongodb-community@7.0
brew services start mongodb-community@7.0

# Ubuntu/Debian
wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org
sudo systemctl start mongod

# Windows
# Download installer from https://www.mongodb.com/try/download/community
# Run installer and follow wizard
# MongoDB runs as Windows service
```

**Connection String for Local:**
```
mongodb://localhost:27017/todo_app
```

---

## Backend Setup

### 1. Navigate to Backend Directory
```bash
cd /Users/davidnwankwo/Documents/Notes/ASU_Revature/To_Do_List/backend
```

### 2. Create Virtual Environment
```bash
# Create venv
python3 -m venv venv

# Activate venv
# macOS/Linux:
source venv/bin/activate

# Windows:
# venv\Scripts\activate

# Verify activation (you should see (venv) in prompt)
which python  # Should point to venv/bin/python
```

### 3. Install Dependencies
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

**Expected packages:**
- fastapi==0.118.0
- uvicorn[standard]==0.37.0
- motor==3.7.1 (async MongoDB driver)
- pydantic==2.11.10
- python-jose[cryptography]==3.3.0
- passlib[bcrypt]==1.7.4
- python-dotenv==1.1.1
- python-multipart==0.0.12
- email-validator==2.2.0
- And testing dependencies (pytest, httpx, requests)

### 4. Create Environment File

```bash
# Copy example (if exists) or create new
cat > .env << 'EOF'
# MongoDB Connection
MONGODB_URL=mongodb+srv://todoapp_user:YourPassword@todo-cluster.xxxxx.mongodb.net/todo_app?retryWrites=true&w=majority

# JWT Configuration
SECRET_KEY=your-super-secret-key-min-32-characters-long-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Application Settings
APP_NAME=Todo List API
DEBUG=True
EOF
```

### 5. Generate Secure SECRET_KEY

**Option 1: Python**
```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

**Option 2: OpenSSL**
```bash
openssl rand -base64 32
```

**Copy the output and replace `your-super-secret-key-min-32-characters-long-change-in-production` in `.env`**

### 6. Verify Configuration

```bash
# Test database connection
python3 << 'EOF'
from dotenv import load_dotenv
import os
load_dotenv()

mongodb_url = os.getenv("MONGODB_URL")
if mongodb_url and "mongodb" in mongodb_url:
    print("✅ MongoDB URL configured")
else:
    print("❌ MongoDB URL missing or invalid")

secret_key = os.getenv("SECRET_KEY")
if secret_key and len(secret_key) >= 32:
    print("✅ SECRET_KEY configured")
else:
    print("❌ SECRET_KEY missing or too short")
EOF
```

### 7. Make Start Script Executable
```bash
chmod +x start.sh
```

---

## Frontend Setup

### 1. Navigate to Frontend Directory
```bash
cd /Users/davidnwankwo/Documents/Notes/ASU_Revature/To_Do_List/frontend
```

### 2. Install Dependencies
```bash
npm install
```

**Expected packages:**
- next: 15.x
- react: 18.x
- typescript: 5.x
- tailwindcss: 3.x
- axios: Latest
- react-icons: Latest
- date-fns: Latest

### 3. Create Environment File
```bash
cat > .env.local << 'EOF'
# Backend API URL
NEXT_PUBLIC_API_URL=http://localhost:8000

# Optional: Enable debug mode
NEXT_PUBLIC_DEBUG=false
EOF
```

### 4. Make Start Script Executable
```bash
chmod +x start.sh
```

---

## Quick Start Scripts

### 🎯 Unified Startup Script (Recommended)

The easiest way to start the application is using the unified startup script at the project root:

```bash
# Start both backend and frontend
./start.sh

# Other commands:
./start.sh --status      # Check service status
./start.sh --stop        # Stop all services
./start.sh --restart     # Restart all services
./start.sh --logs        # View real-time logs
./start.sh --backend     # Start only backend
./start.sh --frontend    # Start only frontend
./start.sh --help        # Show all options
```

**Features:**
- ✅ Starts both services with one command
- ✅ Runs in background (no need for multiple terminals)
- ✅ Automatic health checks
- ✅ Prerequisite validation
- ✅ Easy service management
- ✅ Combined log viewing

### Individual Service Scripts

You can also start services individually:

**Backend:**
```bash
cd backend
./start.sh
# Or: source venv/bin/activate && uvicorn app.Main:app --reload
```

**Frontend:**
```bash
cd frontend
./start.sh
# Or: npm run dev
```

### Manual Startup (Multiple Terminals)

If you prefer to see live output in separate terminals:

**Terminal 1 - Backend:**
```bash
cd backend
source venv/bin/activate
uvicorn app.Main:app --reload --host 0.0.0.0 --port 8000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

---

## Environment Configuration

### Backend `.env` File

```bash
# ============================================
# MONGODB CONFIGURATION
# ============================================
# Required: MongoDB connection string
# - For Atlas: mongodb+srv://user:pass@cluster.xxxxx.mongodb.net/todo_app
# - For Local: mongodb://localhost:27017/todo_app
MONGODB_URL=your_mongodb_connection_string_here

# ============================================
# JWT AUTHENTICATION
# ============================================
# Required: Secret key for JWT token signing
# - Generate with: python -c "import secrets; print(secrets.token_urlsafe(32))"
# - Minimum 32 characters
# - Keep secret! Never commit to git!
SECRET_KEY=your_secure_secret_key_here

# JWT algorithm (HS256 is standard)
ALGORITHM=HS256

# Token expiration in minutes (default: 30)
ACCESS_TOKEN_EXPIRE_MINUTES=30

# ============================================
# APPLICATION SETTINGS
# ============================================
# Application name (for API docs)
APP_NAME=Todo List API

# Debug mode (True for development, False for production)
DEBUG=True

# API version
API_VERSION=1.0.0
```

### Frontend `.env.local` File

```bash
# ============================================
# BACKEND API CONFIGURATION
# ============================================
# Backend API base URL
# - Development: http://localhost:8000
# - Production: https://your-api-domain.com
NEXT_PUBLIC_API_URL=http://localhost:8000

# ============================================
# OPTIONAL SETTINGS
# ============================================
# Enable debug mode
NEXT_PUBLIC_DEBUG=false

# API timeout in milliseconds
NEXT_PUBLIC_API_TIMEOUT=10000
```

---

## Verification

### 1. Backend Health Check

```bash
# Make sure backend is running, then:
curl http://localhost:8000/health

# Expected response:
# {"status":"healthy","database":"connected"}
```

### 2. API Documentation
Visit in browser:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### 3. Test User Registration

```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "SecurePass123!",
    "full_name": "Test User"
  }'

# Expected: User object with id and username
```

### 4. Test Login

```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=testuser&password=SecurePass123!"

# Expected: {"access_token": "eyJ...", "token_type": "bearer"}
```

### 5. Frontend Access
- Open browser: http://localhost:3000
- Should see landing page
- Navigate to /register
- Register a new account
- Login and access dashboard

### 6. Database Verification

**MongoDB Atlas:**
1. Go to MongoDB Atlas dashboard
2. Click "Browse Collections"
3. You should see:
   - Database: `todo_app`
   - Collections: `users`, `todos`

**Local MongoDB with Compass:**
1. Open MongoDB Compass
2. Connect to `mongodb://localhost:27017`
3. Check `todo_app` database

---

## Troubleshooting

### Backend Issues

#### "ModuleNotFoundError: No module named 'app'"
**Solution:**
```bash
# Make sure you're in backend directory
cd backend
# Activate venv
source venv/bin/activate
# Reinstall dependencies
pip install -r requirements.txt
```

#### "(trapped) error reading bcrypt version"
**Problem:** Compatibility warning between passlib and bcrypt 4.x

**Solution:**
This warning has been resolved in the current `requirements.txt` by using bcrypt 3.2.2. If you see this:
```bash
cd backend
source venv/bin/activate
pip uninstall -y bcrypt
pip install bcrypt==3.2.2
```
Note: This is a harmless warning and doesn't affect functionality.

#### "MongoServerError: Authentication failed"
**Problem:** Wrong username/password in MongoDB connection string

**Solution:**
1. Check `.env` file
2. Verify password has no special characters needing URL encoding
3. If password has special characters, URL encode them:
   - `@` → `%40`
   - `#` → `%23`
   - `$` → `%24`

#### "ServerSelectionTimeoutError"
**Problem:** Can't connect to MongoDB

**Solution:**
1. **Atlas**: Check network access (0.0.0.0/0 allowed)
2. **Atlas**: Verify cluster is running (not paused)
3. **Local**: Verify MongoDB service is running
   ```bash
   # macOS
   brew services list | grep mongodb
   # Ubuntu
   sudo systemctl status mongod
   ```

#### "Port 8000 already in use"
**Solution:**
```bash
# Find and kill process
lsof -ti:8000 | xargs kill -9
# Or use different port
uvicorn app.Main:app --reload --port 8001
```

### Frontend Issues

#### "npm ERR! code ENOENT"
**Solution:**
```bash
# Delete node_modules and package-lock.json
rm -rf node_modules package-lock.json
# Reinstall
npm install
```

#### "Error: connect ECONNREFUSED localhost:8000"
**Problem:** Backend not running

**Solution:**
1. Start backend server first
2. Verify backend is accessible: `curl http://localhost:8000/health`

#### "Port 3000 already in use"
**Solution:**
```bash
# Find and kill process
lsof -ti:3000 | xargs kill -9
# Or use different port
npm run dev -- -p 3001
```

### General Issues

#### "Permission denied" when running scripts
**Solution:**
```bash
chmod +x backend/start.sh
chmod +x frontend/start.sh
```

#### CORS Errors in Browser Console
**Problem:** CORS not properly configured

**Solution:**
1. Check backend `Main.py` has CORS middleware
2. Verify `allow_origins` includes your frontend URL
3. Clear browser cache

#### JWT Token Errors
**Problem:** "Could not validate credentials"

**Solution:**
1. Check `SECRET_KEY` in `.env` (minimum 32 characters)
2. Verify `SECRET_KEY` hasn't changed (would invalidate all tokens)
3. Clear browser localStorage and login again

---

## Next Steps

After successful setup:

1. **Read Development Guide**: [DEVELOPMENT.md](DEVELOPMENT.md)
2. **Run Tests**: See [DEPLOYMENT.md](DEPLOYMENT.md)
3. **Review Security**: [SECURITY.md](SECURITY.md)
4. **Start Building**: Create your first task in the application!

---

## Additional Resources

- **MongoDB Atlas Docs**: https://docs.atlas.mongodb.com/
- **FastAPI Documentation**: https://fastapi.tiangolo.com/
- **Next.js Documentation**: https://nextjs.org/docs
- **Tailwind CSS**: https://tailwindcss.com/docs

---

**Setup complete! 🎉 Your To-Do List application is ready to use.**

Need help? Check [DEPLOYMENT.md](DEPLOYMENT.md) for troubleshooting or review code comments in source files.

