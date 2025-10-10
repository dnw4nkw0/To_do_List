"""
Security Utilities Module
=========================
Provides security functions for input sanitization, error handling, and logging.

NIST CSF Compliance:
- PR.DS-5: Data integrity protection
- DE.AE-3: Event data aggregation
- RS.AN-1: Notifications from detection systems
"""

import re
import logging
from typing import Any, Dict, Optional
from datetime import datetime, timezone
from bson import ObjectId

# Configure logging
logger = logging.getLogger(__name__)


# ============================================================================
# INPUT SANITIZATION (NoSQL Injection Prevention)
# ============================================================================

def sanitize_string_input(value: str, max_length: int = 200) -> str:
    """
    Sanitize string input to prevent NoSQL injection attacks.
    
    Args:
        value: Input string to sanitize
        max_length: Maximum allowed length
        
    Returns:
        Sanitized string safe for MongoDB queries
        
    Security:
    - Removes MongoDB operators ($, {, })
    - Strips dangerous characters
    - Enforces length limits
    - Prevents operator injection
    """
    if not isinstance(value, str):
        value = str(value)
    
    # Remove MongoDB operator characters
    dangerous_chars = {
        '$': '',      # MongoDB operators
        '{': '',      # Object notation
        '}': '',      # Object notation
        '[': '',      # Array notation
        ']': '',      # Array notation
        ';': '',      # Command separator
        '|': '',      # Pipe operator
        '&': '',      # AND operator
        '`': '',      # Command substitution
        '\\': '',     # Escape character
    }
    
    for char, replacement in dangerous_chars.items():
        value = value.replace(char, replacement)
    
    # Enforce length limit
    value = value[:max_length]
    
    # Strip leading/trailing whitespace
    value = value.strip()
    
    return value


def sanitize_object_id(value: Any) -> Optional[str]:
    """
    Validate and sanitize ObjectId to prevent injection.
    
    Args:
        value: Potential ObjectId value
        
    Returns:
        Valid ObjectId string or None
        
    Security:
    - Ensures valid ObjectId format (24 hex characters)
    - Prevents operator injection via ID manipulation
    """
    if not value:
        return None
    
    # Convert to string
    value = str(value)
    
    # ObjectId must be exactly 24 hex characters
    if not re.match(r'^[0-9a-fA-F]{24}$', value):
        logger.warning(f"Invalid ObjectId format attempted: {value[:10]}...")
        return None
    
    # Verify it's a valid ObjectId
    try:
        ObjectId(value)
        return value
    except Exception:
        logger.warning(f"Failed to create ObjectId from: {value[:10]}...")
        return None


def sanitize_query_dict(query_dict: Dict[str, Any]) -> Dict[str, Any]:
    """
    Sanitize a query dictionary for safe MongoDB operations.
    
    Args:
        query_dict: Dictionary containing query parameters
        
    Returns:
        Sanitized dictionary safe for MongoDB
        
    Security:
    - Recursively sanitizes all string values
    - Validates ObjectIds
    - Removes operator injection attempts
    """
    sanitized = {}
    
    for key, value in query_dict.items():
        # Sanitize key names (prevent operator injection)
        if key.startswith('$'):
            logger.warning(f"Attempted MongoDB operator in key: {key}")
            continue
        
        # Sanitize values based on type
        if isinstance(value, str):
            sanitized[key] = sanitize_string_input(value)
        elif isinstance(value, dict):
            sanitized[key] = sanitize_query_dict(value)
        elif isinstance(value, list):
            sanitized[key] = [
                sanitize_string_input(v) if isinstance(v, str) else v 
                for v in value
            ]
        else:
            sanitized[key] = value
    
    return sanitized


# ============================================================================
# ERROR MESSAGE SANITIZATION
# ============================================================================

def sanitize_error_message(error: Exception, show_details: bool = False) -> str:
    """
    Sanitize error messages to prevent information disclosure.
    
    Args:
        error: Exception to sanitize
        show_details: If True (development), show more details
        
    Returns:
        Safe error message for client display
        
    Security:
    - Removes stack traces
    - Hides database details
    - Prevents path disclosure
    - Masks internal structure
    """
    error_str = str(error)
    
    # In production, return generic messages
    if not show_details:
        # Map specific errors to generic messages
        if "duplicate key" in error_str.lower():
            return "A record with this information already exists"
        elif "validation" in error_str.lower():
            return "Invalid input provided"
        elif "not found" in error_str.lower():
            return "Resource not found"
        elif "permission" in error_str.lower() or "unauthorized" in error_str.lower():
            return "Permission denied"
        elif "connection" in error_str.lower():
            return "Service temporarily unavailable"
        else:
            return "An error occurred while processing your request"
    
    # In development, show sanitized details
    # Remove sensitive patterns
    patterns_to_remove = [
        (r'/[\w/]+/[\w/]+\.py', '<file>'),  # File paths
        (r'line \d+', 'line XXX'),           # Line numbers
        (r'0x[0-9a-fA-F]+', '0xXXXX'),      # Memory addresses
        (r'mongodb://.*@', 'mongodb://***@'), # Connection strings
        (r'password["\']?\s*[:=]\s*["\']?[\w]+', 'password=***'),  # Passwords
    ]
    
    sanitized = error_str
    for pattern, replacement in patterns_to_remove:
        sanitized = re.sub(pattern, replacement, sanitized, flags=re.IGNORECASE)
    
    return sanitized[:200]  # Limit length


