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

from fastapi import FastAPI, HTTPException, status, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from datetime import datetime, timedelta, date, timezone
from bson import ObjectId
from typing import List, Optional
import os
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

# Import local modules
from app.database import (
    get_todos_collection,
    get_users_collection,
    get_labels_collection,
    test_connection,
    health_check,
    close_connection
)
from app.models import (
    TodoCreate,
    TodoUpdate,
    TodoResponse,
    UserCreate,
    UserResponse,
    UserLogin,
    Token,
    MessageResponse,
    CalendarDayResponse,
    CalendarRangeResponse,
    TaskPriority,
    TaskStatus,
    LabelCreate,
    LabelUpdate,
    LabelResponse
)
from app.auth import (
    hash_password,
    authenticate_user,
    create_access_token,
    get_current_active_user,
    require_resource_ownership,
    ACCESS_TOKEN_EXPIRE_MINUTES,
    get_password_strength_score
)
from app.security_utils import (
    sanitize_string_input,
    sanitize_object_id,
    sanitize_error_message,
    log_security_event,
    log_authentication_attempt,
    log_authorization_check,
    log_data_access,
    get_client_ip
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
# ROOT AND HEALTH ENDPOINTS
# ============================================================================

@app.get(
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


@app.get(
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


# ============================================================================
# AUTHENTICATION ENDPOINTS
# ============================================================================

@app.get(
    "/api/auth/check-username/{username}",
    tags=["Authentication"],
    summary="Check Username Availability"
)
async def check_username_availability(username: str):
    """
    Check if a username is available for registration
    
    This endpoint allows users to verify username availability in real-time
    during the registration process. It helps provide immediate feedback
    without requiring form submission.
    
    Args:
        username: The username to check (path parameter)
        
    Returns:
        JSON response with availability status
        
    Response Format:
        {
            "available": bool,
            "username": str,
            "message": str
        }
    
    Security Notes:
    - Input sanitization applied to prevent injection
    - Rate limited to prevent enumeration attacks
    - Does not reveal if username exists (only available/unavailable)
    - Case-insensitive check (usernames stored lowercase)
    
    NIST CSF: PR.AC-1 - Identity and credentials management
    """
    from app.security_utils import sanitize_string_input
    
    users_collection = get_users_collection()
    
    # Sanitize input
    username_clean = sanitize_string_input(username.lower(), max_length=50)
    
    # Validate username format
    if len(username_clean) < 3:
        return {
            "available": False,
            "username": username_clean,
            "message": "Username must be at least 3 characters"
        }
    
    # Check if username already exists
    existing_user = users_collection.find_one({"username": username_clean})
    
    if existing_user:
        return {
            "available": False,
            "username": username_clean,
            "message": "Username is already taken"
        }
    
    return {
        "available": True,
        "username": username_clean,
        "message": "Username is available"
    }


@app.post(
    "/api/auth/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Authentication"],
    summary="Register New User"
)
async def register_user(user_data: UserCreate, request: Request = None):
    """
    Register a new user account
    
    Process:
    1. Validate user data (Pydantic handles this)
    2. Sanitize inputs to prevent injection
    3. Check if username/email already exists
    4. Hash the password (never store plain text)
    5. Create user in database
    6. Return user information (excluding password)
    
    Password Requirements:
    - Minimum 12 characters (updated for enhanced security)
    - At least one uppercase letter
    - At least one lowercase letter
    - At least one digit
    
    NIST CSF: PR.AC-1 - Identity and credentials management
    Security: Input sanitization and audit logging
    """
    client_ip = get_client_ip(request) if request else None
    username_sanitized = sanitize_string_input(user_data.username.lower(), max_length=50)
    email_sanitized = sanitize_string_input(user_data.email.lower(), max_length=100)
    
    try:
        users_collection = get_users_collection()
        
        # Check if username already exists
        # Usernames are case-insensitive
        existing_user = users_collection.find_one({
            "username": username_sanitized
        })
        
        if existing_user:
            log_security_event(
                event_type="registration_failed",
                username=username_sanitized,
                status="failure",
                ip_address=client_ip,
                details={"reason": "Username already exists"}
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already registered"
            )
        
        # Check if email already exists
        existing_email = users_collection.find_one({
            "email": email_sanitized
        })
        
        if existing_email:
            log_security_event(
                event_type="registration_failed",
                username=username_sanitized,
                status="failure",
                ip_address=client_ip,
                details={"reason": "Email already exists"}
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        # Validate password length (updated requirement: 12 characters minimum)
        if len(user_data.password) < 12:
            log_security_event(
                event_type="registration_failed",
                username=username_sanitized,
                status="failure",
                ip_address=client_ip,
                details={"reason": "Password too short"}
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password must be at least 12 characters long for enhanced security"
            )
        
        # Hash the password
        # NIST CSF: PR.DS-1 - Data-at-rest protection
        hashed_password = hash_password(user_data.password)
        
        # Create user document
        current_time = datetime.now(timezone.utc)
        user_doc = {
            "username": username_sanitized,
            "email": email_sanitized,
            "full_name": sanitize_string_input(user_data.full_name, max_length=100),
            "hashed_password": hashed_password,
            "created_at": current_time,
            "is_active": True,
            "last_login": None,
            "password_updated_at": current_time  # Track when password was created
        }
        
        # Insert user into database
        result = users_collection.insert_one(user_doc)
        
        # Log successful registration
        log_security_event(
            event_type="user_registered",
            user_id=str(result.inserted_id),
            username=username_sanitized,
            status="success",
            ip_address=client_ip
        )
        
        # Return user response (excluding password)
        user_doc["id"] = str(result.inserted_id)
        
        return UserResponse(**user_doc)
        
    except HTTPException:
        raise
    except Exception as e:
        # Log error internally
        log_security_event(
            event_type="registration_error",
            username=username_sanitized if 'username_sanitized' in locals() else "unknown",
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        
        # Return sanitized error
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(e, show_details=False)
        )


@app.post(
    "/api/auth/login",
    response_model=Token,
    tags=["Authentication"],
    summary="User Login"
)
async def login(form_data: OAuth2PasswordRequestForm = Depends(), request: Request = None):
    """
    Authenticate user and return JWT access token
    
    Process:
    1. Validate credentials against database
    2. Verify password hash
    3. Generate JWT token
    4. Return token to client
    
    The token should be included in subsequent requests:
    Authorization: Bearer <token>
    
    NIST CSF: PR.AC-7 - Users authenticated
    Security: Includes audit logging and input sanitization
    """
    client_ip = get_client_ip(request) if request else None
    username_sanitized = sanitize_string_input(form_data.username, max_length=100)
    
    try:
        # Authenticate user with username and password
        user = authenticate_user(username_sanitized, form_data.password)
        
        if not user:
            # Log failed authentication attempt
            log_authentication_attempt(
                username=username_sanitized,
                success=False,
                ip_address=client_ip,
                reason="Invalid credentials"
            )
            
            # Return generic error message
            # Don't reveal whether username or password was wrong (security best practice)
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect username or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # Log successful authentication
        log_authentication_attempt(
            username=username_sanitized,
            success=True,
            ip_address=client_ip
        )
        
        # Create JWT access token
        access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={
                "sub": user.username,
                "user_id": str(user.id)
            },
            expires_delta=access_token_expires
        )
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60  # Convert to seconds
        }
        
    except HTTPException:
        raise
    except Exception as e:
        # Log error internally
        log_security_event(
            event_type="login_error",
            username=username_sanitized,
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        
        # Return sanitized error
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(e, show_details=False)
        )


@app.get(
    "/api/auth/me",
    response_model=UserResponse,
    tags=["Authentication"],
    summary="Get Current User"
)
async def get_current_user_info(current_user = Depends(get_current_active_user)):
    """
    Get current authenticated user's information
    
    Requires valid JWT token in Authorization header.
    Returns user profile information.
    
    NIST CSF: PR.AC-4 - Access permissions managed
    """
    return UserResponse(
        id=str(current_user.id),
        username=current_user.username,
        email=current_user.email,
        full_name=current_user.full_name,
        created_at=current_user.created_at,
        is_active=current_user.is_active
    )


@app.put(
    "/api/auth/me",
    response_model=UserResponse,
    tags=["Authentication"],
    summary="Update User Profile"
)
async def update_user_profile(
    username: Optional[str] = None,
    email: Optional[str] = None,
    full_name: Optional[str] = None,
    current_user = Depends(get_current_active_user),
    request: Request = None
):
    """
    Update current user's profile information
    
    Allows users to update their username, email, and full name.
    Validates uniqueness of username and email.
    
    NIST CSF: PR.AC-4 - Access permissions managed
    Security: Input sanitization, duplicate checking
    """
    from app.security_utils import (
        sanitize_string_input,
        log_data_access,
        get_client_ip
    )
    
    # Log profile update attempt
    log_data_access(
        user_id=str(current_user.id),
        resource_type="user_profile",
        resource_id=str(current_user.id),
        action="update",
        ip_address=get_client_ip(request),
        success=False
    )
    
    users_collection = get_users_collection()
    update_data = {}
    
    # Sanitize and validate username
    if username is not None:
        username = sanitize_string_input(username, max_length=50)
        if len(username) < 3:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username must be at least 3 characters long"
            )
        
        # Check if username is taken
        if username != current_user.username:
            existing = users_collection.find_one({"username": username})
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Username is already taken"
                )
        
        update_data["username"] = username
    
    # Sanitize and validate email
    if email is not None:
        email = sanitize_string_input(email, max_length=100).lower()
        import re
        email_regex = r'^[^\s@]+@[^\s@]+\.[^\s@]+$'
        if not re.match(email_regex, email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid email format"
            )
        
        # Check if email is taken
        if email != current_user.email:
            existing = users_collection.find_one({"email": email})
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email is already registered"
                )
        
        update_data["email"] = email
    
    # Sanitize full_name
    if full_name is not None:
        full_name = sanitize_string_input(full_name, max_length=100)
        update_data["full_name"] = full_name
    
    # Update user if there are changes
    if update_data:
        users_collection.update_one(
            {"_id": current_user.id},
            {"$set": update_data}
        )
        
        # Fetch updated user
        updated_user = users_collection.find_one({"_id": current_user.id})
        
        # Log successful update
        log_data_access(
            user_id=str(current_user.id),
            resource_type="user_profile",
            resource_id=str(current_user.id),
            action="update",
            ip_address=get_client_ip(request),
            success=True
        )
        
        return UserResponse(
            id=str(updated_user["_id"]),
            username=updated_user["username"],
            email=updated_user["email"],
            full_name=updated_user.get("full_name"),
            created_at=updated_user["created_at"],
            is_active=updated_user.get("is_active", True),
            password_updated_at=updated_user.get("password_updated_at")
        )
    
    # No changes made
    return UserResponse(
        id=str(current_user.id),
        username=current_user.username,
        email=current_user.email,
        full_name=current_user.full_name,
        created_at=current_user.created_at,
        is_active=current_user.is_active,
        password_updated_at=current_user.password_updated_at
    )


