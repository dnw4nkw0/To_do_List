"""
Error Code System
=================
Centralized error code management for robust error handling.
Following NIST CSF guidelines for incident response (RS.AN-1, RS.AN-2)

Error Code Format: ERR-<Category>-<Number>
Categories:
- AUTH: Authentication/Authorization errors (1000-1999)
- TODO: Todo/Task related errors (2000-2999)
- LABEL: Custom label errors (3000-3999)
- SEARCH: Search functionality errors (4000-4999)
- DB: Database errors (5000-5999)
- VAL: Validation errors (6000-6999)
- SYS: System errors (7000-7999)
"""

from enum import Enum
from typing import Dict, Any


class ErrorCode(str, Enum):
    """Enumeration of all error codes in the system"""
    
    # ========== AUTHENTICATION ERRORS (1000-1999) ==========
    AUTH_INVALID_CREDENTIALS = "ERR-AUTH-1001"
    AUTH_TOKEN_EXPIRED = "ERR-AUTH-1002"
    AUTH_TOKEN_INVALID = "ERR-AUTH-1003"
    AUTH_TOKEN_MISSING = "ERR-AUTH-1004"
    AUTH_USER_NOT_FOUND = "ERR-AUTH-1005"
    AUTH_USER_INACTIVE = "ERR-AUTH-1006"
    AUTH_PERMISSION_DENIED = "ERR-AUTH-1007"
    AUTH_USER_ALREADY_EXISTS = "ERR-AUTH-1008"
    
    # ========== TODO/TASK ERRORS (2000-2999) ==========
    TODO_NOT_FOUND = "ERR-TODO-2001"
    TODO_CREATE_FAILED = "ERR-TODO-2002"
    TODO_UPDATE_FAILED = "ERR-TODO-2003"
    TODO_DELETE_FAILED = "ERR-TODO-2004"
    TODO_INVALID_STATUS = "ERR-TODO-2005"
    TODO_INVALID_DATE = "ERR-TODO-2006"
    TODO_TITLE_REQUIRED = "ERR-TODO-2007"
    TODO_TITLE_TOO_LONG = "ERR-TODO-2008"
    TODO_DESC_TOO_LONG = "ERR-TODO-2009"
    TODO_UNAUTHORIZED_ACCESS = "ERR-TODO-2010"
    
    # ========== LABEL ERRORS (3000-3999) ==========
    LABEL_NOT_FOUND = "ERR-LABEL-3001"
    LABEL_CREATE_FAILED = "ERR-LABEL-3002"
    LABEL_UPDATE_FAILED = "ERR-LABEL-3003"
    LABEL_DELETE_FAILED = "ERR-LABEL-3004"
    LABEL_ALREADY_EXISTS = "ERR-LABEL-3005"
    LABEL_NAME_REQUIRED = "ERR-LABEL-3006"
    LABEL_NAME_TOO_LONG = "ERR-LABEL-3007"
    LABEL_INVALID_COLOR = "ERR-LABEL-3008"
    LABEL_IN_USE = "ERR-LABEL-3009"
    LABEL_UNAUTHORIZED_ACCESS = "ERR-LABEL-3010"
    LABEL_MAX_LIMIT_REACHED = "ERR-LABEL-3011"
    
    # ========== SEARCH ERRORS (4000-4999) ==========
    SEARCH_QUERY_EMPTY = "ERR-SEARCH-4001"
    SEARCH_QUERY_TOO_LONG = "ERR-SEARCH-4002"
    SEARCH_INVALID_FILTER = "ERR-SEARCH-4003"
    SEARCH_INVALID_DATE_RANGE = "ERR-SEARCH-4004"
    SEARCH_EXECUTION_FAILED = "ERR-SEARCH-4005"
    SEARCH_TIMEOUT = "ERR-SEARCH-4006"
    
    # ========== DATABASE ERRORS (5000-5999) ==========
    DB_CONNECTION_FAILED = "ERR-DB-5001"
    DB_QUERY_FAILED = "ERR-DB-5002"
    DB_INSERT_FAILED = "ERR-DB-5003"
    DB_UPDATE_FAILED = "ERR-DB-5004"
    DB_DELETE_FAILED = "ERR-DB-5005"
    DB_CONSTRAINT_VIOLATION = "ERR-DB-5006"
    DB_TIMEOUT = "ERR-DB-5007"
    
    # ========== VALIDATION ERRORS (6000-6999) ==========
    VAL_INVALID_INPUT = "ERR-VAL-6001"
    VAL_MISSING_FIELD = "ERR-VAL-6002"
    VAL_INVALID_EMAIL = "ERR-VAL-6003"
    VAL_INVALID_DATE_FORMAT = "ERR-VAL-6004"
    VAL_INVALID_UUID = "ERR-VAL-6005"
    VAL_INVALID_JSON = "ERR-VAL-6006"
    VAL_FIELD_TOO_LONG = "ERR-VAL-6007"
    VAL_FIELD_TOO_SHORT = "ERR-VAL-6008"
    
    # ========== SYSTEM ERRORS (7000-7999) ==========
    SYS_INTERNAL_ERROR = "ERR-SYS-7001"
    SYS_SERVICE_UNAVAILABLE = "ERR-SYS-7002"
    SYS_RATE_LIMIT_EXCEEDED = "ERR-SYS-7003"
    SYS_MAINTENANCE_MODE = "ERR-SYS-7004"
    SYS_INSUFFICIENT_RESOURCES = "ERR-SYS-7005"


