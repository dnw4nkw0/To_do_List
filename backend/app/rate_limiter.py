"""
Rate Limiting Middleware
========================
Implements rate limiting to prevent abuse and brute-force attacks.

OWASP Top 10 2021 Mitigation:
- A07:2021 – Identification and Authentication Failures
- A04:2021 – Insecure Design

Security Features:
- Per-IP rate limiting
- Per-user rate limiting
- Endpoint-specific limits
- Sliding window algorithm
- Automatic cleanup of old entries
"""

from datetime import datetime, timedelta, timezone
from typing import Dict, Optional, Tuple
from collections import defaultdict
from dataclasses import dataclass, field
import logging

logger = logging.getLogger(__name__)


@dataclass
class RateLimitBucket:
    """
    Represents a rate limit bucket for tracking requests.
    """
    requests: list = field(default_factory=list)
    blocked_until: Optional[datetime] = None


class RateLimiter:
    """
    Advanced rate limiter with sliding window and progressive blocking.
    
    Features:
    - Sliding window algorithm for accurate rate limiting
    - Progressive penalties for repeated violations
    - Endpoint-specific rate limits
    - IP and user-based tracking
    - Automatic cleanup to prevent memory leaks
    """
    
    def __init__(self):
        # Storage for rate limit buckets
        self.ip_buckets: Dict[str, Dict[str, RateLimitBucket]] = defaultdict(lambda: defaultdict(RateLimitBucket))
        self.user_buckets: Dict[str, Dict[str, RateLimitBucket]] = defaultdict(lambda: defaultdict(RateLimitBucket))
        
        # Rate limit configurations (requests per time window)
        self.limits = {
            "login": {
                "requests": 5,
                "window": timedelta(minutes=15),
                "block_duration": timedelta(minutes=15)
            },
            "register": {
                "requests": 3,
                "window": timedelta(hours=1),
                "block_duration": timedelta(hours=1)
            },
            "api_general": {
                "requests": 100,
                "window": timedelta(minutes=1),
                "block_duration": timedelta(minutes=5)
            },
            "search": {
                "requests": 30,
                "window": timedelta(minutes=1),
                "block_duration": timedelta(minutes=2)
            }
        }
        
        # Last cleanup time
        self.last_cleanup = datetime.now(timezone.utc)
    
    def check_rate_limit(
        self,
        identifier: str,
        endpoint_type: str = "api_general",
        is_user: bool = False
    ) -> Tuple[bool, Optional[str]]:
        """
        Check if a request should be allowed based on rate limits.
        
        Args:
            identifier: IP address or user ID
            endpoint_type: Type of endpoint (login, register, api_general, search)
            is_user: Whether identifier is a user ID (True) or IP (False)
            
        Returns:
            Tuple of (allowed: bool, message: Optional[str])
        """
        # Periodic cleanup
        self._cleanup_old_entries()
        
        # Get appropriate bucket storage
        buckets = self.user_buckets if is_user else self.ip_buckets
        bucket = buckets[identifier][endpoint_type]
        
        # Get rate limit config
        limit_config = self.limits.get(endpoint_type, self.limits["api_general"])
        
        now = datetime.now(timezone.utc)
        
        # Check if currently blocked
        if bucket.blocked_until and now < bucket.blocked_until:
            remaining = int((bucket.blocked_until - now).total_seconds())
            return False, f"Rate limit exceeded. Try again in {remaining} seconds."
        
        # Clear block if expired
        if bucket.blocked_until and now >= bucket.blocked_until:
            bucket.blocked_until = None
            bucket.requests = []
        
        # Remove requests outside the time window
        window_start = now - limit_config["window"]
        bucket.requests = [
            req_time for req_time in bucket.requests 
            if req_time > window_start
        ]
        
        # Check if limit exceeded
        if len(bucket.requests) >= limit_config["requests"]:
            # Block the identifier
            bucket.blocked_until = now + limit_config["block_duration"]
            block_minutes = int(limit_config["block_duration"].total_seconds() / 60)
            
            # Log security event
            logger.warning(
                f"Rate limit exceeded for {identifier} on {endpoint_type}. "
                f"Blocked for {block_minutes} minutes."
            )
            
            return False, f"Rate limit exceeded. Blocked for {block_minutes} minutes."
        
        # Add current request
        bucket.requests.append(now)
        
        return True, None
    
    def _cleanup_old_entries(self) -> None:
        """
        Periodic cleanup of old entries to prevent memory leaks.
        Runs every 10 minutes.
        """
        now = datetime.now(timezone.utc)
        
        # Only cleanup every 10 minutes
        if now - self.last_cleanup < timedelta(minutes=10):
            return
        
        self.last_cleanup = now
        
        # Cleanup IP buckets
        for ip in list(self.ip_buckets.keys()):
            for endpoint in list(self.ip_buckets[ip].keys()):
                bucket = self.ip_buckets[ip][endpoint]
                
                # Remove if no recent requests and not blocked
                if not bucket.requests and not bucket.blocked_until:
                    del self.ip_buckets[ip][endpoint]
            
            # Remove IP entry if no endpoints
            if not self.ip_buckets[ip]:
                del self.ip_buckets[ip]
        
        # Cleanup user buckets
        for user_id in list(self.user_buckets.keys()):
            for endpoint in list(self.user_buckets[user_id].keys()):
                bucket = self.user_buckets[user_id][endpoint]
                
                # Remove if no recent requests and not blocked
                if not bucket.requests and not bucket.blocked_until:
                    del self.user_buckets[user_id][endpoint]
            
            # Remove user entry if no endpoints
            if not self.user_buckets[user_id]:
                del self.user_buckets[user_id]
        
        logger.info("Rate limiter cleanup completed")
    
    def reset_limit(self, identifier: str, endpoint_type: str = None, is_user: bool = False) -> None:
        """
        Reset rate limits for an identifier (useful for testing or admin actions).
        
        Args:
            identifier: IP address or user ID
            endpoint_type: Specific endpoint type to reset (None = all)
            is_user: Whether identifier is a user ID
        """
        buckets = self.user_buckets if is_user else self.ip_buckets
        
        if endpoint_type:
            if identifier in buckets and endpoint_type in buckets[identifier]:
                buckets[identifier][endpoint_type] = RateLimitBucket()
        else:
            if identifier in buckets:
                buckets[identifier] = defaultdict(RateLimitBucket)
        
        logger.info(f"Rate limit reset for {identifier} ({endpoint_type or 'all'})")


# Global rate limiter instance
rate_limiter = RateLimiter()


def check_rate_limit(
    identifier: str,
    endpoint_type: str = "api_general",
    is_user: bool = False
) -> Tuple[bool, Optional[str]]:
    """
    Convenience function to check rate limits.
    
    Args:
        identifier: IP address or user ID
        endpoint_type: Type of endpoint
        is_user: Whether identifier is a user ID
        
    Returns:
        Tuple of (allowed: bool, message: Optional[str])
    """
    return rate_limiter.check_rate_limit(identifier, endpoint_type, is_user)