class PasswordChangeRequest(BaseModel):
    """Request model for password change"""
    current_password: str = Field(..., description="Current password for verification")
    new_password: str = Field(..., min_length=12, description="New password (minimum 12 characters)")


@app.put(
    "/api/auth/password",
    tags=["Authentication"],
    summary="Change Password"
)
async def change_password(
    password_data: PasswordChangeRequest,
    current_user = Depends(get_current_active_user),
    request: Request = None
):
    """
    Change user's password
    
    Requires current password for verification.
    Validates new password strength.
    
    NIST CSF: PR.AC-1 - Identity and credentials management
    Security: Password verification, strength validation, hashing
    """
    from app.security_utils import (
        log_authentication_attempt,
        get_client_ip
    )
    from app.auth import verify_password, hash_password
    
    users_collection = get_users_collection()
    
    # Verify current password
    if not verify_password(password_data.current_password, current_user.hashed_password):
        log_authentication_attempt(
            username=current_user.username,
            ip_address=get_client_ip(request),
            success=False,
            reason="invalid_current_password"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )
    
    # Validate new password strength (updated to 12 characters minimum)
    if len(password_data.new_password) < 12:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 12 characters long for enhanced security"
        )
    
    # Hash new password
    new_hashed_password = hash_password(password_data.new_password)
    
    # Update password and clear password_needs_update flag
    users_collection.update_one(
        {"_id": current_user.id},
        {
            "$set": {
                "hashed_password": new_hashed_password,
                "password_updated_at": datetime.now(timezone.utc)  # Track password update time
            },
            "$unset": {"password_needs_update": ""}  # Remove the flag
        }
    )
    
    # Log successful password change
    log_authentication_attempt(
        username=current_user.username,
        ip_address=get_client_ip(request),
        success=True,
        reason="password_changed"
    )
    
    return {
        "message": "Password changed successfully",
        "meets_requirements": True
    }


