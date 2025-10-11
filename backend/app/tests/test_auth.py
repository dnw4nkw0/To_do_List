"""
Tests for Authentication Endpoints
==================================
This module contains tests for the authentication routes, ensuring that
user registration, login, and other auth-related functions work correctly.
"""

import pytest
from httpx import AsyncClient

# Mark all tests in this file as async
pytestmark = pytest.mark.asyncio

async def test_register_user_success(client: AsyncClient, test_db):
    """Test successful user registration."""
    response = await client.post("/api/auth/register", json={
        "username": "testuser",
        "email": "test@example.com",
        "full_name": "Test User",
        "password": "Password123456"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["username"] == "testuser"
    assert data["email"] == "test@example.com"
    assert "id" in data
    
    # Verify user is in the database
    user = test_db.users.find_one({"username": "testuser"})
    assert user is not None

async def test_register_user_duplicate_username(client: AsyncClient):
    """Test registration with a duplicate username."""
    # First registration
    await client.post("/api/auth/register", json={
        "username": "duplicateuser",
        "email": "test1@example.com",
        "full_name": "Test User",
        "password": "Password123456"
    })
    
    # Second registration with same username
    response = await client.post("/api/auth/register", json={
        "username": "duplicateuser",
        "email": "test2@example.com",
        "full_name": "Another User",
        "password": "Password456789"
    })
    
    assert response.status_code == 400
    response_json = response.json()
    # API returns error message in "error" or "detail" key
    error_msg = response_json.get("error") or response_json.get("detail", "")
    assert "Username already registered" in error_msg

async def test_login_success(client: AsyncClient):
    """Test successful user login."""
    # Register a user first
    await client.post("/api/auth/register", json={
        "username": "loginuser",
        "email": "login@example.com",
        "full_name": "Login User",
        "password": "Password123456"
    })

    # Attempt to log in
    response = await client.post("/api/auth/login", data={
        "username": "loginuser",
        "password": "Password123456"
    })
    
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"

async def test_get_current_user(client: AsyncClient):
    """Test fetching the current user's profile."""
    # Register and log in to get a token
    await client.post("/api/auth/register", json={
        "username": "me_user",
        "email": "me@example.com",
        "full_name": "Me User",
        "password": "Password123456"
    })
    login_response = await client.post("/api/auth/login", data={
        "username": "me_user",
        "password": "Password123456"
    })
    token = login_response.json()["access_token"]

    # Fetch profile
    headers = {"Authorization": f"Bearer {token}"}
    response = await client.get("/api/auth/me", headers=headers)
    
    assert response.status_code == 200
    data = response.json()
    assert data["username"] == "me_user"
    assert data["email"] == "me@example.com"
