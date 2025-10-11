"""
Health Check Router
==================
Root endpoint and health check routes for API monitoring.
"""

from fastapi import APIRouter
from datetime import datetime, timezone
from app.database import health_check

router = APIRouter()


@router.get(
    "/",
    tags=["Root"],
    summary="API Root"
)
def read_root():
    """
    Root endpoint - API information and status
    
    Returns basic API information and available endpoints.
    No authentication required.
    """
    return {
        "message": "Welcome to the To-Do List API",
        "version": "2.0.0",
        "status": "online",
        "features": [
            "User Authentication (JWT)",
            "Todo CRUD Operations",
            "14-Day Calendar View",
            "Task Prioritization",
            "Secure Password Storage"
        ],
        "documentation": {
            "swagger": "/docs",
            "redoc": "/redoc"
        },
        "endpoints": {
            "auth": "/api/auth",
            "todos": "/api/todos",
            "calendar": "/api/calendar",
            "health": "/health"
        }
    }


@router.get(
    "/health",
    tags=["Health"],
    summary="Health Check"
)
def health_check_endpoint():
    """
    Health check endpoint for monitoring
    
    Returns:
    - API status
    - Database connection status
    - Timestamp
    
    Used by monitoring systems and load balancers.
    NIST CSF: DE.CM-1 - Network monitoring
    """
    db_health = health_check()
    
    return {
        "status": "healthy" if db_health["status"] == "healthy" else "degraded",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "database": db_health,
        "api": {
            "version": "2.0.0",
            "uptime": "operational"
        }
    }