# Error messages mapped to error codes
ERROR_MESSAGES: Dict[ErrorCode, str] = {
    # Authentication
    ErrorCode.AUTH_INVALID_CREDENTIALS: "Invalid username or password",
    ErrorCode.AUTH_TOKEN_EXPIRED: "Authentication token has expired",
    ErrorCode.AUTH_TOKEN_INVALID: "Invalid authentication token",
    ErrorCode.AUTH_TOKEN_MISSING: "Authentication token is missing",
    ErrorCode.AUTH_USER_NOT_FOUND: "User not found",
    ErrorCode.AUTH_USER_INACTIVE: "User account is inactive",
    ErrorCode.AUTH_PERMISSION_DENIED: "Permission denied",
    ErrorCode.AUTH_USER_ALREADY_EXISTS: "User already exists",
    
    # Todo/Task
    ErrorCode.TODO_NOT_FOUND: "Task not found",
    ErrorCode.TODO_CREATE_FAILED: "Failed to create task",
    ErrorCode.TODO_UPDATE_FAILED: "Failed to update task",
    ErrorCode.TODO_DELETE_FAILED: "Failed to delete task",
    ErrorCode.TODO_INVALID_STATUS: "Invalid task status",
    ErrorCode.TODO_INVALID_DATE: "Invalid due date",
    ErrorCode.TODO_TITLE_REQUIRED: "Task title is required",
    ErrorCode.TODO_TITLE_TOO_LONG: "Task title exceeds maximum length",
    ErrorCode.TODO_DESC_TOO_LONG: "Task description exceeds maximum length",
    ErrorCode.TODO_UNAUTHORIZED_ACCESS: "Unauthorized access to task",
    
    # Label
    ErrorCode.LABEL_NOT_FOUND: "Label not found",
    ErrorCode.LABEL_CREATE_FAILED: "Failed to create label",
    ErrorCode.LABEL_UPDATE_FAILED: "Failed to update label",
    ErrorCode.LABEL_DELETE_FAILED: "Failed to delete label",
    ErrorCode.LABEL_ALREADY_EXISTS: "Label with this name already exists",
    ErrorCode.LABEL_NAME_REQUIRED: "Label name is required",
    ErrorCode.LABEL_NAME_TOO_LONG: "Label name exceeds maximum length",
    ErrorCode.LABEL_INVALID_COLOR: "Invalid color format",
    ErrorCode.LABEL_IN_USE: "Cannot delete label that is in use",
    ErrorCode.LABEL_UNAUTHORIZED_ACCESS: "Unauthorized access to label",
    ErrorCode.LABEL_MAX_LIMIT_REACHED: "Maximum number of labels reached",
    
    # Search
    ErrorCode.SEARCH_QUERY_EMPTY: "Search query cannot be empty",
    ErrorCode.SEARCH_QUERY_TOO_LONG: "Search query exceeds maximum length",
    ErrorCode.SEARCH_INVALID_FILTER: "Invalid search filter",
    ErrorCode.SEARCH_INVALID_DATE_RANGE: "Invalid date range",
    ErrorCode.SEARCH_EXECUTION_FAILED: "Search execution failed",
    ErrorCode.SEARCH_TIMEOUT: "Search request timed out",
    
    # Database
    ErrorCode.DB_CONNECTION_FAILED: "Database connection failed",
    ErrorCode.DB_QUERY_FAILED: "Database query failed",
    ErrorCode.DB_INSERT_FAILED: "Failed to insert record",
    ErrorCode.DB_UPDATE_FAILED: "Failed to update record",
    ErrorCode.DB_DELETE_FAILED: "Failed to delete record",
    ErrorCode.DB_CONSTRAINT_VIOLATION: "Database constraint violation",
    ErrorCode.DB_TIMEOUT: "Database operation timed out",
    
    # Validation
    ErrorCode.VAL_INVALID_INPUT: "Invalid input provided",
    ErrorCode.VAL_MISSING_FIELD: "Required field is missing",
    ErrorCode.VAL_INVALID_EMAIL: "Invalid email format",
    ErrorCode.VAL_INVALID_DATE_FORMAT: "Invalid date format",
    ErrorCode.VAL_INVALID_UUID: "Invalid UUID format",
    ErrorCode.VAL_INVALID_JSON: "Invalid JSON format",
    ErrorCode.VAL_FIELD_TOO_LONG: "Field exceeds maximum length",
    ErrorCode.VAL_FIELD_TOO_SHORT: "Field is too short",
    
    # System
    ErrorCode.SYS_INTERNAL_ERROR: "Internal server error",
    ErrorCode.SYS_SERVICE_UNAVAILABLE: "Service temporarily unavailable",
    ErrorCode.SYS_RATE_LIMIT_EXCEEDED: "Rate limit exceeded",
    ErrorCode.SYS_MAINTENANCE_MODE: "System is under maintenance",
    ErrorCode.SYS_INSUFFICIENT_RESOURCES: "Insufficient system resources",
}