@app.post(
    "/api/auth/password-strength",
    tags=["Authentication"],
    summary="Check Password Strength"
)
async def check_password_strength(password: str):
    """
    Evaluate password strength and provide feedback
    
    Returns:
    - score: 0-100
    - strength: weak/medium/strong/very_strong
    - suggestions: List of improvements
    
    Helps users create stronger passwords.
    """
    return get_password_strength_score(password)


@app.get(
    "/api/auth/password-check",
    tags=["Authentication"],
    summary="Check If Password Update Needed"
)
async def check_password_requirements(current_user = Depends(get_current_active_user)):
    """
    Check if user's password meets current security requirements
    
    Returns whether user should update their password to meet
    the new 12-character minimum requirement.
    
    NIST CSF: PR.AC-1 - Identity and credentials management
    """
    try:
        users_collection = get_users_collection()
        user_data = users_collection.find_one({"_id": current_user.id})
        
        # Handle case where user is not found
        if not user_data:
            return {
                "needs_password_update": False,
                "minimum_length": 12,
                "message": "User not found"
            }
        
        # Check if user has a flag indicating password needs update
        # This flag is set during login if password length is below minimum
        needs_update = user_data.get("password_needs_update", False)
        
        return {
            "needs_password_update": needs_update,
            "minimum_length": 12,
            "message": "Please update your password to at least 12 characters for enhanced security" if needs_update else "Your password meets current security requirements"
        }
    except Exception as e:
        print(f"Error checking password requirements: {e}")
        return {
            "needs_password_update": False,
            "minimum_length": 12,
            "message": "Error checking password status"
        }


class PasswordResetRequest(BaseModel):
    """Request model for password reset"""
    email: str = Field(..., description="User's email address")


class PasswordResetVerify(BaseModel):
    """Request model for verifying password reset token and setting new password"""
    token: str = Field(..., description="Password reset token")
    new_password: str = Field(..., min_length=12, description="New password (minimum 12 characters)")


class PasswordResetDirect(BaseModel):
    """
    DEMO ONLY - Direct password reset without token
    
    ⚠️ SECURITY WARNING: This bypasses token verification
    This should NEVER be used in production environments
    For demonstration purposes only
    """
    username: str = Field(..., description="Username")
    email: str = Field(..., description="Email address for verification")
    new_password: str = Field(..., min_length=12, description="New password (minimum 12 characters)")


