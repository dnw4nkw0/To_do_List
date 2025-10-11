"""
Data Models Module
==================
This module defines all Pydantic models used for data validation and serialization
in the To-Do List API. These models ensure type safety and data integrity across
the application.

NIST CSF Compliance: Implements data validation (PR.DS-1, PR.DS-2)
"""

from pydantic import BaseModel, Field, EmailStr, field_validator
from typing import Optional, List
from datetime import datetime, date
from enum import Enum


# ============================================================================
# ENUMERATIONS
# ============================================================================

class TaskPriority(str, Enum):
    """
    Task priority levels for better task organization
    LOW: Non-urgent tasks
    MEDIUM: Standard priority tasks
    HIGH: Important tasks requiring attention
    URGENT: Critical tasks requiring immediate action
    """
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class TaskStatus(str, Enum):
    """
    Task completion status
    PENDING: Task not started
    IN_PROGRESS: Task currently being worked on
    COMPLETED: Task finished
    CANCELLED: Task cancelled/abandoned
    """
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


# ============================================================================
# LABEL MODELS (Custom Priority Labels)
# ============================================================================

class LabelBase(BaseModel):
    """
    Base model for custom labels (replaces fixed priority levels)
    Users can create custom labels like "work", "personal", "gym", etc.
    
    NIST CSF: Implements data categorization (ID.AM-5)
    """
    name: str = Field(
        ...,
        min_length=1,
        max_length=50,
        description="Label name (e.g., 'work', 'personal', 'gym')",
        pattern="^[a-zA-Z0-9_\\s-]+$"  # Alphanumeric, spaces, hyphens, underscores only
    )
    color: str = Field(
        default="#3B82F6",
        description="Hex color code for the label",
        pattern="^#[0-9A-Fa-f]{6}$"  # Valid hex color
    )
    description: Optional[str] = Field(
        None,
        max_length=200,
        description="Optional description for the label"
    )


class LabelCreate(LabelBase):
    """Model for creating a new label"""
    pass


class LabelUpdate(BaseModel):
    """
    Model for updating a label
    All fields are optional for partial updates
    """
    name: Optional[str] = Field(
        None,
        min_length=1,
        max_length=50,
        pattern="^[a-zA-Z0-9_\\s-]+$"
    )
    color: Optional[str] = Field(
        None,
        pattern="^#[0-9A-Fa-f]{6}$"
    )
    description: Optional[str] = Field(
        None,
        max_length=200
    )


class LabelResponse(LabelBase):
    """Model for label API responses"""
    id: str = Field(..., description="Unique label identifier")
    user_id: str = Field(..., description="ID of the user who owns this label")
    created_at: datetime = Field(..., description="Creation timestamp")
    updated_at: Optional[datetime] = Field(None, description="Last update timestamp")
    task_count: int = Field(default=0, description="Number of tasks using this label")
    
    class Config:
        json_schema_extra = {
            "example": {
                "id": "507f1f77bcf86cd799439011",
                "name": "work",
                "color": "#3B82F6",
                "description": "Work-related tasks",
                "user_id": "507f1f77bcf86cd799439012",
                "created_at": "2025-10-10T12:00:00Z",
                "updated_at": "2025-10-10T12:00:00Z",
                "task_count": 5
            }
        }


# ============================================================================
# TODO/TASK MODELS
# ============================================================================

