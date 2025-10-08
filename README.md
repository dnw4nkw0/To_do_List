# To-Do List API 📝

A RESTful API built with FastAPI and MongoDB for managing todo items.

## Features ✨

- ✅ Create, Read, Update, Delete (CRUD) operations for todos
- 🔍 Filter todos by completion status
- 📊 Get statistics about your todos
- 🗄️ MongoDB database integration
- 📚 Auto-generated API documentation (Swagger UI)
- 🔒 Environment variable configuration

## Project Structure 📂

```
To_do_List/
├── app/
│   ├── __init__.py          # Package initializer
│   ├── Main.py              # FastAPI application and routes
│   ├── database.py          # MongoDB connection setup
│   └── models.py            # Pydantic data models
├── venv/                     # Virtual environment
├── .env                      # Environment variables (create from template)
├── .gitignore               # Git ignore rules
├── requirements.txt         # Python dependencies
└── README.md               # This file
```

## Setup Instructions 🚀

### 1. Prerequisites

- Python 3.12+
- MongoDB Atlas account (free tier available)

### 2. MongoDB Atlas Setup

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register)
2. Create a free account and cluster
3. Create a database user:
   - Click "Database Access" → "Add New Database User"
   - Choose password authentication
   - Save the username and password
4. Configure network access:
   - Click "Network Access" → "Add IP Address"
   - For development: Add `0.0.0.0/0` (allow from anywhere)
5. Get your connection string:
   - Click "Database" → "Connect" → "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your actual password

### 3. Environment Configuration

Edit the `.env` file in the project root and update with your MongoDB credentials:

```bash
MONGODB_URI=mongodb+srv://your-username:your-password@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB_NAME=todo_app
```

### 4. Install Dependencies

```bash
# Navigate to project directory
cd "/Users/davidnwankwo/Documents/Notes/ASU_Revature/To-Do List/To_do_List"

# Activate virtual environment
source venv/bin/activate

# Install dependencies (if needed)
pip install -r requirements.txt
```

## Running the Application 🏃

```bash
# Make sure you're in the project directory and venv is activated
cd "/Users/davidnwankwo/Documents/Notes/ASU_Revature/To-Do List/To_do_List"
source venv/bin/activate

# Run the server
uvicorn app.Main:app --reload

# Or specify host and port
uvicorn app.Main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at: `http://127.0.0.1:8000`

## API Documentation 📖

Once the server is running, visit:

- **Swagger UI**: http://127.0.0.1:8000/docs
- **ReDoc**: http://127.0.0.1:8000/redoc

## API Endpoints 🔌

### Root & Health
- `GET /` - Welcome message and API status
- `GET /health` - Health check endpoint

### Todo Operations
- `POST /todos` - Create a new todo
- `GET /todos` - Get all todos (optionally filter by `?completed=true/false`)
- `GET /todos/{todo_id}` - Get a specific todo by ID
- `PUT /todos/{todo_id}` - Update a todo
- `DELETE /todos/{todo_id}` - Delete a todo

### Statistics
- `GET /todos/stats/summary` - Get todo statistics (total, completed, pending, completion rate)

## Example Usage 💡

### Create a Todo

```bash
curl -X POST "http://127.0.0.1:8000/todos" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Buy groceries",
    "description": "Milk, eggs, bread",
    "completed": false
  }'
```

### Get All Todos

```bash
curl "http://127.0.0.1:8000/todos"
```

### Get Only Completed Todos

```bash
curl "http://127.0.0.1:8000/todos?completed=true"
```

### Update a Todo

```bash
curl -X PUT "http://127.0.0.1:8000/todos/{todo_id}" \
  -H "Content-Type: application/json" \
  -d '{
    "completed": true
  }'
```

### Delete a Todo

```bash
curl -X DELETE "http://127.0.0.1:8000/todos/{todo_id}"
```

### Get Statistics

```bash
curl "http://127.0.0.1:8000/todos/stats/summary"
```

## Data Models 📋

### Todo

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "completed": false,
  "created_at": "2024-01-01T12:00:00",
  "updated_at": "2024-01-01T12:00:00"
}
```

## Development 👨‍💻

### Running in Development Mode

The `--reload` flag enables auto-reload on code changes:

```bash
uvicorn app.Main:app --reload
```

### Troubleshooting

**Issue**: `ModuleNotFoundError: No module named 'fastapi'`
- **Solution**: Make sure your virtual environment is activated and dependencies are installed

**Issue**: MongoDB connection fails
- **Solution**: Check your `.env` file has the correct `MONGODB_URI` and password

**Issue**: `uvicorn: command not found`
- **Solution**: Use `./venv/bin/uvicorn` or activate venv properly

## Dependencies 📦

See `requirements.txt` for full list. Main dependencies:

- **FastAPI** - Modern web framework
- **Uvicorn** - ASGI server
- **PyMongo** - MongoDB driver
- **python-dotenv** - Environment variable management
- **Pydantic** - Data validation

## Security Notes 🔒

- Never commit `.env` file to version control
- The `.gitignore` file is configured to exclude sensitive files
- Use strong passwords for MongoDB
- In production, use proper secret keys and don't use default values

## License 📄

This project is for educational purposes.

---

**Happy Coding! 🎉**
