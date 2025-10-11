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

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from contextlib import asynccontextmanager
import os
import logging
import time

# Import database functions
from app.database import (
    test_connection,
    close_connection
)

# Import routers
from app.routers import health, auth, todos, labels, calendar, stats

# Import config
from app.config import get_settings

# Import rate limiter
from app.rate_limiter import rate_limiter

# Configure structured logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - [%(filename)s:%(lineno)d] - %(message)s'
)
logger = logging.getLogger(__name__)

# Get settings
settings = get_settings()


# ============================================================================
# LIFESPAN EVENTS (Modern FastAPI approach)
# ============================================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Modern lifespan context manager for startup and shutdown events
    
    Tasks on startup:
    - Validate configuration
    - Test MongoDB connection
    - Initialize database indexes
    - Display startup information
    
    Tasks on shutdown:
    - Close database connections
    - Cleanup resources
    
    NIST CSF: PR.IP-1 - Baseline configuration
    NIST CSF: PR.IP-3 - Configuration change control
    """
    # STARTUP
    print("=" * 60)
    print("🚀 Starting To-Do List API v2.0.0")
    print("=" * 60)
    
    # Validate critical configuration
    if settings.SECRET_KEY == "your-secret-key-change-this-in-production-use-openssl-rand-hex-32":
        print("⚠️  SECURITY WARNING: Using default SECRET_KEY!")
        print("   Generate a secure key: openssl rand -hex 32")
        if settings.ENVIRONMENT == "production":
            raise RuntimeError("Cannot start in production with default SECRET_KEY")
    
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
    print(f"🔒 Environment: {settings.ENVIRONMENT}")
    print("=" * 60)
    
    yield  # Application runs here
    
    # SHUTDOWN
    print("\n" + "=" * 60)
    print("👋 Shutting down To-Do List API...")
    
    # Close database connection
    close_connection()
    
    print("✅ Cleanup completed")
    print("=" * 60)


# ============================================================================
# APPLICATION INITIALIZATION
# ============================================================================

app = FastAPI(
    title="To-Do List API",
    description="A secure RESTful API for managing todo items with MongoDB and JWT authentication",
    version="2.0.0",
    docs_url="/docs",  # Swagger UI
    redoc_url="/redoc",  # ReDoc
    lifespan=lifespan,  # Modern lifespan event handling
    # NIST CSF: ID.AM-1 - Asset management
)

# ============================================================================
# CORS CONFIGURATION
# ============================================================================

# Configure CORS for frontend communication
# CORS (Cross-Origin Resource Sharing) allows the frontend to communicate with the backend
# NIST CSF: PR.AC-3 - Remote access management

# Add GZip compression for responses > 1000 bytes
app.add_middleware(GZipMiddleware, minimum_size=1000)

# Add Trusted Host middleware (prevent host header attacks)
if settings.ENVIRONMENT == "production":
    app.add_middleware(
        TrustedHostMiddleware, 
        allowed_hosts=settings.ALLOWED_HOSTS
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,  # Frontend URLs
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
async def security_and_monitoring_middleware(request: Request, call_next):
    """
    Comprehensive security headers, rate limiting, and request monitoring
    
    Security Features:
    - Security headers (OWASP recommendations)
    - Request size validation
    - Rate limiting integration
    - Request/response timing
    - Error sanitization
    
    NIST CSF: PR.DS-2 - Data-in-transit protection
    Google SRE: Observability and security-in-depth
    """
    start_time = time.time()
    request_id = f"{time.time()}-{id(request)}"
    
    # Get client IP for rate limiting
    client_ip = request.client.host if request.client else "unknown"
    
    # Check request size (prevent DoS via large payloads)
    content_length = request.headers.get("content-length")
    if content_length and int(content_length) > 10_000_000:  # 10MB limit
        logger.warning(f"Request too large from {client_ip}: {content_length} bytes")
        return JSONResponse(
            status_code=413,
            content={"error": "Request entity too large", "max_size": "10MB"}
        )
    
    # Rate limiting check (skip for health endpoints and if disabled)
    if settings.RATE_LIMIT_ENABLED and not request.url.path.startswith("/health") and not request.url.path == "/":
        endpoint_type = "api_general"
        if "login" in request.url.path:
            endpoint_type = "login"
        elif "register" in request.url.path:
            endpoint_type = "register"
        elif "search" in request.url.path:
            endpoint_type = "search"
        
        allowed, message = rate_limiter.check_rate_limit(client_ip, endpoint_type)
        if not allowed:
            logger.warning(f"Rate limit exceeded for {client_ip} on {request.url.path}")
            return JSONResponse(
                status_code=429,
                content={"error": "Too many requests", "message": message},
                headers={"Retry-After": "60"}
            )
    
    # Process request
    try:
        response = await call_next(request)
    except Exception as e:
        logger.error(f"Request {request_id} failed: {str(e)}", exc_info=True)
        return JSONResponse(
            status_code=500,
            content={"error": "Internal server error", "request_id": request_id}
        )
    
    # Add security headers
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    
    # HSTS in production
    if settings.ENVIRONMENT == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"
    
    # Enhanced CSP
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
        "style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data: https:; "
        "font-src 'self' data:; "
        "connect-src 'self'; "
        "frame-ancestors 'none';"
    )
    
    # Remove server header
    if "server" in response.headers:
        del response.headers["server"]
    
    # Add request ID for tracing
    response.headers["X-Request-ID"] = request_id
    
    # Log request timing
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = str(round(process_time, 4))
    
    logger.info(
        f"Request: {request.method} {request.url.path} | "
        f"Status: {response.status_code} | "
        f"Time: {process_time:.4f}s | "
        f"IP: {client_ip}"
    )
    
    return response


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
# GLOBAL EXCEPTION HANDLERS
# ============================================================================

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """
    Handle Pydantic validation errors with detailed feedback
    
    OWASP: Proper error handling prevents information disclosure
    """
    logger.warning(f"Validation error on {request.url.path}: {exc.errors()}")
    return JSONResponse(
        status_code=422,
        content={
            "error": "Validation Error",
            "message": "Invalid request data",
            "details": exc.errors() if settings.ENVIRONMENT == "development" else "Please check your input"
        }
    )


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    """
    Handle HTTP exceptions with consistent format
    
    NIST CSF: RS.CO-3 - Information shared according to response plans
    """
    logger.warning(f"HTTP {exc.status_code} on {request.url.path}: {exc.detail}")
    
    # Don't expose internal details in production
    detail = exc.detail if settings.ENVIRONMENT == "development" else "An error occurred"
    
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": exc.detail if exc.status_code < 500 else "Internal Server Error",
            "message": detail,
            "status_code": exc.status_code
        }
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """
    Catch-all handler for unexpected exceptions
    
    Security: Never expose stack traces or internal details in production
    """
    logger.error(
        f"Unhandled exception on {request.method} {request.url.path}: {str(exc)}",
        exc_info=True
    )
    
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal Server Error",
            "message": "An unexpected error occurred. Please try again later.",
            "detail": str(exc) if settings.ENVIRONMENT == "development" else None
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
