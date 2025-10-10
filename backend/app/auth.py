"""
Authentication and Security Module
===================================
This module handles all authentication, authorization, and security functions
including JWT token management, password hashing, and user verification.

Security Features:
- JWT (JSON Web Token) for stateless authentication
- Bcrypt password hashing (industry standard)
- Token expiration and validation
- Secure password verification

NIST CSF Compliance:
- PR.AC-1: Identity and credentials management
- PR.AC-7: Users authenticated and authorized
- PR.DS-1: Data-at-rest protection (password hashing)
"""

from datetime import datetime, timedelta, timezone
from typing import Optional, Dict
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from bson import ObjectId
import os

from app.database import get_users_collection
from app.models import TokenData, UserInDB

# ============================================================================
# SECURITY CONFIGURATION
# ============================================================================

# Secret key for JWT encoding/decoding
# In production, this should be a strong, randomly generated key
# stored securely in environment variables
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-this-in-production-use-openssl-rand-hex-32")

# Algorithm used for JWT encoding
ALGORITHM = "HS256"

# Access token expiration time (30 days)
# Adjust based on security requirements
ACCESS_TOKEN_EXPIRE_MINUTES = 43200  # 30 days

# Password hashing context using bcrypt
# bcrypt is designed for password hashing - computationally expensive
# which makes brute-force attacks impractical
# NIST CSF: PR.AC-1 - Secure credential management
pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto",
    bcrypt__rounds=12  # Cost factor - higher = more secure but slower
)

# OAuth2 password bearer for token authentication
# This tells FastAPI to look for the token in the Authorization header
# Format: "Authorization: Bearer <token>"
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")


# ============================================================================
# PASSWORD HASHING FUNCTIONS
# ============================================================================

def hash_password(password: str) -> str:
    """
    Hash a plain text password using bcrypt
    
    Args:
        password: Plain text password to hash
        
    Returns:
        str: Bcrypt hashed password
        
    Security Notes:
    - Never store plain text passwords
    - Bcrypt automatically generates a salt
    - Each hash is unique even for identical passwords
    
    NIST CSF: PR.AC-1 - Credential management
    """
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verify a password against its hash
    
    Args:
        plain_password: Plain text password to verify
        hashed_password: Bcrypt hashed password from database
        
    Returns:
        bool: True if password matches, False otherwise
        
    Security Notes:
    - Constant-time comparison prevents timing attacks
    - Never compare passwords directly
    """
    return pwd_context.verify(plain_password, hashed_password)


# ============================================================================
# JWT TOKEN FUNCTIONS
# ============================================================================

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    Create a JWT access token
    
    Args:
        data: Dictionary containing user information to encode in token
        expires_delta: Optional custom expiration time
        
    Returns:
        str: Encoded JWT token
        
    Token Payload includes:
    - sub: Subject (username)
    - user_id: User's database ID
    - exp: Expiration timestamp
    - iat: Issued at timestamp
    
    NIST CSF: PR.AC-7 - User authentication
    """
    # Create a copy of the data to avoid modifying the original
    to_encode = data.copy()
    
    # Calculate expiration time
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    # Add expiration and issued-at timestamps to the payload
    to_encode.update({
        "exp": expire,
        "iat": datetime.now(timezone.utc)
    })
    
    # Encode the JWT token
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    
    return encoded_jwt


def decode_access_token(token: str) -> Optional[TokenData]:
    """
    Decode and validate a JWT access token
    
    Args:
        token: JWT token string
        
    Returns:
        TokenData: Decoded token data or None if invalid
        
    Validates:
    - Token signature (ensures token wasn't tampered with)
    - Token expiration (ensures token is still valid)
    - Token structure (ensures all required fields present)
    
    Security Note: Always validate tokens on every request
    """
    try:
        # Decode the JWT token
        # This automatically validates signature and expiration
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        
        # Extract user information from payload
        username: str = payload.get("sub")
        user_id: str = payload.get("user_id")
        exp: datetime = payload.get("exp")
        
        # Validate required fields
        if username is None or user_id is None:
            return None
        
        # Return token data
        return TokenData(
            username=username,
            user_id=user_id,
            exp=datetime.fromtimestamp(exp) if exp else None
        )
        
    except JWTError:
        # Token is invalid (expired, wrong signature, malformed, etc.)
        return None