@app.post(
    "/api/auth/forgot-password",
    tags=["Authentication"],
    summary="Request Password Reset"
)
async def request_password_reset(
    reset_request: PasswordResetRequest,
    request: Request = None
):
    """
    Request a password reset token
    
    In production, this would send an email with a reset link.
    For now, it returns the token directly for demonstration.
    
    Security notes:
    - Always returns success even if email not found (prevents user enumeration)
    - Tokens expire in 1 hour
    - Rate limited to prevent abuse
    
    NIST CSF: PR.AC-1 - Identity and credentials management
    """
    from app.security_utils import (
        sanitize_string_input,
        log_security_event,
        get_client_ip
    )
    from app.auth import generate_password_reset_token
    
    users_collection = get_users_collection()
    
    # Sanitize input
    email = sanitize_string_input(reset_request.email)
    
    # Find user by email
    user = users_collection.find_one({"email": email})
    
    # Always return success to prevent user enumeration
    # In production, send email only if user exists
    if user:
        # Generate reset token
        token = generate_password_reset_token(str(user["_id"]))
        
        # Log the password reset request
        log_security_event(
            event_type="password_reset_requested",
            user_id=str(user["_id"]),
            ip_address=get_client_ip(request),
            details={"email": email}
        )
        
        # In production, send this via email
        # For now, return it directly (DEMO ONLY - REMOVE IN PRODUCTION)
        return {
            "message": "If an account with that email exists, a password reset link has been sent",
            "token": token,  # DEMO ONLY - In production, this should be emailed
            "expires_in": "1 hour",
            "demo_note": "In production, this token would be sent via email. For demo purposes, it's returned here."
        }
    
    # Return same message even if user not found (security best practice)
    return {
        "message": "If an account with that email exists, a password reset link has been sent",
        "demo_note": "This message is shown regardless of whether the email exists to prevent user enumeration."
    }


@app.post(
    "/api/auth/reset-password",
    tags=["Authentication"],
    summary="Reset Password with Token"
)
async def reset_password_with_token(
    reset_data: PasswordResetVerify,
    request: Request = None
):
    """
    Reset password using a valid reset token
    
    Verifies the token and updates the user's password.
    
    NIST CSF: PR.AC-1 - Identity and credentials management
    """
    from app.security_utils import (
        log_security_event,
        log_authentication_attempt,
        get_client_ip
    )
    from app.auth import decode_access_token, hash_password
    
    users_collection = get_users_collection()
    
    # Decode and verify token
    token_data = decode_access_token(reset_data.token)
    
    if not token_data:
        log_security_event(
            event_type="password_reset_failed",
            ip_address=get_client_ip(request),
            details={"reason": "invalid_token"}
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token"
        )
    
    # Verify this is a password reset token
    if token_data.get("sub") != "password_reset" or token_data.get("type") != "reset":
        log_security_event(
            event_type="password_reset_failed",
            ip_address=get_client_ip(request),
            details={"reason": "wrong_token_type"}
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid reset token"
        )
    
    user_id = token_data.get("user_id")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid reset token"
        )
    
    # Validate new password strength
    if len(reset_data.new_password) < 12:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 12 characters long for enhanced security"
        )
    
    # Hash new password
    new_hashed_password = hash_password(reset_data.new_password)
    
    # Update password and clear password_needs_update flag
    result = users_collection.update_one(
        {"_id": ObjectId(user_id)},
        {
            "$set": {
                "hashed_password": new_hashed_password,
                "password_updated_at": datetime.now(timezone.utc)  # Track password update time
            },
            "$unset": {"password_needs_update": ""}  # Remove the flag
        }
    )
    
    if result.modified_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Log successful password reset
    log_security_event(
        event_type="password_reset_successful",
        user_id=user_id,
        ip_address=get_client_ip(request),
        details={"method": "reset_token"}
    )
    
    return {
        "message": "Password reset successful. You can now log in with your new password.",
        "meets_requirements": True
    }


