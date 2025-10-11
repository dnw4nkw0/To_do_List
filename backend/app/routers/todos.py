"""
Todos Router
============
Handles all todo/task-related endpoints including:
- Create, Read, Update, Delete operations for todos
- Filtering and sorting todos
- Task status and priority management
"""

from fastapi import APIRouter, HTTPException, status, Depends, Request
from datetime import datetime, timezone
from bson import ObjectId
from typing import List, Optional

# Import database functions
from app.database import get_todos_collection

# Import models
from app.models import (
    TodoCreate,
    TodoUpdate,
    TodoResponse,
    TaskPriority,
    TaskStatus
)

# Import auth utilities
from app.auth import (
    get_current_active_user,
    require_resource_ownership
)

# Import security utilities
from app.security_utils import (
    sanitize_string_input,
    sanitize_object_id,
    sanitize_error_message,
    log_security_event,
    log_authorization_check,
    log_data_access,
    get_client_ip
)

router = APIRouter(prefix="/api/todos", tags=["Todos"])


# ============================================================================
# TODO CRUD ENDPOINTS
# ============================================================================

@router.post(
    "",
    response_model=TodoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create New Todo"
)
async def create_todo(
    todo: TodoCreate,
    current_user = Depends(get_current_active_user),
    request: Request = None
):
    """
    Create a new todo item
    
    Process:
    1. Validate todo data (Pydantic)
    2. Sanitize inputs to prevent injection
    3. Add user_id to associate todo with current user
    4. Add timestamps
    5. Insert into database
    6. Return created todo
    
    Authorization: User can only create todos for themselves
    NIST CSF: PR.AC-4 - Access permissions managed
    Security: Input sanitization and audit logging
    """
    client_ip = get_client_ip(request) if request else None
    
    try:
        todos_collection = get_todos_collection()
        
        # Create todo document with sanitized inputs
        todo_dict = todo.dict()
        todo_dict["title"] = sanitize_string_input(todo_dict["title"], max_length=200)
        if todo_dict.get("description"):
            todo_dict["description"] = sanitize_string_input(todo_dict["description"], max_length=1000)
        
        todo_dict["user_id"] = str(current_user.id)
        todo_dict["created_at"] = datetime.now(timezone.utc)
        todo_dict["updated_at"] = datetime.now(timezone.utc)
        
        # Convert date to datetime for MongoDB storage if present
        if todo_dict.get("due_date"):
            todo_dict["due_date"] = datetime.combine(
                todo_dict["due_date"],
                datetime.min.time()
            )
        
        # Insert into database
        result = todos_collection.insert_one(todo_dict)
        
        # Log data access
        log_data_access(
            user_id=str(current_user.id),
            resource_type="todo",
            action="create",
            resource_id=str(result.inserted_id),
            ip_address=client_ip
        )
        
        # Prepare response
        todo_dict["id"] = str(result.inserted_id)
        
        # Convert datetime back to date for response
        if todo_dict.get("due_date"):
            todo_dict["due_date"] = todo_dict["due_date"].date()
        
        return TodoResponse(**todo_dict)
        
    except Exception as e:
        # Log error internally
        log_security_event(
            event_type="todo_create_error",
            user_id=str(current_user.id),
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        
        # Return sanitized error
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(e, show_details=False)
        )


@router.get(
    "",
    response_model=List[TodoResponse],
    summary="Get All Todos"
)
async def get_todos(
    completed: Optional[bool] = None,
    priority: Optional[TaskPriority] = None,
    status_filter: Optional[TaskStatus] = None,
    current_user = Depends(get_current_active_user)
):
    """
    Get all todos for the current user
    
    Query Parameters:
    - completed: Filter by completion status (true/false)
    - priority: Filter by priority (low/medium/high/urgent)
    - status_filter: Filter by status (pending/in_progress/completed/cancelled)
    
    Authorization: Users can only see their own todos
    NIST CSF: PR.AC-4 - Access permissions managed
    """
    try:
        todos_collection = get_todos_collection()
        
        # Build query filter
        # Always filter by user_id to ensure users only see their own todos
        query = {"user_id": str(current_user.id)}
        
        if completed is not None:
            query["completed"] = completed
        
        if priority is not None:
            query["priority"] = priority.value
        
        if status_filter is not None:
            query["status"] = status_filter.value
        
        # Fetch todos sorted by due date (ascending) and created date (descending)
        todos = list(todos_collection.find(query).sort([
            ("due_date", 1),
            ("created_at", -1)
        ]))
        
        # Format response
        formatted_todos = []
        for todo in todos:
            todo["id"] = str(todo["_id"])
            del todo["_id"]
            
            # Convert datetime to date for due_date
            if todo.get("due_date"):
                todo["due_date"] = todo["due_date"].date()
            
            formatted_todos.append(TodoResponse(**todo))
        
        return formatted_todos
        
    except Exception as e:
        print(f"Error fetching todos: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching todos: {str(e)}"
        )


