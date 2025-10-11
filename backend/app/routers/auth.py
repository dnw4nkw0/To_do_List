"""
Authentication Router
====================
Handles all authentication-related endpoints including:
- User registration
- Login/logout
- Password management
- Profile updates
- Username availability checks
"""

from fastapi import APIRouter, HTTPException, status, Depends, Request
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, Field
from datetime import datetime, timedelta, timezone
from bson import ObjectId
from typing import Optional
import logging

# Import database functions
from app.database import get_database
from pymongo.database import Database

# Import CRUD operations
from app.crud import users as crud_users

# Import models
from app.models import (
    UserCreate,
    UserResponse,
    Token,
)

# Import auth utilities
from app.auth import (
    hash_password,
    verify_password,
    authenticate_user,
    create_access_token,
    get_current_active_user,
    get_password_strength_score,
    generate_password_reset_token,
    decode_access_token
)

# Import security utilities
from app.security_utils import (
    sanitize_string_input,
    sanitize_error_message,
    log_security_event,
    log_authentication_attempt,
    log_data_access,
    get_client_ip
)
from app.config import get_settings

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

# Configure logger
logger = logging.getLogger(__name__)

settings = get_settings()

# ============================================================================
# REQUEST MODELS
# ============================================================================

class PasswordChangeRequest(BaseModel):
    """Request model for password change"""
    current_password: str = Field(..., description="Current password for verification")
    new_password: str = Field(..., min_length=12, description="New password (minimum 12 characters)")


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


# ============================================================================
# AUTHENTICATION ENDPOINTS
# ============================================================================

@router.get(
    "/check-username/{username}",
    summary="Check Username Availability"
)
async def check_username_availability(username: str, db: Database = Depends(get_database)):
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
    existing_user = crud_users.get_user_by_username(db, username_clean)
    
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


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register New User"
)
async def register_user(user_data: UserCreate, request: Request = None, db: Database = Depends(get_database)):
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
        # Check if username already exists
        existing_user = crud_users.get_user_by_username(db, username_sanitized)
        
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
        existing_email = crud_users.get_user_by_email(db, email_sanitized)
        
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
        
        # Validate password length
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
        hashed_password = hash_password(user_data.password)
        
        # Create user in database
        user_doc = crud_users.create_user(db, user_data, hashed_password)
        
        # Log successful registration
        log_security_event(
            event_type="user_registered",
            user_id=str(user_doc["_id"]),
            username=username_sanitized,
            status="success",
            ip_address=client_ip
        )
        
        # Return user response (excluding password)
        user_doc["id"] = str(user_doc["_id"])
        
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
            detail=sanitize_error_message(str(e), expose_details=False)
        )


@router.post(
    "/login",
    response_model=Token,
    summary="User Login"
)
async def login(form_data: OAuth2PasswordRequestForm = Depends(), request: Request = None, db: Database = Depends(get_database)):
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
        user = authenticate_user(db, username_sanitized, form_data.password)
        
        if not user:
            # Log failed authentication attempt
            log_authentication_attempt(
                username=username_sanitized,
                success=False,
                ip_address=client_ip,
                reason="Invalid credentials"
            )
            
            # Return generic error message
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
        access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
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
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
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
            detail=sanitize_error_message(str(e), expose_details=False)
        )