# ============================================================================
# USER AUTHENTICATION FUNCTIONS
# ============================================================================

def authenticate_user(username: str, password: str) -> Optional[UserInDB]:
    """
    Authenticate a user with username and password
    
    Args:
        username: Username or email
        password: Plain text password
        
    Returns:
        UserInDB: User object if authentication successful, None otherwise
        
    Process:
    1. Look up user by username or email
    2. Verify password against stored hash
    3. Check if user account is active
    4. Return user object if all checks pass
    
    NIST CSF: PR.AC-7 - User authentication and authorization
    """
    try:
        users_collection = get_users_collection()
        
        # Look up user by username or email
        # Case-insensitive search for better user experience
        user_doc = users_collection.find_one({
            "$or": [
                {"username": username.lower()},
                {"email": username.lower()}
            ]
        })
        
        # User not found
        if not user_doc:
            return None
        
        # Check if user account is active
        if not user_doc.get("is_active", True):
            return None
        
        # Verify password
        if not verify_password(password, user_doc.get("hashed_password", "")):
            return None
        
        # Convert ObjectId to string for JSON serialization
        user_doc["_id"] = str(user_doc["_id"])
        
        # Update last login timestamp
        users_collection.update_one(
            {"_id": ObjectId(user_doc["_id"])},
            {"$set": {"last_login": datetime.now(timezone.utc)}}
        )
        
        # Return user object
        return UserInDB(**user_doc)
        
    except Exception as e:
        print(f"Authentication error: {e}")
        return None


async def get_current_user(token: str = Depends(oauth2_scheme)) -> UserInDB:
    """
    Get the current authenticated user from JWT token
    
    This is a FastAPI dependency that:
    1. Extracts the token from the Authorization header
    2. Validates and decodes the token
    3. Retrieves the user from the database
    4. Returns the user object
    
    Args:
        token: JWT token from Authorization header (injected by FastAPI)
        
    Returns:
        UserInDB: Current authenticated user
        
    Raises:
        HTTPException: If token is invalid or user not found
        
    Usage in endpoints:
        @app.get("/protected")
        async def protected_route(current_user: UserInDB = Depends(get_current_user)):
            # current_user is automatically injected
            return {"user": current_user.username}
    
    NIST CSF: PR.AC-7 - User authentication
    """
    # Standard error for authentication failures
    # Don't reveal specific failure reasons for security
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        # Decode and validate token
        token_data = decode_access_token(token)
        
        if token_data is None or token_data.username is None:
            raise credentials_exception
        
        # Retrieve user from database
        users_collection = get_users_collection()
        user_doc = users_collection.find_one({
            "_id": ObjectId(token_data.user_id)
        })
        
        # User not found in database
        if user_doc is None:
            raise credentials_exception
        
        # Check if user account is active
        if not user_doc.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is inactive"
            )
        
        # Convert ObjectId to string
        user_doc["_id"] = str(user_doc["_id"])
        
        # Return user object
        return UserInDB(**user_doc)
        
    except JWTError:
        raise credentials_exception
    except Exception as e:
        print(f"Error in get_current_user: {e}")
        raise credentials_exception


async def get_current_active_user(
    current_user: UserInDB = Depends(get_current_user)
) -> UserInDB:
    """
    Get current active user (additional check beyond basic authentication)
    
    This dependency adds an extra layer of validation beyond token authentication.
    It ensures the user account is active and in good standing.
    
    Args:
        current_user: User from get_current_user dependency
        
    Returns:
        UserInDB: Active user
        
    Raises:
        HTTPException: If user account is inactive
        
    Usage:
        @app.get("/admin")
        async def admin_route(user: UserInDB = Depends(get_current_active_user)):
            # Only active users can access this
            pass
    """
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user account"
        )
    return current_user


