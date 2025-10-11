# Backend Test Suite

## Overview

Comprehensive test suite for the To-Do List API using pytest.

## Test Structure

```
tests/
├── conftest.py           # Shared fixtures and configuration
├── test_auth.py         # Authentication endpoints
├── test_todos.py        # Todo CRUD operations
└── test_other_routes.py # Calendar, stats, health checks
```

## Running Tests

### Run All Tests
```bash
cd backend
source venv/bin/activate
python run_tests.py
```

### Run Specific Test File
```bash
pytest app/tests/test_auth.py -v
```

### Run Specific Test
```bash
pytest app/tests/test_auth.py::test_register_user -v
```

### Run with Coverage
```bash
pytest --cov=app --cov-report=html app/tests/
```

## Test Coverage

- **Authentication**: Registration, login, JWT validation
- **Todos**: CRUD operations, filtering, completion
- **Calendar**: 14-day view, day tasks
- **Stats**: User statistics calculation
- **Security**: Authorization, rate limiting
- **Health**: System health checks

## Writing Tests

### Example Test
```python
import pytest
from fastapi.testclient import TestClient

def test_create_todo(client, auth_headers):
    response = client.post(
        "/api/todos",
        headers=auth_headers,
        json={
            "title": "Test Task",
            "description": "Test description"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Task"
    assert "id" in data
```

## Fixtures

Available fixtures from `conftest.py`:
- `client`: FastAPI test client
- `test_user`: Creates test user and returns credentials
- `auth_headers`: Returns authentication headers with JWT token
- `test_todo`: Creates test todo for authenticated user

## Best Practices

1. **Isolation**: Each test should be independent
2. **Cleanup**: Use fixtures to clean up test data
3. **Assertions**: Use specific assertions, not just status codes
4. **Coverage**: Aim for >80% code coverage
5. **Speed**: Keep tests fast (<1s per test when possible)

## CI/CD Integration

Tests automatically run on:
- Pull requests
- Commits to main branch
- Before deployment

## Troubleshooting

**"Database connection failed"**
- Ensure MongoDB is running
- Check MONGODB_URI in .env

**"JWT token invalid"**
- SECRET_KEY must be set in .env
- Token may have expired

**"Test user already exists"**
- Tests should clean up after themselves
- Check conftest.py fixture cleanup

## Test Data

Test data is automatically created and cleaned up by fixtures. Do not use production data in tests.

