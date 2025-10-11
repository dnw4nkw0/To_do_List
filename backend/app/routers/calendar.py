"""
Calendar Router
===============
Handles calendar-related endpoints including:
- 14-day calendar view with task organization
- Single day task retrieval
- Calendar visualization support
"""

from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime, timedelta, date, timezone
from typing import Optional

# Import database functions
from app.database import get_todos_collection

# Import models
from app.models import (
    TodoResponse,
    CalendarDayResponse,
    CalendarRangeResponse
)

# Import auth utilities
from app.auth import get_current_active_user

router = APIRouter(prefix="/api/calendar", tags=["Calendar"])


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
    current_user = Depends(get_current_active_user)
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
        todos_collection = get_todos_collection()
        
        # Default to today if no start date provided
        if start_date is None:
            start_date = date.today()
        
        # Calculate end date (14 days from start)
        end_date = start_date + timedelta(days=13)
        
        # Convert to datetime for MongoDB query
        start_datetime = datetime.combine(start_date, datetime.min.time())
        end_datetime = datetime.combine(end_date, datetime.max.time())
        
        # Query todos in date range
        query = {
            "user_id": str(current_user.id),
            "due_date": {
                "$gte": start_datetime,
                "$lte": end_datetime
            }
        }
        
        todos = list(todos_collection.find(query).sort("due_date", 1))
        
        # Organize todos by date
        days_data = []
        current_date = start_date
        total_tasks = 0
        
        for i in range(14):
            day_start = datetime.combine(current_date, datetime.min.time())
            day_end = datetime.combine(current_date, datetime.max.time())
            
            # Filter todos for this specific day
            day_todos = [
                todo for todo in todos
                if day_start <= todo.get("due_date", datetime.min) <= day_end
            ]
            
            # Format todos
            formatted_todos = []
            completed_count = 0
            
            for todo in day_todos:
                # Create a copy to avoid modifying the original
                todo_copy = todo.copy()
                todo_copy["id"] = str(todo_copy["_id"])
                del todo_copy["_id"]
                if todo_copy.get("due_date"):
                    todo_copy["due_date"] = todo_copy["due_date"].date()
                
                if todo_copy.get("completed"):
                    completed_count += 1
                
                formatted_todos.append(TodoResponse(**todo_copy))
            
            # Add day data
            days_data.append(CalendarDayResponse(
                date=current_date.isoformat(),
                tasks=formatted_todos,
                task_count=len(day_todos),
                completed_count=completed_count
            ))
            
            total_tasks += len(day_todos)
            current_date += timedelta(days=1)
        
        return CalendarRangeResponse(
            start_date=start_date.isoformat(),
            end_date=end_date.isoformat(),
            days=days_data,
            total_tasks=total_tasks
        )
        
    except Exception as e:
        print(f"Error fetching calendar data: {e}")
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
    current_user = Depends(get_current_active_user)
):
    """
    Get all tasks for a specific day
    
    Used when user clicks on a day in the calendar to expand and see details.
    """
    try:
        todos_collection = get_todos_collection()
        
        # Convert to datetime range for the entire day
        day_start = datetime.combine(date_param, datetime.min.time())
        day_end = datetime.combine(date_param, datetime.max.time())
        
        # Query todos for this day
        query = {
            "user_id": str(current_user.id),
            "due_date": {
                "$gte": day_start,
                "$lte": day_end
            }
        }
        
        todos = list(todos_collection.find(query).sort([
            ("completed", 1),  # Show incomplete first
            ("priority", -1),  # Then by priority (high to low)
            ("created_at", -1)  # Then by creation time
        ]))
        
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
        print(f"Error fetching day tasks: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching day tasks: {str(e)}"
        )

