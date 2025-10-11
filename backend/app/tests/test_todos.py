"""
Tests for Todos Endpoints
=========================
This module contains tests for the todos routes, ensuring that
CRUD operations for todos work correctly.
"""

import pytest
from httpx import AsyncClient

# Mark all tests in this file as async
pytestmark = pytest.mark.asyncio

@pytest.fixture(scope="function")
async def auth_token(client: AsyncClient):
    """
    A fixture to provide an authentication token.
    """
    # Register and log in to get a token
    await client.post("/api/auth/register", json={
        "username": "todotestuser",
        "email": "todo@example.com",
        "full_name": "Todo User",
        "password": "Password123456"
    })
    login_response = await client.post("/api/auth/login", data={
        "username": "todotestuser",
        "password": "Password123456"
    })
    yield login_response.json()["access_token"]

async def test_create_todo_success(client: AsyncClient, auth_token: str):
    """Test successful todo creation."""
    headers = {"Authorization": f"Bearer {auth_token}"}
    response = await client.post("/api/todos", json={
        "title": "Test Todo",
        "description": "This is a test todo."
    }, headers=headers)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Todo"
    assert "id" in data

async def test_get_todos(client: AsyncClient, auth_token: str):
    """Test fetching all todos for a user."""
    headers = {"Authorization": f"Bearer {auth_token}"}
    # Create a todo first
    await client.post("/api/todos", json={"title": "Todo 1"}, headers=headers)
    await client.post("/api/todos", json={"title": "Todo 2"}, headers=headers)

    response = await client.get("/api/todos", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 2

async def test_update_todo(client: AsyncClient, auth_token: str):
    """Test updating a todo."""
    headers = {"Authorization": f"Bearer {auth_token}"}
    create_response = await client.post("/api/todos", json={"title": "Original Title"}, headers=headers)
    todo_id = create_response.json()["id"]

    update_response = await client.put(f"/api/todos/{todo_id}", json={"title": "Updated Title"}, headers=headers)
    assert update_response.status_code == 200
    data = update_response.json()
    assert data["title"] == "Updated Title"

async def test_delete_todo(client: AsyncClient, auth_token: str):
    """Test deleting a todo."""
    headers = {"Authorization": f"Bearer {auth_token}"}
    create_response = await client.post("/api/todos", json={"title": "To Be Deleted"}, headers=headers)
    todo_id = create_response.json()["id"]

    delete_response = await client.delete(f"/api/todos/{todo_id}", headers=headers)
    assert delete_response.status_code == 200
    
    # Verify it's gone
    get_response = await client.get(f"/api/todos/{todo_id}", headers=headers)
    assert get_response.status_code == 404
