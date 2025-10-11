"""
Calendar CRUD Operations
======================
This module contains all the Create, Read, Update, and Delete (CRUD)
operations for calendar-related data, primarily derived from todos.
"""

from pymongo.database import Database
from datetime import datetime, timedelta
from typing import List, Dict, Any

def get_tasks_due_in_date_range(db: Database, user_id: str, start_date: datetime, end_date: datetime) -> List[Dict[str, Any]]:
    """Retrieve tasks due within a specific date range for a user."""
    query = {
        "user_id": user_id,
        "due_date": {
            "$gte": start_date,
            "$lt": end_date
        }
    }
    return list(db.todos.find(query).sort("due_date", 1))

def get_tasks_for_day(db: Database, user_id: str, date: datetime) -> List[Dict[str, Any]]:
    """Retrieve all tasks for a specific day for a user."""
    start_of_day = date.replace(hour=0, minute=0, second=0, microsecond=0)
    end_of_day = start_of_day + timedelta(days=1)
    
    query = {
        "user_id": user_id,
        "due_date": {
            "$gte": start_of_day,
            "$lt": end_of_day
        }
    }
    return list(db.todos.find(query).sort("priority", -1))