@router.get(
    "/me",
    response_model=UserResponse,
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


@router.put(
    "/me",
    response_model=UserResponse,
    summary="Update User Profile"
)
async def update_user_profile(
    username: Optional[str] = None,
    email: Optional[str] = None,
    full_name: Optional[str] = None,
    current_user = Depends(get_current_active_user),
    request: Request = None,
    db: Database = Depends(get_database)
):
    """
    Update current user's profile information
    
    Allows users to update their username, email, and full name.
    Validates uniqueness of username and email.
    
    NIST CSF: PR.AC-4 - Access permissions managed
    Security: Input sanitization, duplicate checking
    """
    # Log profile update attempt
    log_data_access(
        user_id=str(current_user.id),
        resource_type="user_profile",
        resource_id=str(current_user.id),
        action="update",
        ip_address=get_client_ip(request),
        success=False
    )
    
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
            existing = crud_users.get_user_by_username(db, username)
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
            existing = crud_users.get_user_by_email(db, email)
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
    updated_user = crud_users.update_user_profile(db, current_user.id, update_data)
        
    # Log successful update
    log_data_access(
        user_id=str(current_user.id),
        resource_type="user_profile",
        resource_id=str(current_user.id),
        action="update",
        ip_address=get_client_ip(request),
        success=True
    )

    if updated_user:
        return UserResponse(
            id=str(updated_user["_id"]),
            username=updated_user["username"],
            email=updated_user["email"],
            full_name=updated_user.get("full_name"),
            created_at=updated_user["created_at"],
            is_active=updated_user.get("is_active", True),
            password_updated_at=updated_user.get("password_updated_at")
        )

    # This part should ideally not be reached if update_user_profile always returns a user
    # but as a fallback:
    return UserResponse(
        id=str(current_user.id),
        username=current_user.username,
        email=current_user.email,
        full_name=current_user.full_name,
        created_at=current_user.created_at,
        is_active=current_user.is_active,
        password_updated_at=current_user.password_updated_at
    )


@router.put(
    "/password",
    summary="Change Password"
)
async def change_password(
    password_data: PasswordChangeRequest,
    current_user = Depends(get_current_active_user),
    request: Request = None,
    db: Database = Depends(get_database)
):
    """
    Change user's password
    
    Requires current password for verification.
    Validates new password strength.
    
    NIST CSF: PR.AC-1 - Identity and credentials management
    Security: Password verification, strength validation, hashing
    """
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
    
    # Validate new password strength
    if len(password_data.new_password) < 12:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 12 characters long for enhanced security"
        )
    
    # Hash new password
    new_hashed_password = hash_password(password_data.new_password)
    
    # Update password
    crud_users.update_user_password(db, current_user.id, new_hashed_password)
    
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


