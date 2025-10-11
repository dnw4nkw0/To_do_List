"""
Todo CRUD Operations
====================
This module contains all the Create, Read, Update, and Delete (CRUD)
operations for the todos collection in the database.
"""

from pymongo.database import Database
from datetime import datetime, timezone
from bson import ObjectId
from typing import List, Optional, Dict, Any

from app.models import TodoCreate, TodoUpdate, TaskPriority, TaskStatus


def create_todo(db: Database, todo: TodoCreate, user_id: str) -> Dict[str, Any]:
    """Create a new todo item for a user."""
    todo_dict = todo.model_dump()
    todo_dict["user_id"] = user_id
    todo_dict["created_at"] = datetime.now(timezone.utc)
    todo_dict["updated_at"] = datetime.now(timezone.utc)
    
    if todo_dict.get("due_date"):
        todo_dict["due_date"] = datetime.combine(
            todo_dict["due_date"],
            datetime.min.time()
        )
    
    result = db.todos.insert_one(todo_dict)
    todo_dict["_id"] = result.inserted_id
    return todo_dict

def get_todos_by_user(db: Database, user_id: str, completed: Optional[bool] = None, priority: Optional[TaskPriority] = None, status_filter: Optional[TaskStatus] = None) -> List[Dict[str, Any]]:
    """Retrieve all todos for a specific user, with optional filters."""
    query = {"user_id": user_id}
    if completed is not None:
        query["completed"] = completed
    if priority is not None:
        query["priority"] = priority.value
    if status_filter is not None:
        query["status"] = status_filter.value
        
    return list(db.todos.find(query).sort([("due_date", 1), ("created_at", -1)]))

def get_todo_by_id(db: Database, todo_id: str) -> Optional[Dict[str, Any]]:
    """Retrieve a single todo by its ID."""
    try:
        return db.todos.find_one({"_id": ObjectId(todo_id)})
    except Exception:
        return None

def update_todo(db: Database, todo_id: str, todo_update: Dict[str, Any]) -> int:
    """Update a todo item."""
    if not todo_update:
        return 0
        
    update_data = todo_update.copy()
    if "due_date" in update_data and update_data["due_date"] is not None:
        update_data["due_date"] = datetime.combine(
            update_data["due_date"],
            datetime.min.time()
        )
    update_data["updated_at"] = datetime.now(timezone.utc)

    result = db.todos.update_one(
        {"_id": ObjectId(todo_id)},
        {"$set": update_data}
    )
    return result.matched_count

def delete_todo_by_id(db: Database, todo_id: str) -> int:
    """Delete a todo item by its ID."""
    try:
        result = db.todos.delete_one({"_id": ObjectId(todo_id)})
        return result.deleted_count
    except Exception:
        return 0
