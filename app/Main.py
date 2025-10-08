from fastapi import FastAPI, HTTPException, status
from datetime import datetime
from bson import ObjectId
from typing import List

from app.database import get_todos_collection, test_connection
from app.models import TodoCreate, TodoUpdate, TodoResponse

app = FastAPI(
    title="To-Do List API",
    description="A RESTful API for managing todo items with MongoDB",
    version="1.0.0"
)

# Test MongoDB connection on startup
@app.on_event("startup")
async def startup_event():
    print("🚀 Starting up FastAPI application...")
    test_connection()

@app.on_event("shutdown")
async def shutdown_event():
    print("👋 Shutting down FastAPI application...")

@app.get("/", tags=["Root"])
def read_root():
    """Root endpoint - Check API status"""
    return {
        "message": "Hello, FastAPI!",
        "status": "MongoDB To-Do API is running",
        "docs": "/docs"
    }

@app.get("/health", tags=["Health"])
def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "database": "connected"}

# ===== TODO CRUD OPERATIONS =====

@app.post("/todos", response_model=dict, status_code=status.HTTP_201_CREATED, tags=["Todos"])
async def create_todo(todo: TodoCreate):
    """Create a new todo item"""
    try:
        todos_collection = get_todos_collection()
        
        todo_dict = todo.dict()
        todo_dict["created_at"] = datetime.utcnow()
        todo_dict["updated_at"] = datetime.utcnow()
        
        result = todos_collection.insert_one(todo_dict)
        
        return {
            "id": str(result.inserted_id),
            "message": "Todo created successfully",
            "todo": {**todo_dict, "_id": str(result.inserted_id)}
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating todo: {str(e)}"
        )

@app.get("/todos", response_model=List[dict], tags=["Todos"])
async def get_todos(completed: bool = None):
    """
    Get all todos, optionally filter by completion status
    
    - **completed**: Filter by completion status (true/false/null for all)
    """
    try:
        todos_collection = get_todos_collection()
        
        # Build query filter
        query = {}
        if completed is not None:
            query["completed"] = completed
        
        todos = list(todos_collection.find(query).sort("created_at", -1))
        
        # Convert ObjectId to string and format dates
        for todo in todos:
            todo["_id"] = str(todo["_id"])
            if "created_at" in todo:
                todo["created_at"] = todo["created_at"].isoformat()
            if "updated_at" in todo:
                todo["updated_at"] = todo["updated_at"].isoformat()
        
        return todos
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching todos: {str(e)}"
        )

@app.get("/todos/{todo_id}", response_model=dict, tags=["Todos"])
async def get_todo(todo_id: str):
    """Get a single todo by ID"""
    try:
        todos_collection = get_todos_collection()
        
        try:
            object_id = ObjectId(todo_id)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid todo ID format"
            )
        
        todo = todos_collection.find_one({"_id": object_id})
        
        if not todo:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Todo with id {todo_id} not found"
            )
        
        todo["_id"] = str(todo["_id"])
        if "created_at" in todo:
            todo["created_at"] = todo["created_at"].isoformat()
        if "updated_at" in todo:
            todo["updated_at"] = todo["updated_at"].isoformat()
        
        return todo
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching todo: {str(e)}"
        )

@app.put("/todos/{todo_id}", response_model=dict, tags=["Todos"])
async def update_todo(todo_id: str, todo_update: TodoUpdate):
    """Update an existing todo"""
    try:
        todos_collection = get_todos_collection()
        
        try:
            object_id = ObjectId(todo_id)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid todo ID format"
            )
        
        # Only update fields that are provided
        update_data = {k: v for k, v in todo_update.dict().items() if v is not None}
        
        if not update_data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No fields to update"
            )
        
        update_data["updated_at"] = datetime.utcnow()
        
        result = todos_collection.update_one(
            {"_id": object_id},
            {"$set": update_data}
        )
        
        if result.matched_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Todo with id {todo_id} not found"
            )
        
        # Fetch and return updated todo
        updated_todo = todos_collection.find_one({"_id": object_id})
        updated_todo["_id"] = str(updated_todo["_id"])
        if "created_at" in updated_todo:
            updated_todo["created_at"] = updated_todo["created_at"].isoformat()
        if "updated_at" in updated_todo:
            updated_todo["updated_at"] = updated_todo["updated_at"].isoformat()
        
        return {
            "message": "Todo updated successfully",
            "todo": updated_todo
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error updating todo: {str(e)}"
        )

@app.delete("/todos/{todo_id}", status_code=status.HTTP_200_OK, tags=["Todos"])
async def delete_todo(todo_id: str):
    """Delete a todo"""
    try:
        todos_collection = get_todos_collection()
        
        try:
            object_id = ObjectId(todo_id)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid todo ID format"
            )
        
        result = todos_collection.delete_one({"_id": object_id})
        
        if result.deleted_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Todo with id {todo_id} not found"
            )
        
        return {
            "message": "Todo deleted successfully",
            "deleted_id": todo_id
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting todo: {str(e)}"
        )

@app.get("/todos/stats/summary", tags=["Statistics"])
async def get_todos_stats():
    """Get statistics about todos"""
    try:
        todos_collection = get_todos_collection()
        
        total = todos_collection.count_documents({})
        completed = todos_collection.count_documents({"completed": True})
        pending = todos_collection.count_documents({"completed": False})
        
        return {
            "total": total,
            "completed": completed,
            "pending": pending,
            "completion_rate": round((completed / total * 100) if total > 0 else 0, 2)
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching stats: {str(e)}"
        )