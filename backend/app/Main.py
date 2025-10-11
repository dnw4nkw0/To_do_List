"""
To-Do List API - Main Application
==================================
FastAPI application for a secure, feature-rich To-Do List with calendar view.

Features:
- User authentication with JWT
- CRUD operations for todos
- 14-day calendar view
- Task prioritization and status tracking
- Secure password handling
- CORS support for frontend integration

NIST CSF Compliance:
- ID.AM-1: Physical devices and systems inventoried
- PR.AC-1: Identity and credentials management
- PR.AC-4: Access permissions managed
- PR.AC-7: Users authenticated and authorized
- PR.DS-1: Data-at-rest protection
- PR.DS-2: Data-in-transit protection
- DE.CM-1: Network monitored
- RS.CO-3: Information shared according to response plans
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import os
import logging

# Import database functions
from app.database import (
    test_connection,
    close_connection
)

# Import routers
from app.routers import health, auth, todos, labels, calendar, stats

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)


# ============================================================================
# APPLICATION INITIALIZATION
# ============================================================================

app = FastAPI(
    title="To-Do List API",
    description="A secure RESTful API for managing todo items with MongoDB and JWT authentication",
    version="2.0.0",
    docs_url="/docs",  # Swagger UI
    redoc_url="/redoc",  # ReDoc
    # NIST CSF: ID.AM-1 - Asset management
)

# ============================================================================
# CORS CONFIGURATION
# ============================================================================

# Configure CORS for frontend communication
# CORS (Cross-Origin Resource Sharing) allows the frontend to communicate with the backend
# NIST CSF: PR.AC-3 - Remote access management

# Get allowed origins from environment variable or use default
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,  # Frontend URLs
    allow_credentials=True,  # Allow cookies and authentication headers
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],  # Allowed HTTP methods
    allow_headers=[
        "Authorization",
        "Content-Type",
        "Accept",
        "Origin",
        "User-Agent",
        "DNT",
        "Cache-Control",
        "X-Requested-With"
    ],  # Restricted headers for security
    expose_headers=["Content-Type", "Authorization"],  # Limited exposed headers
    max_age=3600,  # Cache preflight requests for 1 hour
)


# ============================================================================
# SECURITY HEADERS MIDDLEWARE
# ============================================================================

@app.middleware("http")
async def add_security_headers(request, call_next):
    """
    Add security headers to all responses
    
    Headers added:
    - X-Content-Type-Options: Prevent MIME sniffing
    - X-Frame-Options: Prevent clickjacking
    - X-XSS-Protection: Enable XSS filtering
    - Strict-Transport-Security: Enforce HTTPS
    - Content-Security-Policy: Prevent XSS and injection attacks
    
    NIST CSF: PR.DS-2 - Data-in-transit protection
    """
    response = await call_next(request)
    
    # Prevent MIME type sniffing
    response.headers["X-Content-Type-Options"] = "nosniff"
    
    # Prevent clickjacking attacks
    response.headers["X-Frame-Options"] = "DENY"
    
    # Enable XSS protection
    response.headers["X-XSS-Protection"] = "1; mode=block"
    
    # Enforce HTTPS (only in production)
    if os.getenv("ENVIRONMENT") == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    
    # Content Security Policy
    response.headers["Content-Security-Policy"] = "default-src 'self'"
    
    # Remove server header to avoid exposing server details
    if "server" in response.headers:
        del response.headers["server"]
    
    return response


# ============================================================================
# STARTUP AND SHUTDOWN EVENTS
# ============================================================================

@app.on_event("startup")
async def startup_event():
    """
    Initialize application on startup
    
    Tasks:
    - Test MongoDB connection
    - Initialize database indexes
    - Display startup information
    
    NIST CSF: PR.IP-1 - Baseline configuration
    """
    print("=" * 60)
    print("🚀 Starting To-Do List API v2.0.0")
    print("=" * 60)
    
    # Test and initialize database connection
    connection_success = test_connection()
    
    if connection_success:
        print("✅ All systems ready!")
    else:
        print("⚠️  Warning: Database connection failed")
        print("   The API will start but database operations will fail")
    
    print("=" * 60)
    print(f"📚 API Documentation: http://127.0.0.1:8000/docs")
    print(f"📖 Alternative Docs: http://127.0.0.1:8000/redoc")
    print("=" * 60)


@app.on_event("shutdown")
async def shutdown_event():
    """
    Cleanup on application shutdown
    
    NIST CSF: PR.IP-3 - Configuration change control
    """
    print("\n" + "=" * 60)
    print("👋 Shutting down To-Do List API...")
    
    # Close database connection
    close_connection()
    
    print("✅ Cleanup completed")
    print("=" * 60)


# ============================================================================
# INCLUDE ROUTERS
# ============================================================================

# Include all routers in the application
# Routes are organized by functionality for better maintainability

# Health and root endpoints
app.include_router(health.router)

# Authentication endpoints (register, login, password management)
app.include_router(auth.router)

# Todo/Task endpoints (CRUD operations)
app.include_router(todos.router)

# Label endpoints (custom priority labels)
app.include_router(labels.router)

# Calendar endpoints (14-day view, day tasks)
app.include_router(calendar.router)

# Statistics endpoints (user stats, analytics)
app.include_router(stats.router)


# ============================================================================
# ERROR HANDLERS
# ============================================================================

@app.exception_handler(404)
async def not_found_handler(request, exc):
    """Handle 404 errors"""
    return JSONResponse(
        status_code=404,
        content={
            "error": "Not Found",
            "message": "The requested resource was not found",
            "path": str(request.url)
        }
    )


@app.exception_handler(500)
async def internal_error_handler(request, exc):
    """Handle 500 errors"""
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal Server Error",
            "message": "An unexpected error occurred",
            "detail": "Please try again later or contact support"
        }
    )


# ============================================================================
# MAIN ENTRY POINT
# ============================================================================

if __name__ == "__main__":
    import uvicorn
    
    # Run the application
    uvicorn.run(
        "app.Main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,  # Auto-reload on code changes (development only)
        log_level="info"
    )
