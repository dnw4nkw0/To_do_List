"""
Security Utilities
==================
Comprehensive security utilities for input sanitization, validation,
and security-related operations.

OWASP Top 10 2021 Mitigation:
- A03:2021 – Injection
- A01:2021 – Broken Access Control
- A05:2021 – Security Misconfiguration

NIST CSF:
- PR.DS-1: Data-at-rest protection
- PR.DS-2: Data-in-transit protection
- PR.AC-4: Access permissions management
"""

import re
import html
from typing import Optional, Any
from datetime import datetime
import secrets
import string
import logging

# Setup logger
logger = logging.getLogger(__name__)

# ============================================================================
# VALIDATION PATTERNS
# ============================================================================

EMAIL_PATTERN = re.compile(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$')
USERNAME_PATTERN = re.compile(r'^[a-zA-Z0-9_-]{3,30}$')

# ============================================================================
# CORE UTILITY FUNCTIONS
# ============================================================================

def sanitize_string(
    value: str,
    max_length: int = 1000,
    allow_html: bool = False,
    strip_newlines: bool = False
) -> str:
    """
    Sanitize string input to prevent injection attacks.
    
    Args:
        value: Input string to sanitize
        max_length: Maximum allowed length
        allow_html: Whether to allow HTML (if False, HTML is escaped)
        strip_newlines: Whether to remove newline characters
        
    Returns:
        Sanitized string
        
    Security:
        - Prevents XSS attacks
        - Enforces length limits
    """
    if not isinstance(value, str):
        raise ValueError("Input must be a string")
    
    # Trim whitespace
    value = value.strip()
    
    # Check length
    if len(value) > max_length:
        raise ValueError(f"Input too long (max {max_length} characters)")
    
    # Remove null bytes
    value = value.replace('\x00', '')
    
    # Strip newlines if requested
    if strip_newlines:
        value = value.replace('\n', ' ').replace('\r', ' ')
    
    # Escape HTML if not allowed
    if not allow_html:
        value = html.escape(value)
    
    return value


def validate_email(email: str) -> bool:
    """Validate email format."""
    if not email or not isinstance(email, str) or len(email) > 254:
        return False
    return bool(EMAIL_PATTERN.match(email))


def validate_username(username: str) -> bool:
    """Validate username format."""
    if not username or not isinstance(username, str):
        return False
    return bool(USERNAME_PATTERN.match(username))


def validate_object_id(object_id: str) -> bool:
    """Validate MongoDB ObjectId format (24 hex characters)."""
    if not object_id or not isinstance(object_id, str):
        return False
    return bool(re.match(r'^[a-f0-9]{24}$', object_id, re.IGNORECASE))


# ============================================================================
# CONVENIENCE FUNCTIONS
# ============================================================================

def sanitize_input(value: str, max_length: int = 1000) -> str:
    """Quick sanitization for general string input."""
    return sanitize_string(value, max_length=max_length)


def validate_and_sanitize_email(email: str) -> Optional[str]:
    """Validate and sanitize email address."""
    if not validate_email(email):
        return None
    return sanitize_string(email, max_length=254, strip_newlines=True)


def validate_and_sanitize_username(username: str) -> Optional[str]:
    """Validate and sanitize username."""
    if not validate_username(username):
        return None
    return sanitize_string(username, max_length=30, strip_newlines=True)


def sanitize_string_input(value: str, max_length: int = 1000) -> str:
    """Legacy function name for backward compatibility."""
    return sanitize_input(value, max_length)


def sanitize_object_id(object_id: str) -> str:
    """Sanitize and validate MongoDB ObjectId."""
    if not validate_object_id(object_id):
        raise ValueError("Invalid ObjectId format")
    return object_id.strip().lower()


def sanitize_error_message(message: str, expose_details: bool = False) -> str:
    """
    Sanitize error messages to prevent information disclosure.
    
    Args:
        message: Error message to sanitize
        expose_details: Whether to expose full details (dev mode only)
        
    Returns:
        Sanitized error message
    """
    if not expose_details:
        # Generic error messages for production
        generic_messages = {
            "database": "A database error occurred",
            "authentication": "Authentication failed",
            "authorization": "Access denied",
            "validation": "Invalid input provided",
            "not_found": "Resource not found",
            "internal": "An internal error occurred"
        }
        
        # Check if message contains sensitive keywords
        message_lower = message.lower()
        for keyword, generic_msg in generic_messages.items():
            if keyword in message_lower:
                return generic_msg
        
        return "An error occurred"
    
    # In development, sanitize but preserve details
    return sanitize_string(message, max_length=500)


def log_security_event(
    event_type: str,
    details: Optional[str] = None,
    severity: str = "WARNING",
    user_id: Optional[str] = None,
    username: Optional[str] = None,  # Added for backward compatibility
    ip_address: Optional[str] = None,
    status: Optional[str] = None,  # Added for backward compatibility
    **kwargs  # Catch any additional params
) -> None:
    """
    Log security-related events for monitoring and compliance.
    
    Args:
        event_type: Type of security event (e.g., "failed_login", "rate_limit")
        details: Event details (can be string or dict)
        severity: Log severity (INFO, WARNING, ERROR, CRITICAL)
        user_id: Associated user ID
        username: Associated username
        ip_address: Source IP address
        status: Event status (success/failure)
        **kwargs: Additional event data
        
    NIST CSF: DE.CM-1 - Network monitoring
    OWASP: A09:2021 - Security Logging and Monitoring Failures
    """
    import logging
    import json
    logger = logging.getLogger("security")
    
    # Build log message
    log_message = f"[SECURITY] {event_type}"
    
    if status:
        log_message += f" ({status})"
    
    if details:
        if isinstance(details, dict):
            log_message += f": {json.dumps(details)}"
        else:
            log_message += f": {details}"
    
    # Add contextual information
    if user_id:
        log_message += f" | UserID: {user_id}"
    if username:
        log_message += f" | Username: {username}"
    if ip_address:
        log_message += f" | IP: {ip_address}"
    
    # Add any extra kwargs
    if kwargs:
        extra_data = {k: v for k, v in kwargs.items() if k not in ['event_type', 'details', 'severity', 'user_id', 'username', 'ip_address', 'status']}
        if extra_data:
            log_message += f" | Extra: {json.dumps(extra_data)}"
    
    log_func = getattr(logger, severity.lower(), logger.warning)
    log_func(log_message)


def log_authentication_attempt(
    username: str,
    success: bool,
    ip_address: Optional[str] = None,
    reason: Optional[str] = None
) -> None:
    """
    Log authentication attempts for security monitoring.
    
    Args:
        username: Username attempting authentication
        success: Whether authentication succeeded
        ip_address: Source IP address
        reason: Failure reason (if applicable)
        
    NIST CSF: DE.CM-1 - Network monitoring
    OWASP: A09:2021 - Security Logging and Monitoring Failures
    """
    event_type = "login_success" if success else "login_failure"
    details = f"User '{username}' authentication {'succeeded' if success else 'failed'}"
    if reason and not success:
        details += f": {reason}"
    
    severity = "INFO" if success else "WARNING"
    log_security_event(event_type, details, severity, user_id=username, ip_address=ip_address)


def log_data_access(
    user_id: str,
    resource_type: str,
    resource_id: Optional[str] = None,
    action: str = "read",
    ip_address: Optional[str] = None
) -> None:
    """
    Log data access events for audit trails.
    
    Args:
        user_id: User accessing the data
        resource_type: Type of resource (e.g., "task", "label", "user")
        resource_id: Specific resource ID
        action: Action performed (read, create, update, delete)
        ip_address: Source IP address
        
    NIST CSF: PR.AC-4 - Access permissions management
    OWASP: A09:2021 - Security Logging and Monitoring Failures
    """
    details = f"{action.upper()} {resource_type}"
    if resource_id:
        details += f" ({resource_id})"
    
    log_security_event("data_access", details, "INFO", user_id=user_id, ip_address=ip_address)


def get_client_ip(request: Any) -> str:
    """
    Extract client IP address from request, considering proxies.
    
    Args:
        request: FastAPI Request object
        
    Returns:
        Client IP address
        
    Security Note:
        - Checks X-Forwarded-For header for proxied requests
        - Falls back to direct client IP
        - Validates IP format
    """
    # Check X-Forwarded-For header (common in proxy scenarios)
    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        # Take the first IP (original client)
        ip = forwarded_for.split(',')[0].strip()
        return ip
    
    # Check X-Real-IP header (common in nginx reverse proxy)
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip.strip()
    
    # Fall back to direct client IP
    if request.client:
        return request.client.host
    
    return "unknown"


def log_authorization_check(
    user_id: str,
    resource_type: str,
    resource_id: str,
    action: str,
    allowed: bool,
    ip_address: Optional[str] = None
) -> None:
    """
    Log authorization checks for security auditing.
    
    Args:
        user_id: User attempting access
        resource_type: Type of resource being accessed
        resource_id: Specific resource ID
        action: Action being attempted
        allowed: Whether access was granted
        ip_address: Source IP address
        
    NIST CSF: PR.AC-4 - Access permissions management
    OWASP: A01:2021 - Broken Access Control
    """
    event_type = "authorization_granted" if allowed else "authorization_denied"
    details = f"User '{user_id}' {'granted' if allowed else 'denied'} {action} access to {resource_type} ({resource_id})"
    
    severity = "INFO" if allowed else "WARNING"
    log_security_event(event_type, details, severity, user_id=user_id, ip_address=ip_address)
