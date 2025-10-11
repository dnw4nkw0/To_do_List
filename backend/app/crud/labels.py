"""
Label CRUD Operations
===================
This module contains all the Create, Read, Update, and Delete (CRUD)
operations for the labels collection in the database.
"""

from pymongo.database import Database
from datetime import datetime, timezone
from bson import ObjectId
from typing import List, Optional, Dict, Any

from app.models import LabelCreate, LabelUpdate


def create_label(db: Database, label: LabelCreate, user_id: str) -> Dict[str, Any]:
    """Create a new label for a user."""
    label_doc = {
        "user_id": user_id,
        "name": label.name,
        "color": label.color,
        "description": label.description,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    result = db.labels.insert_one(label_doc)
    label_doc["_id"] = result.inserted_id
    return label_doc

def get_label_by_name(db: Database, user_id: str, name: str) -> Optional[Dict[str, Any]]:
    """Retrieve a label by name for a specific user."""
    return db.labels.find_one({"user_id": user_id, "name": name.lower()})

def get_labels_by_user(db: Database, user_id: str) -> List[Dict[str, Any]]:
    """Retrieve all labels for a specific user."""
    return list(db.labels.find({"user_id": user_id}).sort("created_at", -1))

def get_label_by_id(db: Database, label_id: str) -> Optional[Dict[str, Any]]:
    """Retrieve a single label by its ID."""
    try:
        return db.labels.find_one({"_id": ObjectId(label_id)})
    except Exception:
        return None

def count_tasks_with_label(db: Database, user_id: str, label_id: str) -> int:
    """Count how many of a user's tasks are associated with a specific label."""
    return db.todos.count_documents({"user_id": user_id, "label_ids": label_id})

def update_label(db: Database, label_id: str, update_data: Dict[str, Any]) -> int:
    """Update a label."""
    if not update_data:
        return 0
    
    update_data["updated_at"] = datetime.now(timezone.utc)
    result = db.labels.update_one(
        {"_id": ObjectId(label_id)},
        {"$set": update_data}
    )
    return result.matched_count

def delete_label_by_id(db: Database, label_id: str) -> int:
    """Delete a label by its ID."""
    try:
        result = db.labels.delete_one({"_id": ObjectId(label_id)})
        return result.deleted_count
    except Exception:
        return 0
