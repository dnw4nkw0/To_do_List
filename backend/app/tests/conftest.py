"""
Pytest Configuration and Fixtures
==================================
This file contains shared fixtures for the pytest suite. Fixtures defined
here are automatically available to all tests.
"""

import pytest
from httpx import AsyncClient
from pymongo import MongoClient
import os

# Set test environment BEFORE importing app
os.environ["DATABASE_NAME"] = "todo_db_test"
os.environ["MONGODB_DB_NAME"] = "todo_db_test"
os.environ["RATE_LIMIT_ENABLED"] = "False"  # Disable rate limiting for tests

from app.Main import app
from app.config import get_settings
from app.database import get_database
from app.rate_limiter import rate_limiter

# Use a separate database for testing
TEST_DATABASE_NAME = "todo_db_test"

# Clear and reload settings with test config
get_settings.cache_clear()
settings = get_settings()

@pytest.fixture(scope="function")
async def client():
    """
    A fixture to provide a test client for the FastAPI application.
    Resets rate limiter before each test.
    """
    # Clear rate limiter state
    rate_limiter.ip_buckets.clear()
    rate_limiter.user_buckets.clear()
    
    async with AsyncClient(app=app, base_url="http://test") as ac:
        yield ac

@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    """
    A fixture to set up and tear down the test database.
    This runs once per test session.
    """
    mongo_client = MongoClient(settings.MONGODB_URI)
    db = mongo_client[TEST_DATABASE_NAME]
    
    # Override the get_db dependency to use the test database
    def override_get_db():
        try:
            yield db
        finally:
            pass # Connection is managed by the fixture

    app.dependency_overrides[get_database] = override_get_db

    yield

    # Teardown: drop the test database after tests are complete
    mongo_client.drop_database(TEST_DATABASE_NAME)
    mongo_client.close()

@pytest.fixture(scope="function")
def test_db():
    """
    A fixture to provide a clean database for each test function.
    """
    mongo_client = MongoClient(settings.MONGODB_URI)
    db = mongo_client[TEST_DATABASE_NAME]
    
    # Clean up BEFORE test to ensure clean state
    for collection in db.list_collection_names():
        db[collection].delete_many({})
    
    yield db
    
    # Clean up AFTER test
    for collection in db.list_collection_names():
        db[collection].delete_many({})
    mongo_client.close()