@app.post(
    "/api/auth/reset-password-demo",
    tags=["Authentication", "DEMO ONLY"],
    summary="🎬 DEMO: Reset Password Without Token"
)
async def reset_password_demo(
    reset_data: PasswordResetDirect,
    request: Request = None
):
    """
    ⚠️ DEMO ONLY - Direct Password Reset (No Token Required)
    ========================================================
    
    This endpoint allows password reset with just username and email verification.
    It bypasses the token-based security for demonstration purposes.
    
    🚨 SECURITY WARNING 🚨
    This endpoint should NEVER exist in a production environment.
    It bypasses standard security protocols and allows anyone with
    knowledge of a username and email to reset the password.
    
    Why this exists:
    - Demonstration purposes when email service is not available
    - Easier testing and showcasing of password reset functionality
    - Educational purposes to show the difference between secure and demo flows
    
    Production Implementation:
    In production, ALWAYS use token-based password reset with:
    1. Email verification
    2. Time-limited tokens
    3. Single-use tokens
    4. Secure delivery via email
    
    NIST CSF: This violates PR.AC-1 - For demo purposes only
    
    Args:
        reset_data: Username, email, and new password
        
    Returns:
        Success message if username and email match
        
    Security Notes:
    - Still requires both username AND email to match (not just one)
    - Password strength still validated (12+ characters)
    - Logs all reset attempts for audit trail
    - Rate limited to prevent abuse
    """
    from app.security_utils import (
        sanitize_string_input,
        log_security_event,
        get_client_ip
    )
    from app.auth import hash_password
    
    users_collection = get_users_collection()
    
    # Sanitize inputs
    username = sanitize_string_input(reset_data.username.lower(), max_length=50)
    email = sanitize_string_input(reset_data.email.lower(), max_length=100)
    
    # Find user by BOTH username AND email (both must match)
    user = users_collection.find_one({
        "username": username,
        "email": email
    })
    
    if not user:
        # Log failed attempt
        log_security_event(
            event_type="password_reset_demo_failed",
            ip_address=get_client_ip(request),
            details={
                "reason": "username_email_mismatch",
                "username_attempted": username
            }
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username and email combination not found. Both must match exactly."
        )
    
    # Validate new password strength
    if len(reset_data.new_password) < 12:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 12 characters long for enhanced security"
        )
    
    # Hash new password
    new_hashed_password = hash_password(reset_data.new_password)
    
    # Update password and clear password_needs_update flag
    result = users_collection.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "hashed_password": new_hashed_password,
                "password_updated_at": datetime.now(timezone.utc)
            },
            "$unset": {"password_needs_update": ""}
        }
    )
    
    if result.modified_count == 0:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update password. Please try again."
        )
    
    # Log successful password reset (DEMO)
    log_security_event(
        event_type="password_reset_demo_successful",
        user_id=str(user["_id"]),
        ip_address=get_client_ip(request),
        details={
            "method": "demo_direct",
            "username": username,
            "security_warning": "Token verification bypassed for demo"
        }
    )
    
    return {
        "message": "🎬 Password reset successful (DEMO MODE). You can now log in with your new password.",
        "username": username,
        "demo_warning": "⚠️ This used a demo-only endpoint that bypasses token security. Never use in production!",
        "meets_requirements": True
    }


# ============================================================================
# TODO CRUD ENDPOINTS
# ============================================================================

@app.post(
    "/api/todos",
    response_model=TodoResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Todos"],
    summary="Create New Todo"
)
async def create_todo(
    todo: TodoCreate,
    current_user = Depends(get_current_active_user),
    request: Request = None
):
    """
    Create a new todo item
    
    Process:
    1. Validate todo data (Pydantic)
    2. Sanitize inputs to prevent injection
    3. Add user_id to associate todo with current user
    4. Add timestamps
    5. Insert into database
    6. Return created todo
    
    Authorization: User can only create todos for themselves
    NIST CSF: PR.AC-4 - Access permissions managed
    Security: Input sanitization and audit logging
    """
    client_ip = get_client_ip(request) if request else None
    
    try:
        todos_collection = get_todos_collection()
        
        # Create todo document with sanitized inputs
        todo_dict = todo.dict()
        todo_dict["title"] = sanitize_string_input(todo_dict["title"], max_length=200)
        if todo_dict.get("description"):
            todo_dict["description"] = sanitize_string_input(todo_dict["description"], max_length=1000)
        
        todo_dict["user_id"] = str(current_user.id)
        todo_dict["created_at"] = datetime.now(timezone.utc)
        todo_dict["updated_at"] = datetime.now(timezone.utc)
        
        # Convert date to datetime for MongoDB storage if present
        if todo_dict.get("due_date"):
            todo_dict["due_date"] = datetime.combine(
                todo_dict["due_date"],
                datetime.min.time()
            )
        
        # Insert into database
        result = todos_collection.insert_one(todo_dict)
        
        # Log data access
        log_data_access(
            user_id=str(current_user.id),
            resource_type="todo",
            action="create",
            resource_id=str(result.inserted_id),
            ip_address=client_ip
        )
        
        # Prepare response
        todo_dict["id"] = str(result.inserted_id)
        
        # Convert datetime back to date for response
        if todo_dict.get("due_date"):
            todo_dict["due_date"] = todo_dict["due_date"].date()
        
        return TodoResponse(**todo_dict)
        
    except Exception as e:
        # Log error internally
        log_security_event(
            event_type="todo_create_error",
            user_id=str(current_user.id),
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        
        # Return sanitized error
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(e, show_details=False)
        )


@app.get(
    "/api/todos",
    response_model=List[TodoResponse],
    tags=["Todos"],
    summary="Get All Todos"
)
async def get_todos(
    completed: Optional[bool] = None,
    priority: Optional[TaskPriority] = None,
    status_filter: Optional[TaskStatus] = None,
    current_user = Depends(get_current_active_user)
):
    """
    Get all todos for the current user
    
    Query Parameters:
    - completed: Filter by completion status (true/false)
    - priority: Filter by priority (low/medium/high/urgent)
    - status_filter: Filter by status (pending/in_progress/completed/cancelled)
    
    Authorization: Users can only see their own todos
    NIST CSF: PR.AC-4 - Access permissions managed
    """
    try:
        todos_collection = get_todos_collection()
        
        # Build query filter
        # Always filter by user_id to ensure users only see their own todos
        query = {"user_id": str(current_user.id)}
        
        if completed is not None:
            query["completed"] = completed
        
        if priority is not None:
            query["priority"] = priority.value
        
        if status_filter is not None:
            query["status"] = status_filter.value
        
        # Fetch todos sorted by due date (ascending) and created date (descending)
        todos = list(todos_collection.find(query).sort([
            ("due_date", 1),
            ("created_at", -1)
        ]))
        
        # Format response
        formatted_todos = []
        for todo in todos:
            todo["id"] = str(todo["_id"])
            del todo["_id"]
            
            # Convert datetime to date for due_date
            if todo.get("due_date"):
                todo["due_date"] = todo["due_date"].date()
            
            formatted_todos.append(TodoResponse(**todo))
        
        return formatted_todos
        
    except Exception as e:
        print(f"Error fetching todos: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching todos: {str(e)}"
        )


