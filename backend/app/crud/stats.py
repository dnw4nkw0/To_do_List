"""
Statistics CRUD Operations
========================
This module contains CRUD operations for calculating and retrieving user statistics.
"""

from pymongo.database import Database
from typing import Dict, Any

def get_user_stats(db: Database, user_id: str) -> Dict[str, Any]:
    """
    Calculate and retrieve statistics for a specific user.
    
    IMPORTANT: The app uses BOTH `completed` boolean and `status` fields.
    We prioritize the `completed` field for accurate counting.
    """
    
    # Total tasks
    total_tasks = db.todos.count_documents({"user_id": user_id})
    
    # Completed tasks - use the `completed` boolean field for accuracy
    completed_tasks = db.todos.count_documents({
        "user_id": user_id, 
        "completed": True
    })
    
    # Pending tasks - tasks that are NOT completed
    pending_tasks = db.todos.count_documents({
        "user_id": user_id,
        "completed": False
    })
    
    # Total labels
    total_labels = db.labels.count_documents({"user_id": user_id})
    
    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks,
        "total_labels": total_labels
    }
