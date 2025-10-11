# Testing Documentation

## Overview

Comprehensive testing strategy for the To-Do List application.

## Backend Testing

### Test Suite
Located in `backend/app/tests/`

**Coverage:**
- Authentication (JWT, password hashing)
- CRUD operations (todos, labels)
- Calendar endpoints
- Statistics calculation
- Security (authorization, rate limiting)
- Health checks

### Running Backend Tests

```bash
cd backend
source venv/bin/activate

# Run all tests
python run_tests.py

# Run with pytest directly
pytest app/tests/ -v

# Run specific test file
pytest app/tests/test_auth.py -v

# Run with coverage
pytest --cov=app --cov-report=html app/tests/
```

### Test Structure

```python
# Example test
def test_create_todo(client, auth_headers):
    response = client.post(
        "/api/todos",
        headers=auth_headers,
        json={"title": "Test Task"}
    )
    assert response.status_code == 201
    assert response.json()["title"] == "Test Task"
```

## Frontend Testing

### Manual Testing Checklist

**Authentication:**
- [ ] User registration with validation
- [ ] Login with correct/incorrect credentials
- [ ] Password reset flow
- [ ] JWT token persistence

**Task Management:**
- [ ] Create task with all fields
- [ ] Edit task
- [ ] Delete task
- [ ] Toggle completion
- [ ] Assign labels

**Calendar:**
- [ ] 14-day view renders correctly
- [ ] Day click opens task list
- [ ] Navigation (prev/next/today)
- [ ] Label dots display

**Search & Filter:**
- [ ] Multi-field search works
- [ ] Label filtering
- [ ] Status filtering
- [ ] Sort options

**UI/UX:**
- [ ] Theme toggle (light/dark)
- [ ] Responsive design (mobile/tablet/desktop)
- [ ] Error messages display
- [ ] Loading states show

### Component Testing (Future)

```typescript
// Example with React Testing Library
import { render, screen, fireEvent } from '@testing-library/react';
import TaskCard from '@/components/shared/TaskCard';

test('renders task card', () => {
  const task = {
    id: '1',
    title: 'Test Task',
    completed: false
  };
  
  render(<TaskCard task={task} labels={[]} />);
  expect(screen.getByText('Test Task')).toBeInTheDocument();
});
```

## End-to-End Testing

### Manual E2E Flow

1. **User Registration & Login**
   - Register new account
   - Verify email validation
   - Login with credentials
   - Verify JWT token stored

2. **Task Creation & Management**
   - Create multiple tasks
   - Assign labels
   - Set due dates
   - Toggle completion

3. **Calendar Interaction**
   - View 14-day calendar
   - Click specific day
   - Verify task list appears
   - Edit task from calendar

4. **Search & Filter**
   - Search for tasks
   - Apply label filters
   - Sort by different criteria
   - Clear filters

5. **Profile Management**
   - Update username/email
   - Change password
   - Verify weak password prompt

### API Testing (Postman/Insomnia)

**Collection Setup:**
1. Import API docs from `/docs`
2. Set environment variables:
   - `base_url`: http://localhost:8000
   - `token`: (set after login)

**Test Scenarios:**
- Register user
- Login (save token)
- CRUD operations with token
- Test rate limiting
- Test invalid tokens
- Test unauthorized access

## Performance Testing

### Load Testing with Apache Bench

```bash
# Health check endpoint
ab -n 1000 -c 10 http://localhost:8000/health

# Authenticated endpoint (with token)
ab -n 100 -c 5 -H "Authorization: Bearer TOKEN" http://localhost:8000/api/todos
```

### Expected Performance

- Health check: < 50ms
- Simple queries: < 100ms
- Complex queries: < 500ms
- 95th percentile: < 1s

## Security Testing

### Manual Security Tests

**Authentication:**
- [ ] Brute force protection (rate limiting)
- [ ] Invalid JWT tokens rejected
- [ ] Expired tokens rejected
- [ ] Token tampering detected

**Authorization:**
- [ ] Users can't access others' data
- [ ] Resource ownership verified
- [ ] IDOR attempts blocked

**Input Validation:**
- [ ] XSS attempts blocked
- [ ] NoSQL injection prevented
- [ ] Long strings truncated
- [ ] Special characters sanitized

**Rate Limiting:**
- [ ] Login rate limit enforced
- [ ] API rate limit enforced
- [ ] Block duration works
- [ ] Cleanup functions correctly

## Test Data Management

### Test Users

```javascript
// Development test user
{
  "username": "testuser",
  "email": "test@example.com",
  "password": "TestPassword123!"
}
```

### Test Tasks

```javascript
{
  "title": "Test Task",
  "description": "Test description",
  "priority": "medium",
  "status": "pending",
  "due_date": "2025-12-31"
}
```

### Cleanup

Always clean up test data:
```bash
# Backend: Tests use fixtures that auto-cleanup
# Frontend: Manual cleanup after manual tests
```

## CI/CD Integration

### GitHub Actions (Example)

```yaml
name: Test Suite

on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Set up Python
        uses: actions/setup-python@v2
        with:
          python-version: '3.12'
      - name: Install dependencies
        run: |
          cd backend
          pip install -r requirements.txt
      - name: Run tests
        run: |
          cd backend
          pytest app/tests/ -v
```

## Test Metrics

**Target Metrics:**
- Code coverage: > 80%
- Test execution time: < 30s
- Success rate: 100%
- Flaky tests: 0%

**Current Metrics:**
- Backend tests: 14/14 passing (100%)
- Average execution: ~5s
- Code coverage: ~75%

## Troubleshooting

### Common Issues

**"No module named 'app'"**
```bash
# Ensure you're in the backend directory
cd backend
# Activate venv
source venv/bin/activate
```

**"Database connection failed"**
```bash
# Check MongoDB is running
# Verify MONGODB_URI in .env
```

**"Tests passing locally but failing in CI"**
- Check environment variables in CI
- Ensure all dependencies in requirements.txt
- Verify Python version matches

## Best Practices

1. **Write Tests First** (TDD when possible)
2. **Test One Thing** (focused tests)
3. **Use Descriptive Names** (`test_user_cannot_delete_others_task`)
4. **Clean Up After** (fixtures, teardown)
5. **Fast Tests** (mock slow operations)
6. **Reliable Tests** (no flakiness)
7. **Meaningful Assertions** (specific checks)

## Resources

- **pytest Documentation**: https://docs.pytest.org/
- **FastAPI Testing**: https://fastapi.tiangolo.com/tutorial/testing/
- **React Testing Library**: https://testing-library.com/react
- **Testing Best Practices**: https://testingjavascript.com/

---

**Last Updated**: October 2025  
**Maintained By**: Development Team