# ============================================================================
# AUTHORIZATION FUNCTIONS
# ============================================================================

def verify_resource_ownership(resource_user_id: str, current_user: UserInDB) -> bool:
    """
    Verify that a user owns a specific resource
    
    This prevents users from accessing or modifying other users' data.
    
    Args:
        resource_user_id: User ID from the resource (e.g., todo.user_id)
        current_user: Currently authenticated user
        
    Returns:
        bool: True if user owns the resource
        
    Usage:
        if not verify_resource_ownership(todo["user_id"], current_user):
            raise HTTPException(status_code=403, detail="Not authorized")
    
    NIST CSF: PR.AC-4 - Access permissions management
    """
    return str(resource_user_id) == str(current_user.id)


def require_resource_ownership(resource_user_id: str, current_user: UserInDB):
    """
    Require that a user owns a specific resource, raise exception if not
    
    Args:
        resource_user_id: User ID from the resource
        current_user: Currently authenticated user
        
    Raises:
        HTTPException: 403 Forbidden if user doesn't own the resource
    """
    if not verify_resource_ownership(resource_user_id, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this resource"
        )


# ============================================================================
# SECURITY UTILITIES
# ============================================================================

def validate_token_expiry(token_data: TokenData) -> bool:
    """
    Check if a token has expired
    
    Args:
        token_data: Decoded token data
        
    Returns:
        bool: True if token is still valid, False if expired
    """
    if token_data.exp is None:
        return False
    
    return datetime.now(timezone.utc) < token_data.exp


def generate_password_reset_token(user_id: str) -> str:
    """
    Generate a password reset token with short expiration
    
    Args:
        user_id: User's database ID
        
    Returns:
        str: Password reset token (expires in 1 hour)
        
    Note: Password reset tokens should have shorter expiration times
    for security purposes
    """
    data = {
        "sub": "password_reset",
        "user_id": user_id,
        "type": "reset"
    }
    
    # Password reset tokens expire in 1 hour
    expires_delta = timedelta(hours=1)
    
    return create_access_token(data, expires_delta)


def get_password_strength_score(password: str) -> Dict[str, any]:
    """
    Evaluate password strength and provide feedback
    
    Args:
        password: Password to evaluate
        
    Returns:
        dict: Password strength analysis including:
            - score: 0-100
            - strength: weak/medium/strong/very_strong
            - suggestions: List of improvement suggestions
    
    This helps users create stronger passwords
    NIST CSF: PR.AC-1 - Credential management
    """
    score = 0
    suggestions = []
    
    # Length check
    if len(password) >= 8:
        score += 25
    else:
        suggestions.append("Use at least 8 characters")
    
    if len(password) >= 12:
        score += 10
    
    # Character variety checks
    if any(char.islower() for char in password):
        score += 15
    else:
        suggestions.append("Include lowercase letters")
    
    if any(char.isupper() for char in password):
        score += 15
    else:
        suggestions.append("Include uppercase letters")
    
    if any(char.isdigit() for char in password):
        score += 15
    else:
        suggestions.append("Include numbers")
    
    if any(char in "!@#$%^&*()_+-=[]{}|;:,.<>?" for char in password):
        score += 20
        if sum(char in "!@#$%^&*()_+-=[]{}|;:,.<>?" for char in password) >= 2:
            score += 10
    else:
        suggestions.append("Include special characters")
    
    # Determine strength category
    if score >= 85:
        strength = "very_strong"
    elif score >= 70:
        strength = "strong"
    elif score >= 50:
        strength = "medium"
    else:
        strength = "weak"
    
    return {
        "score": score,
        "strength": strength,
        "suggestions": suggestions
    }

