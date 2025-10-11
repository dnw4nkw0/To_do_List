"""
Calendar Router
===============
Handles calendar-related endpoints including:
- 14-day calendar view with task organization
- Single day task retrieval
- Calendar visualization support
"""

import logging
from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime, timedelta, date, timezone
from typing import Optional

# Import database functions
from app.database import get_database
from pymongo.database import Database

# Import CRUD operations
from app.crud import calendar as crud_calendar

# Import models
from app.models import (
    TodoResponse,
    CalendarDayResponse,
    CalendarRangeResponse
)

# Import auth utilities
from app.auth import get_current_active_user

router = APIRouter(prefix="/api/calendar", tags=["Calendar"])

# Configure logger
logger = logging.getLogger(__name__)


# ============================================================================
# CALENDAR ENDPOINTS
# ============================================================================

@router.get(
    "/14-days",
    response_model=CalendarRangeResponse,
    summary="Get 14-Day Calendar View"
)
async def get_14_day_calendar(
    start_date: Optional[date] = None,
    current_user = Depends(get_current_active_user),
    db: Database = Depends(get_database)
):
    """
    Get todos organized by day for a 14-day period
    
    Parameters:
    - start_date: Starting date (defaults to today)
    
    Returns calendar view with:
    - Date for each day
    - Tasks for that day
    - Task counts (total and completed)
    
    Used for the calendar visualization with colored dots.
    """
    try:
        # Default to today if no start date provided
        if start_date is None:
            start_date = date.today()
        
        # Calculate end date (14 days from start)
        end_date = start_date + timedelta(days=14) # Use 14 to get a lt range
        
        # Convert to datetime for MongoDB query
        start_datetime = datetime.combine(start_date, datetime.min.time())
        end_datetime = datetime.combine(end_date, datetime.min.time())
        
        todos = crud_calendar.get_tasks_due_in_date_range(
            db, str(current_user.id), start_datetime, end_datetime
        )
        
        # Organize todos by date
        days_data = {}
        for i in range(14):
            current_date = start_date + timedelta(days=i)
            days_data[current_date.isoformat()] = {
                "date": current_date.isoformat(),
                "tasks": [],
                "task_count": 0,
                "completed_count": 0
            }

        total_tasks = 0
        for todo in todos:
            due_date_iso = todo.get("due_date").date().isoformat()
            if due_date_iso in days_data:
                todo["id"] = str(todo["_id"])
                if todo.get("due_date"):
                    todo["due_date"] = todo["due_date"].date()
                
                formatted_todo = TodoResponse(**todo)
                days_data[due_date_iso]["tasks"].append(formatted_todo)
                days_data[due_date_iso]["task_count"] += 1
                if todo.get("completed"):
                    days_data[due_date_iso]["completed_count"] += 1
                total_tasks += 1
        
        # Convert dict to list of CalendarDayResponse
        days_list = [CalendarDayResponse(**day_data) for day_data in days_data.values()]

        return CalendarRangeResponse(
            start_date=start_date.isoformat(),
            end_date=(start_date + timedelta(days=13)).isoformat(),
            days=days_list,
            total_tasks=total_tasks
        )
        
    except Exception as e:
        logger.error(f"Error fetching calendar data: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching calendar data: {str(e)}"
        )


@router.get(
    "/day/{date_param}",
    response_model=CalendarDayResponse,
    summary="Get Tasks for Specific Day"
)
async def get_day_tasks(
    date_param: date,
    current_user = Depends(get_current_active_user),
    db: Database = Depends(get_database)
):
    """
    Get all tasks for a specific day
    
    Used when user clicks on a day in the calendar to expand and see details.
    """
    try:
        day_start = datetime.combine(date_param, datetime.min.time())
        todos = crud_calendar.get_tasks_for_day(db, str(current_user.id), day_start)
        
        # Format todos
        formatted_todos = []
        completed_count = 0
        
        for todo in todos:
            # Create a copy to avoid side effects
            todo_copy = todo.copy()
            todo_copy["id"] = str(todo_copy["_id"])
            del todo_copy["_id"]
            if todo_copy.get("due_date"):
                todo_copy["due_date"] = todo_copy["due_date"].date()
            
            if todo_copy.get("completed"):
                completed_count += 1
            
            formatted_todos.append(TodoResponse(**todo_copy))
        
        return CalendarDayResponse(
            date=date_param.isoformat(),
            tasks=formatted_todos,
            task_count=len(todos),
            completed_count=completed_count
        )
        
    except Exception as e:
        logger.error(f"Error fetching day tasks: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching day tasks: {str(e)}"
        )