# ============================================================================
# AUDIT LOGGING
# ============================================================================

def log_security_event(
    event_type: str,
    user_id: Optional[str] = None,
    username: Optional[str] = None,
    resource_type: Optional[str] = None,
    resource_id: Optional[str] = None,
    action: Optional[str] = None,
    status: str = "success",
    ip_address: Optional[str] = None,
    details: Optional[Dict[str, Any]] = None
) -> None:
    """
    Log security-relevant events for audit trails.
    
    Args:
        event_type: Type of security event (login, logout, access, etc.)
        user_id: ID of user involved
        username: Username involved
        resource_type: Type of resource accessed (todo, user, etc.)
        resource_id: ID of resource accessed
        action: Action performed (create, read, update, delete)
        status: Result status (success, failure, denied)
        ip_address: Client IP address
        details: Additional event details
        
    Security:
    - Creates audit trail for compliance
    - Enables security monitoring
    - Supports forensic analysis
    - NIST CSF: DE.AE-3, DE.CM-7
    """
    log_entry = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "event_type": event_type,
        "status": status,
    }
    
    if user_id:
        log_entry["user_id"] = user_id
    if username:
        log_entry["username"] = username
    if resource_type:
        log_entry["resource_type"] = resource_type
    if resource_id:
        log_entry["resource_id"] = resource_id
    if action:
        log_entry["action"] = action
    if ip_address:
        log_entry["ip_address"] = ip_address
    if details:
        log_entry["details"] = details
    
    # Log with appropriate level based on event type and status
    if status == "failure" or event_type in ["authentication_failed", "authorization_denied", "suspicious_activity"]:
        logger.warning(f"SECURITY_EVENT: {event_type}", extra=log_entry)
    else:
        logger.info(f"SECURITY_EVENT: {event_type}", extra=log_entry)


def log_authentication_attempt(
    username: str,
    success: bool,
    ip_address: Optional[str] = None,
    reason: Optional[str] = None
) -> None:
    """
    Log authentication attempts (success and failure).
    
    Args:
        username: Username attempting authentication
        success: Whether authentication succeeded
        ip_address: Client IP address
        reason: Failure reason if applicable
    """
    log_security_event(
        event_type="authentication_attempt",
        username=username,
        status="success" if success else "failure",
        ip_address=ip_address,
        details={"reason": reason} if reason else None
    )


def log_authorization_check(
    user_id: str,
    resource_type: str,
    resource_id: str,
    action: str,
    granted: bool,
    ip_address: Optional[str] = None
) -> None:
    """
    Log authorization checks for resource access.
    
    Args:
        user_id: User attempting access
        resource_type: Type of resource
        resource_id: ID of resource
        action: Action being attempted
        granted: Whether access was granted
        ip_address: Client IP address
    """
    log_security_event(
        event_type="authorization_check",
        user_id=user_id,
        resource_type=resource_type,
        resource_id=resource_id,
        action=action,
        status="granted" if granted else "denied",
        ip_address=ip_address
    )


def log_data_access(
    user_id: str,
    resource_type: str,
    action: str,
    resource_id: Optional[str] = None,
    count: Optional[int] = None,
    ip_address: Optional[str] = None
) -> None:
    """
    Log data access events.
    
    Args:
        user_id: User accessing data
        resource_type: Type of resource accessed
        action: Action performed (read, create, update, delete)
        resource_id: Specific resource ID if applicable
        count: Number of records accessed
        ip_address: Client IP address
    """
    details = {}
    if count is not None:
        details["count"] = count
    
    log_security_event(
        event_type="data_access",
        user_id=user_id,
        resource_type=resource_type,
        resource_id=resource_id,
        action=action,
        status="success",
        ip_address=ip_address,
        details=details if details else None
    )


def log_suspicious_activity(
    user_id: Optional[str],
    activity_type: str,
    description: str,
    ip_address: Optional[str] = None,
    details: Optional[Dict[str, Any]] = None
) -> None:
    """
    Log suspicious activity for security monitoring.
    
    Args:
        user_id: User ID if known
        activity_type: Type of suspicious activity
        description: Description of the activity
        ip_address: Client IP address
        details: Additional details
    """
    log_entry_details = {"description": description}
    if details:
        log_entry_details.update(details)
    
    log_security_event(
        event_type="suspicious_activity",
        user_id=user_id,
        status="alert",
        ip_address=ip_address,
        details=log_entry_details
    )


# ============================================================================
# REQUEST CONTEXT UTILITIES
# ============================================================================

def get_client_ip(request) -> str:
    """
    Extract client IP address from request, considering proxies.
    
    Args:
        request: FastAPI Request object
        
    Returns:
        Client IP address
    """
    # Check for forwarded IP (behind proxy)
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        # Take first IP in chain
        return forwarded_for.split(",")[0].strip()
    
    # Check real IP header
    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip
    
    # Fallback to direct client
    return request.client.host if request.client else "unknown"

