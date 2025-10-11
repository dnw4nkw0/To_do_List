"""
Application Configuration
=========================
This module handles the application's configuration management using
Pydantic's BaseSettings. It allows for loading settings from environment
variables, making the application more secure and easier to configure
for different environments (development, testing, production).
"""

from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    """
    Application settings loaded from environment variables.
    
    Security Best Practices:
    - All sensitive values should come from environment variables
    - Never commit .env files to version control
    - Use strong, randomly generated SECRET_KEY in production
    - Rotate keys regularly
    
    NIST CSF: PR.AC-1 - Identity and credentials management
    """
    # Security settings
    SECRET_KEY: str = "your-secret-key-change-this-in-production-use-openssl-rand-hex-32"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 43200  # 30 days

    # Database settings
    MONGODB_URI: str = "mongodb://localhost:27017/"
    MONGODB_DB_NAME: str = "todo_db"

    # CORS settings
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    
    # Trusted hosts (for production)
    ALLOWED_HOSTS: list[str] = ["localhost", "127.0.0.1", "*.yourdomain.com"]

    # Environment
    ENVIRONMENT: str = "development"
    
    # Rate limiting
    RATE_LIMIT_ENABLED: bool = True
    
    # Logging
    LOG_LEVEL: str = "INFO"
    
    # Maximum request size (bytes)
    MAX_REQUEST_SIZE: int = 10_000_000  # 10MB

    @property
    def CORS_ORIGINS(self) -> list[str]:
        """Parse CORS origins from comma-separated string"""
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(',') if origin.strip()]
    
    @property
    def is_production(self) -> bool:
        """Check if running in production"""
        return self.ENVIRONMENT.lower() == "production"
    
    @property
    def is_development(self) -> bool:
        """Check if running in development"""
        return self.ENVIRONMENT.lower() == "development"

    class Config:
        env_file = ".env"
        env_file_encoding = 'utf-8'
        case_sensitive = True

@lru_cache()
def get_settings():
    """
    Returns the application settings.
    The lru_cache decorator ensures that the settings are loaded only once.
    """
    return Settings()