@router.get(
    "/{todo_id}",
    response_model=TodoResponse,
    summary="Get Single Todo"
)
async def get_todo(
    todo_id: str,
    current_user = Depends(get_current_active_user),
    request: Request = None
):
    """
    Get a specific todo by ID
    
    Authorization: User can only access their own todos
    NIST CSF: PR.AC-4 - Access permissions managed
    Security: ID validation and sanitization
    """
    client_ip = get_client_ip(request) if request else None
    todo_id_sanitized = sanitize_object_id(todo_id)
    
    try:
        if not todo_id_sanitized:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid task ID format"
            )
        
        todos_collection = get_todos_collection()
        
        # Validate ObjectId format
        try:
            object_id = ObjectId(todo_id_sanitized)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid task ID format"
            )
        
        # Fetch todo
        todo = todos_collection.find_one({"_id": object_id})
        
        if not todo:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Task not found"
            )
        
        # Verify ownership
        if todo["user_id"] != str(current_user.id):
            log_authorization_check(
                user_id=str(current_user.id),
                resource_type="todo",
                resource_id=todo_id_sanitized,
                action="read",
                granted=False,
                ip_address=client_ip
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
        
        # Format response
        todo["id"] = str(todo["_id"])
        del todo["_id"]
        if todo.get("due_date"):
            todo["due_date"] = todo["due_date"].date()
        
        return TodoResponse(**todo)
        
    except HTTPException:
        raise
    except Exception as e:
        # Log error internally
        log_security_event(
            event_type="todo_fetch_error",
            user_id=str(current_user.id),
            resource_id=todo_id_sanitized,
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        
        # Return sanitized error
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(e, show_details=False)
        )


@router.put(
    "/{todo_id}",
    response_model=TodoResponse,
    summary="Update Todo"
)
async def update_todo(
    todo_id: str,
    todo_update: TodoUpdate,
    current_user = Depends(get_current_active_user),
    request: Request = None
):
    """
    Update an existing todo
    
    All fields are optional - only provided fields will be updated.
    
    Authorization: User can only update their own todos
    NIST CSF: PR.AC-4 - Access permissions managed
    Security: Input sanitization and audit logging
    """
    client_ip = get_client_ip(request) if request else None
    todo_id_sanitized = sanitize_object_id(todo_id)
    
    try:
        if not todo_id_sanitized:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid task ID format"
            )
        
        todos_collection = get_todos_collection()
        
        # Validate ObjectId format
        try:
            object_id = ObjectId(todo_id_sanitized)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid task ID format"
            )
        
        # Check if todo exists and verify ownership
        existing_todo = todos_collection.find_one({"_id": object_id})
        
        if not existing_todo:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Task not found"
            )
        
        # Verify ownership
        if existing_todo["user_id"] != str(current_user.id):
            log_authorization_check(
                user_id=str(current_user.id),
                resource_type="todo",
                resource_id=todo_id_sanitized,
                action="update",
                granted=False,
                ip_address=client_ip
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
        
        # Build update data with sanitization
        update_data = {}
        for k, v in todo_update.dict().items():
            if v is not None:
                if k == "title":
                    update_data[k] = sanitize_string_input(v, max_length=200)
                elif k == "description":
                    update_data[k] = sanitize_string_input(v, max_length=1000)
                else:
                    update_data[k] = v
        
        if not update_data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No fields to update"
            )
        
        # Convert date to datetime if present
        if "due_date" in update_data:
            update_data["due_date"] = datetime.combine(
                update_data["due_date"],
                datetime.min.time()
            )
        
        # Add updated_at timestamp
        update_data["updated_at"] = datetime.now(timezone.utc)
        
        # Update in database
        result = todos_collection.update_one(
            {"_id": object_id},
            {"$set": update_data}
        )
        
        if result.matched_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Task not found"
            )
        
        # Log data access
        log_data_access(
            user_id=str(current_user.id),
            resource_type="todo",
            action="update",
            resource_id=todo_id_sanitized,
            ip_address=client_ip
        )
        
        # Fetch and return updated todo
        updated_todo = todos_collection.find_one({"_id": object_id})
        updated_todo["id"] = str(updated_todo["_id"])
        del updated_todo["_id"]
        
        if updated_todo.get("due_date"):
            updated_todo["due_date"] = updated_todo["due_date"].date()
        
        return TodoResponse(**updated_todo)
        
    except HTTPException:
        raise
    except Exception as e:
        # Log error internally
        log_security_event(
            event_type="todo_update_error",
            user_id=str(current_user.id),
            resource_id=todo_id_sanitized,
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        
        # Return sanitized error
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(e, show_details=False)
        )


@router.delete(
    "/{todo_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete Todo"
)
async def delete_todo(
    todo_id: str,
    current_user = Depends(get_current_active_user)
):
    """
    Delete a todo
    
    Authorization: User can only delete their own todos
    NIST CSF: PR.AC-4 - Access permissions managed
    """
    try:
        todos_collection = get_todos_collection()
        
        # Validate ObjectId format
        try:
            object_id = ObjectId(todo_id)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid todo ID format"
            )
        
        # Check if todo exists and verify ownership
        existing_todo = todos_collection.find_one({"_id": object_id})
        
        if not existing_todo:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Todo with id {todo_id} not found"
            )
        
        # Verify ownership
        require_resource_ownership(existing_todo["user_id"], current_user)
        
        # Delete from database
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
        print(f"Error deleting todo: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting todo: {str(e)}"
        )

