"""
Tests for Labels, Calendar, and Stats Endpoints
===============================================
This module contains tests for the labels, calendar, and stats routes.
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
        "username": "moretestuser",
        "email": "more@example.com",
        "full_name": "More User",
        "password": "Password123456"
    })
    login_response = await client.post("/api/auth/login", data={
        "username": "moretestuser",
        "password": "Password123456"
    })
    yield login_response.json()["access_token"]

async def test_create_label(client: AsyncClient, auth_token: str):
    """Test creating a new label."""
    headers = {"Authorization": f"Bearer {auth_token}"}
    response = await client.post("/api/labels", json={
        "name": "Work",
        "color": "#FF5733"
    }, headers=headers)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Work"
    assert "id" in data

async def test_get_calendar(client: AsyncClient, auth_token: str):
    """Test the 14-day calendar endpoint."""
    headers = {"Authorization": f"Bearer {auth_token}"}
    response = await client.get("/api/calendar/14-days", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "days" in data
    assert len(data["days"]) == 14

async def test_get_stats(client: AsyncClient, auth_token: str):
    """Test the user statistics endpoint."""
    headers = {"Authorization": f"Bearer {auth_token}"}
    await client.post("/api/todos", json={"title": "Stats Todo"}, headers=headers)
    response = await client.get("/api/stats/summary", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "total_tasks" in data
    assert data["total_tasks"] >= 1
