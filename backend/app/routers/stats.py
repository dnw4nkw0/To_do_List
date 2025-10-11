"""
Statistics Router
=================
Handles statistics and analytics endpoints including:
- User task statistics
- Completion rates
- Task breakdowns by priority and status
- Overdue task tracking
"""
import logging

from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime, date, timezone

# Import database functions
from app.database import get_database
from pymongo.database import Database

# Import CRUD operations
from app.crud import stats as crud_stats

# Import models
from app.models import (
    TaskPriority,
    TaskStatus
)

# Import auth utilities
from app.auth import get_current_active_user

router = APIRouter(prefix="/api/stats", tags=["Statistics"])

# Configure logger
logger = logging.getLogger(__name__)


# ============================================================================
# STATISTICS ENDPOINTS
# ============================================================================

@router.get(
    "/summary",
    summary="Get User Statistics"
)
async def get_user_stats(
    current_user = Depends(get_current_active_user),
    db: Database = Depends(get_database)
):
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
        stats = crud_stats.get_user_stats(db, str(current_user.id))
        
        # Additional stats can be calculated here if needed
        completion_rate = round((stats['completed_tasks'] / stats['total_tasks'] * 100) if stats['total_tasks'] > 0 else 0, 2)

        return {
            "total_tasks": stats['total_tasks'],
            "completed_tasks": stats['completed_tasks'],
            "pending_tasks": stats['pending_tasks'],
            "total_labels": stats['total_labels'],
            "completion_rate": completion_rate,
            # Placeholder for other stats if you want to expand
        }
        
    except Exception as e:
        logger.error(f"Error fetching stats: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching stats: {str(e)}"
        )

