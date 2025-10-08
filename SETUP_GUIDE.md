<!--

# Quick Setup Guide 🚀

Follow these steps to get your To-Do API running:

## Step 1: Get MongoDB Connection String

1. **Sign up for MongoDB Atlas** (if you haven't already):
   - Go to: https://www.mongodb.com/cloud/atlas/register
   - Create a free account

2. **Create a Cluster**:
   - Click "Build a Database"
   - Choose the FREE "M0" tier
   - Select a cloud provider and region close to you
   - Click "Create Cluster" (wait ~3-5 minutes)

3. **Create Database User**:
   - In the left sidebar, click "Database Access"
   - Click "Add New Database User"
   - Choose "Password" authentication
   - Enter username (e.g., `todouser`)
   - Click "Autogenerate Secure Password" or create your own
   - **SAVE THIS PASSWORD!** You'll need it
   - Set user privileges to "Read and write to any database"
   - Click "Add User"

4. **Allow Network Access**:
   - In the left sidebar, click "Network Access"
   - Click "Add IP Address"
   - Click "Allow Access from Anywhere" (adds `0.0.0.0/0`)
   - Click "Confirm"
   - Wait for status to become "Active"

5. **Get Connection String**:
   - Go back to "Database" in the left sidebar
   - Click "Connect" on your cluster
   - Click "Connect your application"
   - Copy the connection string (looks like):
     ```
     mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
     ```
   - Replace `<username>` with your database username
   - Replace `<password>` with the password you saved earlier

## Step 2: Configure Your Application

1. **Edit the `.env` file** in your project:
   ```bash
   nano .env
   # or use any text editor
   ```

2. **Update the MONGODB_URI**:
   ```bash
   MONGODB_URI=mongodb+srv://todouser:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB_NAME=todo_app
   ```
   
   Replace:
   - `todouser` with your MongoDB username
   - `YOUR_PASSWORD` with your MongoDB password
   - `cluster0.xxxxx` with your actual cluster address

## Step 3: Run the Application

```bash
# Navigate to project directory
cd "/Users/davidnwankwo/Documents/Notes/ASU_Revature/To-Do List/To_do_List"

# Activate virtual environment
source venv/bin/activate

# Run the server
uvicorn app.Main:app --reload
```

## Step 4: Test the API

### Option 1: Use the Browser
Open your browser and go to:
- **API Docs**: http://127.0.0.1:8000/docs
- Try the endpoints directly in the Swagger UI!

### Option 2: Use the Test Script
In a new terminal (keep the server running):
```bash
cd "/Users/davidnwankwo/Documents/Notes/ASU_Revature/To-Do List/To_do_List"
source venv/bin/activate
pip install requests  # if not already installed
python test_api.py
```

### Option 3: Use curl
```bash
# Create a todo
curl -X POST "http://127.0.0.1:8000/todos" \
  -H "Content-Type: application/json" \
  -d '{"title": "My first todo", "description": "Test todo", "completed": false}'

# Get all todos
curl "http://127.0.0.1:8000/todos"
```

## Troubleshooting 🔧

### "MongoDB connection failed"
- ✅ Check your `.env` file has the correct URI
- ✅ Make sure you replaced `<password>` in the URI
- ✅ Verify network access is set to "Allow from anywhere"
- ✅ Check your MongoDB user exists with correct credentials

### "uvicorn: command not found"
```bash
# Use full path to uvicorn
./venv/bin/uvicorn app.Main:app --reload
```

### "ModuleNotFoundError: No module named 'fastapi'"
```bash
# Make sure venv is activated and install dependencies
source venv/bin/activate
pip install -r requirements.txt
```

### "Could not connect to the API" (when running test_api.py)
- Make sure the FastAPI server is running in another terminal
- Check that it's running on http://127.0.0.1:8000

## What You Should See ✅

When everything is working:

1. **Server starts successfully**:
   ```
   🚀 Starting up FastAPI application...
   📦 MongoDB client initialized for database: todo_app
   ✅ MongoDB connection successful!
   INFO:     Uvicorn running on http://127.0.0.1:8000
   ```

2. **API responds**:
   - Visit http://127.0.0.1:8000 in your browser
   - You should see: `{"message": "Hello, FastAPI!", ...}`

3. **Swagger UI works**:
   - Visit http://127.0.0.1:8000/docs
   - You should see interactive API documentation

## Next Steps 📚

1. **Try the API endpoints** using Swagger UI
2. **Run the test script** to see all operations in action
3. **Check MongoDB Atlas** to see your data in the cloud
4. **Customize** the API for your needs

---

**Need Help?** Check the main README.md for more details!

-->