class TodoBase(BaseModel):
    """
    Base model for Todo items containing core fields
    
    Fields:
        title: Brief description of the task (1-200 characters)
        description: Detailed description of the task (optional, max 1000 chars)
        completed: Boolean flag indicating if task is done
        label_ids: List of custom label IDs (replaces fixed priority)
        priority: Legacy priority field (kept for backward compatibility)
        status: Current task status
        due_date: Optional due date for calendar functionality
        tags: Optional list of tags for categorization
    
    NIST CSF: Implements data integrity (PR.DS-1)
    """
    title: str = Field(
        ..., 
        min_length=1, 
        max_length=200, 
        description="Title of the todo item"
    )
    description: Optional[str] = Field(
        None, 
        max_length=1000, 
        description="Detailed description of the task"
    )
    completed: bool = Field(
        default=False, 
        description="Completion status of the task"
    )
    label_ids: List[str] = Field(
        default=[],
        description="List of custom label IDs for categorization"
    )
    priority: Optional[TaskPriority] = Field(
        default=TaskPriority.MEDIUM,
        description="Legacy priority level (for backward compatibility, can be null)"
    )
    status: TaskStatus = Field(
        default=TaskStatus.PENDING,
        description="Current status of the task"
    )
    due_date: Optional[date] = Field(
        None,
        description="Due date for the task (for calendar view)"
    )
    tags: Optional[List[str]] = Field(
        default=[],
        description="Tags for categorizing tasks"
    )


class TodoCreate(TodoBase):
    """
    Model for creating a new todo item
    Inherits all fields from TodoBase
    Used in POST /todos endpoint
    """
    pass


class TodoUpdate(BaseModel):
    """
    Model for updating an existing todo
    All fields are optional to allow partial updates
    Used in PUT /todos/{todo_id} endpoint
    """
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    completed: Optional[bool] = None
    label_ids: Optional[List[str]] = Field(None, description="List of custom label IDs")
    priority: Optional[TaskPriority] = None
    status: Optional[TaskStatus] = None
    due_date: Optional[date] = None
    tags: Optional[List[str]] = None


class TodoResponse(TodoBase):
    """
    Model for todo responses including database-generated fields
    
    Additional Fields:
        id: MongoDB ObjectId converted to string
        user_id: ID of the user who owns this task
        created_at: Timestamp when task was created
        updated_at: Timestamp when task was last modified
    """
    id: str = Field(..., description="MongoDB ObjectId as string")
    user_id: str = Field(..., description="ID of the user who owns this task")
    created_at: datetime = Field(..., description="Creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")
    
    class Config:
        """Pydantic configuration for the model"""
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "id": "507f1f77bcf86cd799439011",
                "title": "Complete project documentation",
                "description": "Write comprehensive API documentation",
                "completed": False,
                "priority": "high",
                "status": "in_progress",
                "due_date": "2024-12-31",
                "tags": ["work", "documentation"],
                "user_id": "507f1f77bcf86cd799439012",
                "created_at": "2024-01-01T12:00:00",
                "updated_at": "2024-01-01T12:00:00"
            }
        }


# ============================================================================
# USER AUTHENTICATION MODELS
# ============================================================================

class UserBase(BaseModel):
    """
    Base model for User containing core user information
    
    Fields:
        username: Unique username (3-50 characters)
        email: Valid email address
        full_name: Optional full name of the user
    """
    username: str = Field(
        ..., 
        min_length=3, 
        max_length=50,
        description="Unique username"
    )
    email: EmailStr = Field(
        ..., 
        description="User email address"
    )
    full_name: Optional[str] = Field(
        None,
        max_length=100,
        description="Full name of the user"
    )
    
    @field_validator('username')
    def username_alphanumeric(cls, v):
        """
        Validate that username contains only alphanumeric characters and underscores
        Security measure to prevent injection attacks
        """
        if not v.replace('_', '').isalnum():
            raise ValueError('Username must contain only alphanumeric characters and underscores')
        return v.lower()