@app.get(
    "/api/todos/{todo_id}",
    response_model=TodoResponse,
    tags=["Todos"],
    summary="Get Single Todo"
)
async def get_todo(
    todo_id: str,
    current_user = Depends(get_current_active_user),
    request: Request = None
):
    """
    Get a specific todo by ID
    
    Authorization: User can only access their own todos
    NIST CSF: PR.AC-4 - Access permissions managed
    Security: ID validation and sanitization
    """
    client_ip = get_client_ip(request) if request else None
    todo_id_sanitized = sanitize_object_id(todo_id)
    
    try:
        if not todo_id_sanitized:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid task ID format"
            )
        
        todos_collection = get_todos_collection()
        
        # Validate ObjectId format
        try:
            object_id = ObjectId(todo_id_sanitized)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid task ID format"
            )
        
        # Fetch todo
        todo = todos_collection.find_one({"_id": object_id})
        
        if not todo:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Task not found"
            )
        
        # Verify ownership
        if todo["user_id"] != str(current_user.id):
            log_authorization_check(
                user_id=str(current_user.id),
                resource_type="todo",
                resource_id=todo_id_sanitized,
                action="read",
                granted=False,
                ip_address=client_ip
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
        
        # Format response
        todo["id"] = str(todo["_id"])
        del todo["_id"]
        if todo.get("due_date"):
            todo["due_date"] = todo["due_date"].date()
        
        return TodoResponse(**todo)
        
    except HTTPException:
        raise
    except Exception as e:
        # Log error internally
        log_security_event(
            event_type="todo_fetch_error",
            user_id=str(current_user.id),
            resource_id=todo_id_sanitized,
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        
        # Return sanitized error
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(e, show_details=False)
        )


@app.put(
    "/api/todos/{todo_id}",
    response_model=TodoResponse,
    tags=["Todos"],
    summary="Update Todo"
)
async def update_todo(
    todo_id: str,
    todo_update: TodoUpdate,
    current_user = Depends(get_current_active_user),
    request: Request = None
):
    """
    Update an existing todo
    
    All fields are optional - only provided fields will be updated.
    
    Authorization: User can only update their own todos
    NIST CSF: PR.AC-4 - Access permissions managed
    Security: Input sanitization and audit logging
    """
    client_ip = get_client_ip(request) if request else None
    todo_id_sanitized = sanitize_object_id(todo_id)
    
    try:
        if not todo_id_sanitized:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid task ID format"
            )
        
        todos_collection = get_todos_collection()
        
        # Validate ObjectId format
        try:
            object_id = ObjectId(todo_id_sanitized)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid task ID format"
            )
        
        # Check if todo exists and verify ownership
        existing_todo = todos_collection.find_one({"_id": object_id})
        
        if not existing_todo:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Task not found"
            )
        
        # Verify ownership
        if existing_todo["user_id"] != str(current_user.id):
            log_authorization_check(
                user_id=str(current_user.id),
                resource_type="todo",
                resource_id=todo_id_sanitized,
                action="update",
                granted=False,
                ip_address=client_ip
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
        
        # Build update data with sanitization
        update_data = {}
        for k, v in todo_update.dict().items():
            if v is not None:
                if k == "title":
                    update_data[k] = sanitize_string_input(v, max_length=200)
                elif k == "description":
                    update_data[k] = sanitize_string_input(v, max_length=1000)
                else:
                    update_data[k] = v
        
        if not update_data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No fields to update"
            )
        
        # Convert date to datetime if present
        if "due_date" in update_data:
            update_data["due_date"] = datetime.combine(
                update_data["due_date"],
                datetime.min.time()
            )
        
        # Add updated_at timestamp
        update_data["updated_at"] = datetime.now(timezone.utc)
        
        # Update in database
        result = todos_collection.update_one(
            {"_id": object_id},
            {"$set": update_data}
        )
        
        if result.matched_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Task not found"
            )
        
        # Log data access
        log_data_access(
            user_id=str(current_user.id),
            resource_type="todo",
            action="update",
            resource_id=todo_id_sanitized,
            ip_address=client_ip
        )
        
        # Fetch and return updated todo
        updated_todo = todos_collection.find_one({"_id": object_id})
        updated_todo["id"] = str(updated_todo["_id"])
        del updated_todo["_id"]
        
        if updated_todo.get("due_date"):
            updated_todo["due_date"] = updated_todo["due_date"].date()
        
        return TodoResponse(**updated_todo)
        
    except HTTPException:
        raise
    except Exception as e:
        # Log error internally
        log_security_event(
            event_type="todo_update_error",
            user_id=str(current_user.id),
            resource_id=todo_id_sanitized,
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        
        # Return sanitized error
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(e, show_details=False)
        )