class AppException(Exception):
    """
    Base exception class for application errors
    Implements structured error handling following NIST guidelines
    """
    
    def __init__(
        self,
        error_code: ErrorCode,
        message: str = None,
        details: Dict[str, Any] = None,
        status_code: int = 400
    ):
        self.error_code = error_code
        self.message = message or ERROR_MESSAGES.get(error_code, "An error occurred")
        self.details = details or {}
        self.status_code = status_code
        super().__init__(self.message)
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert exception to dictionary for API response"""
        return {
            "error_code": self.error_code.value,
            "message": self.message,
            "details": self.details,
            "timestamp": datetime.now().isoformat()
        }


# Convenience exception classes
class AuthenticationError(AppException):
    """Authentication related errors"""
    def __init__(self, error_code: ErrorCode, message: str = None, details: Dict[str, Any] = None):
        super().__init__(error_code, message, details, status_code=401)


class AuthorizationError(AppException):
    """Authorization related errors"""
    def __init__(self, error_code: ErrorCode, message: str = None, details: Dict[str, Any] = None):
        super().__init__(error_code, message, details, status_code=403)


class NotFoundError(AppException):
    """Resource not found errors"""
    def __init__(self, error_code: ErrorCode, message: str = None, details: Dict[str, Any] = None):
        super().__init__(error_code, message, details, status_code=404)


class ValidationError(AppException):
    """Validation errors"""
    def __init__(self, error_code: ErrorCode, message: str = None, details: Dict[str, Any] = None):
        super().__init__(error_code, message, details, status_code=422)


class DatabaseError(AppException):
    """Database operation errors"""
    def __init__(self, error_code: ErrorCode, message: str = None, details: Dict[str, Any] = None):
        super().__init__(error_code, message, details, status_code=500)


class SystemError(AppException):
    """System level errors"""
    def __init__(self, error_code: ErrorCode, message: str = None, details: Dict[str, Any] = None):
        super().__init__(error_code, message, details, status_code=500)


# Import datetime for timestamp
from datetime import datetime

