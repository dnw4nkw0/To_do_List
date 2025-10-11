"""
User CRUD Operations
====================
This module contains all the Create, Read, Update, and Delete (CRUD)
operations for the users collection in the database.
"""

from pymongo.database import Database
from datetime import datetime, timezone
from bson import ObjectId
from typing import Optional, Dict, Any

from app.models import UserCreate

def get_user_by_username(db: Database, username: str) -> Optional[Dict[str, Any]]:
    """Find a single user by their username."""
    return db.users.find_one({"username": username})

def get_user_by_email(db: Database, email: str) -> Optional[Dict[str, Any]]:
    """Find a single user by their email address."""
    return db.users.find_one({"email": email})

def get_user_by_username_and_email(db: Database, username: str, email: str) -> Optional[Dict[str, Any]]:
    """Find a single user by both their username and email address."""
    return db.users.find_one({"username": username, "email": email})

def get_user_by_id(db: Database, user_id: str) -> Optional[Dict[str, Any]]:
    """Find a single user by their ID."""
    try:
        return db.users.find_one({"_id": ObjectId(user_id)})
    except Exception:
        return None

def create_user(db: Database, user_data: UserCreate, hashed_password: str) -> Dict[str, Any]:
    """Create a new user in the database."""
    current_time = datetime.now(timezone.utc)
    
    user_doc = {
        "username": user_data.username.lower(),
        "email": user_data.email.lower(),
        "full_name": user_data.full_name,
        "hashed_password": hashed_password,
        "created_at": current_time,
        "is_active": True,
        "last_login": None,
        "password_updated_at": current_time
    }
    
    result = db.users.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id
    return user_doc

def update_user_profile(db: Database, user_id: ObjectId, update_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """Update a user's profile information."""
    if not update_data:
        return get_user_by_id(db, str(user_id))

    db.users.update_one(
        {"_id": user_id},
        {"$set": update_data}
    )
    return get_user_by_id(db, str(user_id))

def update_user_password(db: Database, user_id: ObjectId, new_hashed_password: str):
    """Update a user's password."""
    db.users.update_one(
        {"_id": user_id},
        {
            "$set": {
                "hashed_password": new_hashed_password,
                "password_updated_at": datetime.now(timezone.utc)
            },
            "$unset": {"password_needs_update": ""}
        }
    )

def delete_user_cascade(db: Database, user_id: str) -> Dict[str, Any]:
    """
    Delete a user and all their associated data (CASCADE DELETE).
    
    This function removes:
    - The user account
    - All todos/tasks created by the user
    - All labels created by the user
    
    Args:
        db: Database instance
        user_id: User ID as string
        
    Returns:
        Dictionary with deletion statistics
        
    Security Note:
        This is a destructive operation and should only be called
        after proper authentication and authorization checks.
        
    NIST CSF: PR.DS-1 (Data lifecycle management)
    """
    try:
        user_object_id = ObjectId(user_id)
        
        # Track deletion statistics
        stats = {
            "user_deleted": False,
            "todos_deleted": 0,
            "labels_deleted": 0
        }
        
        # 1. Delete all todos/tasks belonging to the user
        todos_result = db.todos.delete_many({"user_id": user_id})
        stats["todos_deleted"] = todos_result.deleted_count
        
        # 2. Delete all labels belonging to the user
        labels_result = db.labels.delete_many({"user_id": user_id})
        stats["labels_deleted"] = labels_result.deleted_count
        
        # 3. Finally, delete the user account
        user_result = db.users.delete_one({"_id": user_object_id})
        stats["user_deleted"] = user_result.deleted_count > 0
        
        return stats
        
    except Exception as e:
        # If any error occurs, it will be handled by the calling function
        raise e

def soft_delete_user(db: Database, user_id: ObjectId) -> bool:
    """
    Soft delete a user by setting is_active to False.
    
    This preserves the user data but marks the account as inactive.
    Useful for temporary account deactivation.
    
    Args:
        db: Database instance
        user_id: User ObjectId
        
    Returns:
        True if successful, False otherwise
    """
    result = db.users.update_one(
        {"_id": user_id},
        {
            "$set": {
                "is_active": False,
                "deactivated_at": datetime.now(timezone.utc)
            }
        }
    )
    return result.modified_count > 0
