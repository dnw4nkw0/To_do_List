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
import logging

# Import database functions
from app.database import get_database
from pymongo.database import Database

# Import CRUD operations
from app.crud import todos as crud_todos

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

# Configure logger
logger = logging.getLogger(__name__)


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
    request: Request = None,
    db: Database = Depends(get_database)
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
        # Sanitize inputs before creating
        todo.title = sanitize_string_input(todo.title, max_length=200)
        if todo.description:
            todo.description = sanitize_string_input(todo.description, max_length=1000)

        todo_doc = crud_todos.create_todo(db, todo, str(current_user.id))
        
        # Log data access
        log_data_access(
            user_id=str(current_user.id),
            resource_type="todo",
            action="create",
            resource_id=str(todo_doc["_id"]),
            ip_address=client_ip
        )
        
        # Prepare response
        todo_doc["id"] = str(todo_doc["_id"])
        
        # Convert datetime back to date for response
        if todo_doc.get("due_date"):
            todo_doc["due_date"] = todo_doc["due_date"].date()
        
        return TodoResponse(**todo_doc)
        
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
            detail=sanitize_error_message(str(e), expose_details=False)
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
    current_user = Depends(get_current_active_user),
    db: Database = Depends(get_database)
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
        todos = crud_todos.get_todos_by_user(
            db,
            user_id=str(current_user.id),
            completed=completed,
            priority=priority,
            status_filter=status_filter
        )
        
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
        logger.error(f"Error fetching todos: {e}", exc_info=True)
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
    request: Request = None,
    db: Database = Depends(get_database)
):
    """
    Get a specific todo by ID
    
    Authorization: User can only access their own todos
    NIST CSF: PR.AC-4 - Access permissions managed
    Security: ID validation and sanitization
    """
    client_ip = get_client_ip(request) if request else None
    
    try:
        todo = crud_todos.get_todo_by_id(db, todo_id)
        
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
                resource_id=todo_id,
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
            resource_id=todo_id,
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        
        # Return sanitized error
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(str(e), expose_details=False)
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
    request: Request = None,
    db: Database = Depends(get_database)
):
    """
    Update an existing todo
    
    All fields are optional - only provided fields will be updated.
    
    Authorization: User can only update their own todos
    NIST CSF: PR.AC-4 - Access permissions managed
    Security: Input sanitization and audit logging
    """
    client_ip = get_client_ip(request) if request else None
    
    try:
        existing_todo = crud_todos.get_todo_by_id(db, todo_id)
        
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
                resource_id=todo_id,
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
        for k, v in todo_update.model_dump(exclude_unset=True).items():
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
        
        matched_count = crud_todos.update_todo(db, todo_id, update_data)
        
        if matched_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Task not found"
            )
        
        # Log data access
        log_data_access(
            user_id=str(current_user.id),
            resource_type="todo",
            action="update",
            resource_id=todo_id,
            ip_address=client_ip
        )
        
        # Fetch and return updated todo
        updated_todo = crud_todos.get_todo_by_id(db, todo_id)
        if updated_todo:
            updated_todo["id"] = str(updated_todo["_id"])
            if updated_todo.get("due_date"):
                updated_todo["due_date"] = updated_todo["due_date"].date()
            return TodoResponse(**updated_todo)
        
        # Fallback in case of an issue
        raise HTTPException(status_code=500, detail="Could not retrieve updated task")
        
    except HTTPException:
        raise
    except Exception as e:
        # Log error internally
        log_security_event(
            event_type="todo_update_error",
            user_id=str(current_user.id),
            resource_id=todo_id,
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        
        # Return sanitized error
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(str(e), expose_details=False)
        )


@router.delete(
    "/{todo_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete Todo"
)
async def delete_todo(
    todo_id: str,
    current_user = Depends(get_current_active_user),
    db: Database = Depends(get_database)
):
    """
    Delete a todo
    
    Authorization: User can only delete their own todos
    NIST CSF: PR.AC-4 - Access permissions managed
    """
    try:
        existing_todo = crud_todos.get_todo_by_id(db, todo_id)
        
        if not existing_todo:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Todo with id {todo_id} not found"
            )
        
        # Verify ownership
        require_resource_ownership(existing_todo["user_id"], current_user)
        
        deleted_count = crud_todos.delete_todo_by_id(db, todo_id)
        
        if deleted_count == 0:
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
        logger.error(f"Error deleting todo: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting todo: {str(e)}"
        )

