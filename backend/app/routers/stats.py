"""
Statistics Router
=================
Handles statistics and analytics endpoints including:
- User task statistics
- Completion rates
- Task breakdowns by priority and status
- Overdue task tracking
"""

from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime, date, timezone

# Import database functions
from app.database import get_todos_collection

# Import models
from app.models import (
    TaskPriority,
    TaskStatus
)

# Import auth utilities
from app.auth import get_current_active_user

router = APIRouter(prefix="/api/stats", tags=["Statistics"])


# ============================================================================
# STATISTICS ENDPOINTS
# ============================================================================

@router.get(
    "/summary",
    summary="Get User Statistics"
)
async def get_user_stats(current_user = Depends(get_current_active_user)):
    """
    Get statistics about user's todos
    
    Returns:
    - Total tasks
    - Completed tasks
    - Pending tasks
    - Completion rate
    - Tasks by priority
    - Tasks by status
    - Overdue tasks
    """
    try:
        todos_collection = get_todos_collection()
        
        user_query = {"user_id": str(current_user.id)}
        
        # Basic counts
        total = todos_collection.count_documents(user_query)
        completed = todos_collection.count_documents({**user_query, "completed": True})
        pending = todos_collection.count_documents({**user_query, "completed": False})
        
        # Priority counts
        priority_counts = {}
        for priority in TaskPriority:
            count = todos_collection.count_documents({
                **user_query,
                "priority": priority.value
            })
            priority_counts[priority.value] = count
        
        # Status counts
        status_counts = {}
        for task_status in TaskStatus:
            count = todos_collection.count_documents({
                **user_query,
                "status": task_status.value
            })
            status_counts[task_status.value] = count
        
        # Overdue tasks (past due date and not completed)
        overdue = todos_collection.count_documents({
            **user_query,
            "completed": False,
            "due_date": {"$lt": datetime.now(timezone.utc)}
        })
        
        # Tasks due today
        today_start = datetime.combine(date.today(), datetime.min.time())
        today_end = datetime.combine(date.today(), datetime.max.time())
        
        due_today = todos_collection.count_documents({
            **user_query,
            "due_date": {"$gte": today_start, "$lte": today_end}
        })
        
        return {
            "total": total,
            "completed": completed,
            "pending": pending,
            "completion_rate": round((completed / total * 100) if total > 0 else 0, 2),
            "by_priority": priority_counts,
            "by_status": status_counts,
            "overdue": overdue,
            "due_today": due_today
        }
        
    except Exception as e:
        print(f"Error fetching stats: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching stats: {str(e)}"
        )