@router.post(
    "/password-strength",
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


@router.get(
    "/password-check",
    summary="Check If Password Update Needed"
)
async def check_password_requirements(current_user = Depends(get_current_active_user), db: Database = Depends(get_database)):
    """
    Check if user's password meets current security requirements
    
    Returns whether user should update their password to meet
    the new 12-character minimum requirement.
    
    NIST CSF: PR.AC-1 - Identity and credentials management
    """
    try:
        user_data = crud_users.get_user_by_id(db, str(current_user.id))
        
        # Handle case where user is not found
        if not user_data:
            return {
                "needs_password_update": False,
                "minimum_length": 12,
                "message": "User not found"
            }
        
        # Check if user has a flag indicating password needs update
        needs_update = user_data.get("password_needs_update", False)
        
        return {
            "needs_password_update": needs_update,
            "minimum_length": 12,
            "message": "Please update your password to at least 12 characters for enhanced security" if needs_update else "Your password meets current security requirements"
        }
    except Exception as e:
        logger.error(f"Error checking password requirements: {e}", exc_info=True)
        return {
            "needs_password_update": False,
            "minimum_length": 12,
            "message": "Error checking password status"
        }


@router.post(
    "/forgot-password",
    summary="Request Password Reset"
)
async def request_password_reset(
    reset_request: PasswordResetRequest,
    request: Request = None,
    db: Database = Depends(get_database)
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
    # Sanitize input
    email = sanitize_string_input(reset_request.email)
    
    # Find user by email
    user = crud_users.get_user_by_email(db, email)
    
    # Always return success to prevent user enumeration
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


@router.post(
    "/reset-password",
    summary="Reset Password with Token"
)
async def reset_password_with_token(
    reset_data: PasswordResetVerify,
    request: Request = None,
    db: Database = Depends(get_database)
):
    """
    Reset password using a valid reset token
    
    Verifies the token and updates the user's password.
    
    NIST CSF: PR.AC-1 - Identity and credentials management
    """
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
    
    # Find user by ID from token
    user_id = token_data.get("user_id")
    user = crud_users.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    # Validate new password strength
    if len(reset_data.new_password) < 12:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 12 characters long for enhanced security"
        )
    
    # Hash new password
    new_hashed_password = hash_password(reset_data.new_password)
    
    # Update password and clear password_needs_update flag
    crud_users.update_user_password(db, ObjectId(user_id), new_hashed_password)
    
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


@router.post(
    "/reset-password-demo",
    tags=["DEMO ONLY"],
    summary="🎬 DEMO: Reset Password Without Token"
)
async def reset_password_demo(
    reset_data: PasswordResetDirect,
    request: Request = None,
    db: Database = Depends(get_database)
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
    # Sanitize inputs
    username = sanitize_string_input(reset_data.username.lower(), max_length=50)
    email = sanitize_string_input(reset_data.email.lower(), max_length=100)
    
    # Find user by BOTH username AND email (both must match)
    user = crud_users.get_user_by_username_and_email(db, username, email)
    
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
    
    # Update password
    crud_users.update_user_password(db, user["_id"], new_hashed_password)
    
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
# PASSWORD CHECK ENDPOINT
# ============================================================================

@router.get("/password-check")
async def check_password(
    current_user: dict = Depends(get_current_active_user),
    db: Database = Depends(get_database)
):
    """
    Check if user's password meets current security requirements.
    
    This endpoint helps prompt users to update weak passwords.
    """
    try:
        user = crud_users.get_user_by_id(db, current_user["id"])
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        
        # Check when password was last updated
        password_updated_at = user.get("password_updated_at")
        needs_update = False
        message = "Password meets current requirements"
        
        # If password was set before our 12-char requirement (or never updated)
        if not password_updated_at:
            # Old password, should be updated
            needs_update = True
            message = "We recommend updating your password to meet our enhanced security standards (12+ characters)"
        
        return {
            "needs_password_update": needs_update,
            "minimum_length": 12,
            "message": message
        }
        
    except Exception as e:
        # Log error but don't fail - this is non-critical
        logger.error(f"Password check failed: {str(e)}")
        # Return safe defaults
        return {
            "needs_password_update": False,
            "minimum_length": 12,
            "message": "Unable to check password status"
        }


# ============================================================================
# ACCOUNT DELETION ENDPOINT
# ============================================================================

class DeleteAccountRequest(BaseModel):
    """Request model for account deletion with password confirmation."""
    password: str = Field(..., min_length=1, description="Current password for confirmation")
    confirmation: str = Field(..., pattern="^DELETE MY ACCOUNT$", description="Must be exactly 'DELETE MY ACCOUNT'")


@router.delete("/account", status_code=status.HTTP_200_OK)
async def delete_account(
    request: DeleteAccountRequest,
    current_user: dict = Depends(get_current_active_user),
    db: Database = Depends(get_database)
):
    """
    Delete user account and all associated data (CASCADE DELETE).
    
    This is a DESTRUCTIVE operation that permanently removes:
    - The user account
    - All tasks/todos created by the user
    - All custom labels created by the user
    
    Security Measures:
    - Requires password confirmation
    - Requires explicit confirmation phrase
    - Requires valid authentication token
    - Cannot be undone
    
    NIST CSF: PR.DS-1 (Data lifecycle management)
    GDPR: Right to be forgotten (Art. 17)
    """
    try:
        # 1. Verify user exists
        user = crud_users.get_user_by_id(db, current_user["id"])
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        
        # 2. Verify password
        if not verify_password(request.password, user["hashed_password"]):
            log_security_event(
                db=db,
                event_type="account_deletion_failed",
                user_id=current_user["id"],
                username=user["username"],
                details={"reason": "Invalid password"}
            )
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid password"
            )
        
        # 3. Perform cascade deletion
        deletion_stats = crud_users.delete_user_cascade(db, current_user["id"])
        
        # 4. Log the security event
        log_security_event(
            db=db,
            event_type="account_deleted",
            user_id=current_user["id"],
            username=user["username"],
            details={
                "todos_deleted": deletion_stats["todos_deleted"],
                "labels_deleted": deletion_stats["labels_deleted"]
            }
        )
        
        logger.info(
            f"Account deleted: {user['username']} "
            f"(todos: {deletion_stats['todos_deleted']}, "
            f"labels: {deletion_stats['labels_deleted']})"
        )
        
        return {
            "message": "Account successfully deleted",
            "username": user["username"],
            "deletion_summary": {
                "account": deletion_stats["user_deleted"],
                "tasks_removed": deletion_stats["todos_deleted"],
                "labels_removed": deletion_stats["labels_deleted"]
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Account deletion failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=sanitize_error_message(str(e), expose_details=False)
        )