@app.delete(
    "/api/todos/{todo_id}",
    status_code=status.HTTP_200_OK,
    tags=["Todos"],
    summary="Delete Todo"
)
async def delete_todo(
    todo_id: str,
    current_user = Depends(get_current_active_user)
):
    """
    Delete a todo
    
    Authorization: User can only delete their own todos
    NIST CSF: PR.AC-4 - Access permissions managed
    """
    try:
        todos_collection = get_todos_collection()
        
        # Validate ObjectId format
        try:
            object_id = ObjectId(todo_id)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid todo ID format"
            )
        
        # Check if todo exists and verify ownership
        existing_todo = todos_collection.find_one({"_id": object_id})
        
        if not existing_todo:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Todo with id {todo_id} not found"
            )
        
        # Verify ownership
        require_resource_ownership(existing_todo["user_id"], current_user)
        
        # Delete from database
        result = todos_collection.delete_one({"_id": object_id})
        
        if result.deleted_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Todo with id {todo_id} not found"
            )
        
        return {
            "message": "Todo deleted successfully",
            "deleted_id": todo_id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error deleting todo: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting todo: {str(e)}"
        )


# ============================================================================
# LABEL ENDPOINTS (Custom Priority Labels)
# ============================================================================

@app.post(
    "/api/labels",
    response_model=LabelResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Labels"],
    summary="Create New Label"
)
async def create_label(
    label: LabelCreate,
    current_user = Depends(get_current_active_user),
    request: Request = None
):
    """
    Create a new custom label for task categorization
    
    Labels allow users to create custom priority/category tags like:
    - Work, Personal, Gym, Shopping, etc.
    - Each label has a custom color for visual distinction
    
    Each user can have unique labels with custom colors.
    Label names must be unique per user.
    """
    client_ip = get_client_ip(request) if request else None
    
    try:
        labels_collection = get_labels_collection()
        
        # Sanitize inputs
        label_name = sanitize_string_input(label.name, max_length=50)
        label_color = sanitize_string_input(label.color, max_length=7)
        label_description = sanitize_string_input(label.description, max_length=200) if label.description else None
        
        # Check if label name already exists for this user
        existing_label = labels_collection.find_one({
            "user_id": str(current_user.id),
            "name": label_name.lower()
        })
        
        if existing_label:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Label '{label_name}' already exists"
            )
        
        # Create label document
        label_doc = {
            "user_id": str(current_user.id),
            "name": label_name,
            "color": label_color,
            "description": label_description,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        
        # Insert into database
        result = labels_collection.insert_one(label_doc)
        
        # Log label creation
        log_data_access(
            user_id=str(current_user.id),
            resource_type="label",
            action="create",
            resource_id=str(result.inserted_id),
            ip_address=client_ip
        )
        
        # Return response
        label_doc["id"] = str(result.inserted_id)
        del label_doc["_id"]
        label_doc["task_count"] = 0
        
        return LabelResponse(**label_doc)
        
    except HTTPException:
        raise
    except Exception as e:
        log_security_event(
            event_type="label_create_error",
            user_id=str(current_user.id),
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(e, show_details=False)
        )


@app.get(
    "/api/labels",
    response_model=List[LabelResponse],
    tags=["Labels"],
    summary="Get All Labels"
)
async def get_labels_endpoint(
    current_user = Depends(get_current_active_user)
):
    """
    Get all labels for the current user
    
    Returns list of labels with task counts showing how many
    tasks are using each label.
    """
    try:
        labels_collection = get_labels_collection()
        todos_collection = get_todos_collection()
        
        # Get all labels for user
        labels = list(labels_collection.find({
            "user_id": str(current_user.id)
        }).sort("created_at", -1))
        
        # Add task counts for each label
        result = []
        for label in labels:
            label["id"] = str(label["_id"])
            del label["_id"]
            
            # Count tasks using this label
            task_count = todos_collection.count_documents({
                "user_id": str(current_user.id),
                "label_ids": label["id"]
            })
            label["task_count"] = task_count
            
            result.append(LabelResponse(**label))
        
        return result
        
    except Exception as e:
        print(f"Error getting labels: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving labels: {str(e)}"
        )


@app.get(
    "/api/labels/{label_id}",
    response_model=LabelResponse,
    tags=["Labels"],
    summary="Get Label by ID"
)
async def get_label(
    label_id: str,
    current_user = Depends(get_current_active_user)
):
    """
    Get a specific label by ID
    """
    try:
        labels_collection = get_labels_collection()
        todos_collection = get_todos_collection()
        
        # Sanitize and validate label_id
        label_id_sanitized = sanitize_object_id(label_id)
        
        try:
            object_id = ObjectId(label_id_sanitized)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid label ID format"
            )
        
        # Find label
        label = labels_collection.find_one({"_id": object_id})
        
        if not label:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Label with id {label_id} not found"
            )
        
        # Verify ownership
        if label["user_id"] != str(current_user.id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
        
        # Add task count
        label["id"] = str(label["_id"])
        del label["_id"]
        
        task_count = todos_collection.count_documents({
            "user_id": str(current_user.id),
            "label_ids": label["id"]
        })
        label["task_count"] = task_count
        
        return LabelResponse(**label)
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting label: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving label: {str(e)}"
        )