class UserCreate(UserBase):
    """
    Model for user registration
    
    Additional Fields:
        password: User password (minimum 8 characters)
        
    Security Note: Password is validated but never stored in plain text
    It will be hashed using bcrypt before database storage
    """
    password: str = Field(
        ..., 
        min_length=12,
        description="User password (will be hashed)"
    )
    
    @field_validator('password')
    def password_strength(cls, v):
        """
        Validate password strength
        Requirements:
        - At least 8 characters
        - Contains at least one uppercase letter
        - Contains at least one lowercase letter
        - Contains at least one digit
        
        NIST CSF Compliance: Strong password requirements (PR.AC-1)
        """
        if len(v) < 12:
            raise ValueError('Password must be at least 12 characters long')
        if not any(char.isupper() for char in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(char.islower() for char in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(char.isdigit() for char in v):
            raise ValueError('Password must contain at least one digit')
        return v


class UserLogin(BaseModel):
    """
    Model for user login
    
    Fields:
        username: Username or email
        password: User password
    """
    username: str = Field(..., description="Username or email")
    password: str = Field(..., description="User password")


class UserResponse(UserBase):
    """
    Model for user responses (password excluded for security)
    
    Additional Fields:
        id: MongoDB ObjectId as string
        created_at: Account creation timestamp
        is_active: Account active status
        password_updated_at: Last password update timestamp
    """
    id: str = Field(..., description="User ID")
    created_at: datetime = Field(..., description="Account creation date")
    is_active: bool = Field(default=True, description="Account active status")
    password_updated_at: Optional[datetime] = Field(None, description="Last password update timestamp")
    
    class Config:
        """Pydantic configuration"""
        populate_by_name = True


class UserInDB(UserBase):
    """
    Model for user data as stored in database
    Includes hashed password for authentication
    
    Security Note: This model is only used internally and never exposed via API
    """
    id: str = Field(alias="_id")
    hashed_password: str = Field(..., description="Bcrypt hashed password")
    created_at: datetime
    is_active: bool = True
    last_login: Optional[datetime] = None
    password_updated_at: Optional[datetime] = Field(None, description="Last password update timestamp")
    
    class Config:
        """Pydantic configuration"""
        populate_by_name = True


# ============================================================================
# TOKEN MODELS (JWT)
# ============================================================================

class Token(BaseModel):
    """
    JWT token response model
    
    Fields:
        access_token: JWT access token
        token_type: Type of token (always "bearer")
        expires_in: Token expiration time in seconds
    """
    access_token: str = Field(..., description="JWT access token")
    token_type: str = Field(default="bearer", description="Token type")
    expires_in: int = Field(..., description="Token expiration time in seconds")


class TokenData(BaseModel):
    """
    Data stored in JWT token payload
    
    Fields:
        username: Username of the authenticated user
        user_id: User ID from database
        exp: Token expiration timestamp
    """
    username: Optional[str] = None
    user_id: Optional[str] = None
    exp: Optional[datetime] = None


# ============================================================================
# API RESPONSE MODELS
# ============================================================================

class MessageResponse(BaseModel):
    """
    Generic message response for API operations
    """
    message: str = Field(..., description="Response message")
    detail: Optional[str] = Field(None, description="Additional details")


class ErrorResponse(BaseModel):
    """
    Standard error response format
    """
    error: str = Field(..., description="Error type")
    message: str = Field(..., description="Error message")
    detail: Optional[str] = Field(None, description="Additional error details")


# ============================================================================
# CALENDAR MODELS
# ============================================================================

class CalendarDayResponse(BaseModel):
    """
    Model for calendar day view
    Contains all tasks for a specific date
    """
    date: str = Field(..., description="The date (ISO format: YYYY-MM-DD)")
    tasks: List[TodoResponse] = Field(..., description="Tasks for this date")
    task_count: int = Field(..., description="Total number of tasks")
    completed_count: int = Field(..., description="Number of completed tasks")


class CalendarRangeResponse(BaseModel):
    """
    Model for calendar range view (14-day view)
    """
    start_date: str = Field(..., description="Start date of the range (ISO format: YYYY-MM-DD)")
    end_date: str = Field(..., description="End date of the range (ISO format: YYYY-MM-DD)")
    days: List[CalendarDayResponse] = Field(..., description="Daily task data")
    total_tasks: int = Field(..., description="Total tasks in range")
