from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class TodoBase(BaseModel):
    """Base model for Todo items"""
    title: str = Field(..., min_length=1, max_length=200, description="Title of the todo")
    description: Optional[str] = Field(None, max_length=1000, description="Detailed description")
    completed: bool = Field(default=False, description="Completion status")

class TodoCreate(TodoBase):
    """Model for creating a new todo"""
    pass

class TodoUpdate(BaseModel):
    """Model for updating an existing todo (all fields optional)"""
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    completed: Optional[bool] = None

class TodoResponse(TodoBase):
    """Model for todo responses with MongoDB fields"""
    id: str = Field(alias="_id", description="MongoDB ObjectId as string")
    created_at: datetime = Field(..., description="Creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")
    
    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "_id": "507f1f77bcf86cd799439011",
                "title": "Buy groceries",
                "description": "Milk, eggs, bread",
                "completed": False,
                "created_at": "2024-01-01T12:00:00",
                "updated_at": "2024-01-01T12:00:00"
            }
        }

class UserBase(BaseModel):
    """Base model for User"""
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., description="User email address")
    full_name: Optional[str] = None

class UserCreate(UserBase):
    """Model for creating a new user"""
    password: str = Field(..., min_length=8)

class UserResponse(UserBase):
    """Model for user responses"""
    id: str = Field(alias="_id")
    created_at: datetime
    
    class Config:
        populate_by_name = True