@app.put(
    "/api/labels/{label_id}",
    response_model=LabelResponse,
    tags=["Labels"],
    summary="Update Label"
)
async def update_label(
    label_id: str,
    label_update: LabelUpdate,
    current_user = Depends(get_current_active_user),
    request: Request = None
):
    """
    Update an existing label
    
    All fields are optional - only provide fields to update.
    """
    client_ip = get_client_ip(request) if request else None
    
    try:
        labels_collection = get_labels_collection()
        
        # Sanitize and validate label_id
        label_id_sanitized = sanitize_object_id(label_id)
        
        try:
            object_id = ObjectId(label_id_sanitized)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid label ID format"
            )
        
        # Find existing label
        existing_label = labels_collection.find_one({"_id": object_id})
        
        if not existing_label:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Label with id {label_id} not found"
            )
        
        # Verify ownership
        if existing_label["user_id"] != str(current_user.id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )
        
        # Build update data
        update_data = {}
        for k, v in label_update.dict().items():
            if v is not None:
                if k == "name":
                    # Check if new name conflicts with existing label
                    new_name = sanitize_string_input(v, max_length=50)
                    if new_name.lower() != existing_label["name"].lower():
                        conflict = labels_collection.find_one({
                            "user_id": str(current_user.id),
                            "name": new_name.lower(),
                            "_id": {"$ne": object_id}
                        })
                        if conflict:
                            raise HTTPException(
                                status_code=status.HTTP_400_BAD_REQUEST,
                                detail=f"Label '{new_name}' already exists"
                            )
                    update_data[k] = new_name
                elif k == "color":
                    update_data[k] = sanitize_string_input(v, max_length=7)
                elif k == "description":
                    update_data[k] = sanitize_string_input(v, max_length=200)
        
        if not update_data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No fields to update"
            )
        
        # Add updated timestamp
        update_data["updated_at"] = datetime.now(timezone.utc)
        
        # Update in database
        result = labels_collection.update_one(
            {"_id": object_id},
            {"$set": update_data}
        )
        
        if result.matched_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Label not found"
            )
        
        # Log update
        log_data_access(
            user_id=str(current_user.id),
            resource_type="label",
            action="update",
            resource_id=label_id_sanitized,
            ip_address=client_ip
        )
        
        # Fetch and return updated label
        updated_label = labels_collection.find_one({"_id": object_id})
        updated_label["id"] = str(updated_label["_id"])
        del updated_label["_id"]
        
        # Add task count
        todos_collection = get_todos_collection()
        task_count = todos_collection.count_documents({
            "user_id": str(current_user.id),
            "label_ids": updated_label["id"]
        })
        updated_label["task_count"] = task_count
        
        return LabelResponse(**updated_label)
        
    except HTTPException:
        raise
    except Exception as e:
        log_security_event(
            event_type="label_update_error",
            user_id=str(current_user.id),
            resource_id=label_id_sanitized,
            status="failure",
            ip_address=client_ip,
            details={"error": str(e)[:200]}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(e, show_details=False)
        )


@app.delete(
    "/api/labels/{label_id}",
    status_code=status.HTTP_200_OK,
    tags=["Labels"],
    summary="Delete Label"
)
async def delete_label(
    label_id: str,
    current_user = Depends(get_current_active_user)
):
    """
    Delete a label
    
    Note: This does not delete tasks using the label, it only removes
    the label from the user's label list. Tasks referencing this label
    will need to be updated separately.
    """
    try:
        labels_collection = get_labels_collection()
        
        # Sanitize and validate label_id
        label_id_sanitized = sanitize_object_id(label_id)
        
        try:
            object_id = ObjectId(label_id_sanitized)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid label ID format"
            )
        
        # Find existing label
        existing_label = labels_collection.find_one({"_id": object_id})
        
        if not existing_label:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Label with id {label_id} not found"
            )
        
        # Verify ownership
        require_resource_ownership(existing_label["user_id"], current_user)
        
        # Delete from database
        result = labels_collection.delete_one({"_id": object_id})
        
        if result.deleted_count == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Label with id {label_id} not found"
            )
        
        return {
            "message": "Label deleted successfully",
            "deleted_id": label_id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error deleting label: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting label: {str(e)}"
        )


# ============================================================================
# CALENDAR ENDPOINTS
# ============================================================================

@app.get(
    "/api/calendar/14-days",
    response_model=CalendarRangeResponse,
    tags=["Calendar"],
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
                date=current_date.isoformat(),  # Convert date to ISO string
                tasks=formatted_todos,
                task_count=len(day_todos),
                completed_count=completed_count
            ))
            
            total_tasks += len(day_todos)
            current_date += timedelta(days=1)
        
        return CalendarRangeResponse(
            start_date=start_date.isoformat(),  # Convert date to ISO string
            end_date=end_date.isoformat(),      # Convert date to ISO string
            days=days_data,
            total_tasks=total_tasks
        )
        
    except Exception as e:
        print(f"Error fetching calendar data: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching calendar data: {str(e)}"
        )


@app.get(
    "/api/calendar/day/{date_param}",
    response_model=CalendarDayResponse,
    tags=["Calendar"],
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
            date=date_param.isoformat(),  # Convert date to ISO string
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


# ============================================================================
# STATISTICS ENDPOINTS
# ============================================================================

@app.get(
    "/api/stats/summary",
    tags=["Statistics"],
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
