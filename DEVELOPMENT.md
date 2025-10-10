# Development Guide 👨‍💻

Complete development documentation for the To-Do List Application.

---

## Table of Contents

1. [Development Environment](#development-environment)
2. [Backend Architecture](#backend-architecture)
3. [Frontend Architecture](#frontend-architecture)
4. [API Documentation](#api-documentation)
5. [Data Models](#data-models)
6. [Database Schema](#database-schema)
7. [Authentication Flow](#authentication-flow)
8. [Component Development](#component-development)
9. [Best Practices](#best-practices)
10. [Code Style Guide](#code-style-guide)

---

## Development Environment

### Running in Development Mode

**Backend (with auto-reload):**
```bash
cd backend
source venv/bin/activate
uvicorn app.Main:app --reload --host 0.0.0.0 --port 8000
```

**Frontend (with hot reload):**
```bash
cd frontend
npm run dev
```

### Development URLs
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs (Swagger)**: http://localhost:8000/docs
- **API Docs (ReDoc)**: http://localhost:8000/redoc

### IDE Setup

**Recommended VS Code Extensions:**
- Python (Microsoft)
- Pylance
- ESLint
- Prettier
- Tailwind CSS IntelliSense
- MongoDB for VS Code
- Thunder Client (API testing)

**VS Code Settings:**
```json
{
  "python.linting.enabled": true,
  "python.linting.pylintEnabled": true,
  "editor.formatOnSave": true,
  "python.formatting.provider": "black",
  "[typescript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[typescriptreact]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  }
}
```

---

## Backend Architecture

### Project Structure

```
backend/
├── app/
│   ├── __init__.py           # Package initialization
│   ├── Main.py               # FastAPI application & all endpoints (1000+ lines)
│   ├── auth.py               # JWT authentication logic
│   ├── database.py           # MongoDB connection & operations
│   └── models.py             # Pydantic data models
├── venv/                     # Python virtual environment
├── requirements.txt          # Dependencies
├── run_tests.py             # Automated test suite
└── start.sh                 # Startup script
```

### Key Components

#### 1. Main.py - FastAPI Application

**Purpose**: Central API application with all endpoints

**Structure:**
```python
# Imports and Configuration
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
# ... more imports

# App Initialization
app = FastAPI(
    title="Todo List API",
    description="Production-grade task management API",
    version="1.0.0"
)

# Middleware Configuration
# - CORS for frontend communication
# - Security headers (X-Content-Type-Options, CSP, etc.)

# Authentication Endpoints
# - POST /api/auth/register
# - POST /api/auth/login
# - GET /api/auth/me

# Todo CRUD Endpoints
# - GET /api/todos (with filters: status, priority, tags, due_date)
# - POST /api/todos
# - GET /api/todos/{todo_id}
# - PUT /api/todos/{todo_id}
# - DELETE /api/todos/{todo_id}

# Calendar Endpoints
# - GET /api/calendar/14-days
# - GET /api/calendar/day/{date_param}

# Statistics Endpoint
# - GET /api/stats/summary

# System Endpoints
# - GET / (API info)
# - GET /health (health check)
```

**Key Features:**
- Dependency injection for authentication
- Comprehensive error handling
- Input validation with Pydantic
- Security headers middleware
- CORS configuration
- Query parameter filtering

#### 2. auth.py - Authentication Logic

**Purpose**: JWT token creation, password hashing, user verification

**Functions:**
```python
# Password hashing (bcrypt)
def get_password_hash(password: str) -> str
def verify_password(plain_password: str, hashed_password: str) -> bool

# JWT token management
def create_access_token(data: dict, expires_delta: timedelta = None) -> str

# Authentication dependency
async def get_current_user(token: str = Depends(oauth2_scheme)) -> dict
```

**Security:**
- Bcrypt with 12 rounds (NIST compliant)
- JWT with HS256 algorithm
- Token expiration (configurable)
- Secure password validation

#### 3. database.py - MongoDB Operations

**Purpose**: Database connection and collection management

**Functions:**
```python
# Database initialization
def get_database()  # Returns MongoDB database instance

# Collection getters
def get_todos_collection()  # Returns todos collection
def get_users_collection()  # Returns users collection
```

**Features:**
- Async MongoDB driver (Motor)
- Connection pooling
- Error handling
- Environment-based configuration

#### 4. models.py - Data Models

**Purpose**: Pydantic models for request/response validation

**Models:**
- `UserBase`, `UserCreate`, `UserResponse` - User management
- `Token`, `TokenData` - Authentication
- `TodoCreate`, `TodoUpdate`, `TodoResponse` - Task management
- `CalendarDayResponse`, `CalendarRangeResponse` - Calendar views
- `PriorityEnum`, `StatusEnum` - Task attributes

---

## Frontend Architecture

### Project Structure

```
frontend/
├── app/                       # Next.js App Router
│   ├── layout.tsx            # Root layout with AuthProvider
│   ├── page.tsx              # Home page (redirect)
│   ├── login/page.tsx        # Login page
│   ├── register/page.tsx     # Registration page
│   └── dashboard/page.tsx    # Main dashboard with calendar
│
├── components/               # React components
│   ├── auth/
│   │   ├── LoginForm.tsx     # Login form with validation
│   │   └── RegisterForm.tsx  # Registration form
│   ├── calendar/
│   │   ├── Calendar14Day.tsx # 14-day calendar grid
│   │   └── DayView.tsx       # Expandable day view with tasks
│   ├── layout/               # Layout components (nav, header, etc.)
│   └── todo/                 # Task components (cards, forms, etc.)
│
├── contexts/
│   └── AuthContext.tsx       # Global authentication state
│
├── lib/
│   ├── api/
│   │   └── client.ts         # Axios API client with interceptors
│   └── utils/
│       ├── colors.ts         # Color utilities (priority colors)
│       └── dates.ts          # Date utilities (formatting, parsing)
│
├── types/
│   └── index.ts              # TypeScript type definitions
│
└── public/                   # Static assets
```

### Key Components

#### 1. AuthContext - Global State

**Purpose**: Manage authentication state across the application

**Features:**
```typescript
interface AuthContextType {
  user: User | null;          // Current logged-in user
  login: (credentials) => Promise<void>;
  register: (data) => Promise<void>;
  logout: () => void;
  loading: boolean;           // Initial auth check loading
}
```

**Usage:**
```typescript
import { useAuth } from '@/contexts/AuthContext';

function Component() {
  const { user, login, logout } = useAuth();
  // ... use auth methods
}
```

#### 2. API Client - HTTP Requests

**Purpose**: Centralized API communication with token management

**Features:**
```typescript
// Automatic JWT token attachment
// Automatic token refresh
// Error handling and transformation
// Request/response interceptors

// Example usage:
import apiClient from '@/lib/api/client';

const todos = await apiClient.get('/api/todos');
```

**Methods:**
```typescript
apiClient.get(url, config?)
apiClient.post(url, data, config?)
apiClient.put(url, data, config?)
apiClient.delete(url, config?)
```

#### 3. Calendar14Day - Main Calendar

**Purpose**: Display 14-day calendar grid with task indicators

**Features:**
- 14-day rolling window
- Colored dots for task priorities
- Task count badges
- Click to expand day view
- Navigation (prev/next, today)
- Responsive grid (7x2 desktop, 4x4 tablet, 2x7 mobile)

**Props:**
```typescript
interface Calendar14DayProps {
  onDayClick?: (date: string) => void;
  selectedDate?: string;
}
```

#### 4. DayView - Expanded Day Tasks

**Purpose**: Show all tasks for a specific day

**Features:**
- List all tasks for selected date
- Interactive checkboxes
- Priority color indicators
- Status badges
- Edit/delete actions
- Responsive card layout

---

## API Documentation

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "string (min 3 chars)",
  "email": "string (valid email)",
  "password": "string (min 8 chars, must contain uppercase, lowercase, number, special char)",
  "full_name": "string (optional)"
}

Response: 201 Created
{
  "id": "string",
  "username": "string",
  "email": "string",
  "full_name": "string | null",
  "created_at": "datetime"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/x-www-form-urlencoded

username=string&password=string

Response: 200 OK
{
  "access_token": "string (JWT token)",
  "token_type": "bearer"
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer {token}

Response: 200 OK
{
  "id": "string",
  "username": "string",
  "email": "string",
  "full_name": "string | null"
}
```

### Todo Endpoints

#### Get All Todos
```http
GET /api/todos?status=pending&priority=high&tags=work&due_date_from=2025-01-01&due_date_to=2025-12-31
Authorization: Bearer {token}

Query Parameters (all optional):
- status: pending | in_progress | completed | cancelled
- priority: low | medium | high | urgent
- tags: comma-separated tags
- due_date_from: ISO date string
- due_date_to: ISO date string

Response: 200 OK
[
  {
    "id": "string",
    "user_id": "string",
    "title": "string",
    "description": "string | null",
    "priority": "low | medium | high | urgent",
    "status": "pending | in_progress | completed | cancelled",
    "due_date": "string (ISO date) | null",
    "tags": ["string"],
    "created_at": "datetime",
    "updated_at": "datetime"
  }
]
```

#### Create Todo
```http
POST /api/todos
Authorization: Bearer {token}
Content-Type: application/json

{
  "title": "string (required, max 200 chars)",
  "description": "string (optional, max 2000 chars)",
  "priority": "low | medium | high | urgent (default: medium)",
  "status": "pending | in_progress | completed | cancelled (default: pending)",
  "due_date": "string (ISO date, optional)",
  "tags": ["string"] (optional)
}

Response: 201 Created
{
  "id": "string",
  "user_id": "string",
  "title": "string",
  "description": "string | null",
  "priority": "low | medium | high | urgent",
  "status": "pending | in_progress | completed | cancelled",
  "due_date": "string | null",
  "tags": ["string"],
  "created_at": "datetime",
  "updated_at": "datetime"
}
```

#### Get Single Todo
```http
GET /api/todos/{todo_id}
Authorization: Bearer {token}

Response: 200 OK
{
  "id": "string",
  "user_id": "string",
  "title": "string",
  // ... full todo object
}

Error: 404 Not Found
{
  "detail": "Todo not found"
}
```

#### Update Todo
```http
PUT /api/todos/{todo_id}
Authorization: Bearer {token}
Content-Type: application/json

{
  "title": "string (optional)",
  "description": "string (optional)",
  "priority": "low | medium | high | urgent (optional)",
  "status": "pending | in_progress | completed | cancelled (optional)",
  "due_date": "string (optional)",
  "tags": ["string"] (optional)
}

Response: 200 OK
{
  // Updated todo object
}
```

#### Delete Todo
```http
DELETE /api/todos/{todo_id}
Authorization: Bearer {token}

Response: 200 OK
{
  "message": "Todo deleted successfully"
}
```

### Calendar Endpoints

#### Get 14-Day Calendar
```http
GET /api/calendar/14-days
Authorization: Bearer {token}

Response: 200 OK
{
  "start_date": "2025-10-01",
  "end_date": "2025-10-14",
  "days": [
    {
      "date": "2025-10-01",
      "tasks": [
        {
          "id": "string",
          "title": "string",
          "priority": "high",
          "status": "pending",
          "due_date": "2025-10-01"
        }
      ],
      "task_count": 1
    },
    // ... 13 more days
  ]
}
```

#### Get Day Tasks
```http
GET /api/calendar/day/{date_param}
Authorization: Bearer {token}

Path Parameter:
- date_param: ISO date string (e.g., 2025-10-01)

Response: 200 OK
{
  "date": "2025-10-01",
  "tasks": [
    {
      "id": "string",
      "title": "string",
      "description": "string | null",
      "priority": "high",
      "status": "pending",
      "due_date": "2025-10-01",
      "tags": ["work", "urgent"]
    }
  ],
  "task_count": 1
}
```

### Statistics Endpoint

#### Get User Statistics
```http
GET /api/stats/summary
Authorization: Bearer {token}

Response: 200 OK
{
  "total_tasks": 50,
  "completed_tasks": 30,
  "pending_tasks": 15,
  "in_progress_tasks": 3,
  "cancelled_tasks": 2,
  "completion_rate": 60.0,
  "tasks_by_priority": {
    "low": 10,
    "medium": 20,
    "high": 15,
    "urgent": 5
  },
  "overdue_tasks": 3
}
```

### System Endpoints

#### API Information
```http
GET /

Response: 200 OK
{
  "message": "Todo List API",
  "version": "1.0.0",
  "docs": "/docs"
}
```

#### Health Check
```http
GET /health

Response: 200 OK
{
  "status": "healthy",
  "database": "connected"
}
```

---

## Data Models

### User Model
```typescript
interface User {
  id: string;                    // MongoDB ObjectId
  username: string;              // Unique, min 3 chars
  email: string;                 // Unique, valid email
  full_name?: string;            // Optional display name
  hashed_password: string;       // Bcrypt hash (not returned in API)
  created_at: string;            // ISO datetime
  updated_at: string;            // ISO datetime
}
```

### Todo Model
```typescript
interface Todo {
  id: string;                    // MongoDB ObjectId
  user_id: string;               // Owner's user ID
  title: string;                 // Max 200 chars
  description?: string;          // Max 2000 chars
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  due_date?: string;             // ISO date string
  tags: string[];                // Array of tag strings
  created_at: string;            // ISO datetime
  updated_at: string;            // ISO datetime
}
```

### Calendar Day Model
```typescript
interface CalendarDay {
  date: string;                  // ISO date (YYYY-MM-DD)
  tasks: Todo[];                 // Array of todos for this day
  task_count: number;            // Number of tasks
}
```

---

## Database Schema

### MongoDB Collections

#### users Collection
```javascript
{
  _id: ObjectId("..."),
  username: "johndoe",           // Indexed, unique
  email: "john@example.com",     // Indexed, unique
  hashed_password: "$2b$12$...",
  full_name: "John Doe",
  created_at: ISODate("..."),
  updated_at: ISODate("...")
}
```

**Indexes:**
```javascript
db.users.createIndex({ "username": 1 }, { unique: true });
db.users.createIndex({ "email": 1 }, { unique: true });
```

#### todos Collection
```javascript
{
  _id: ObjectId("..."),
  user_id: ObjectId("..."),      // Indexed
  title: "Complete project",
  description: "Finish the todo app",
  priority: "high",
  status: "in_progress",
  due_date: ISODate("2025-10-15"),  // Indexed
  tags: ["work", "urgent"],      // Indexed
  created_at: ISODate("..."),
  updated_at: ISODate("...")
}
```

**Indexes:**
```javascript
db.todos.createIndex({ "user_id": 1 });
db.todos.createIndex({ "due_date": 1 });
db.todos.createIndex({ "tags": 1 });
db.todos.createIndex({ "user_id": 1, "status": 1 });
db.todos.createIndex({ "user_id": 1, "priority": 1 });
```

---

## Authentication Flow

### Registration Flow
```
1. User submits registration form
   ↓
2. Frontend validates input (client-side)
   ↓
3. POST /api/auth/register
   ↓
4. Backend validates input (Pydantic)
   ↓
5. Check username/email uniqueness
   ↓
6. Hash password with bcrypt
   ↓
7. Save user to MongoDB
   ↓
8. Return user object (without password)
   ↓
9. Frontend redirects to login
```

### Login Flow
```
1. User submits login credentials
   ↓
2. POST /api/auth/login (form-urlencoded)
   ↓
3. Find user by username
   ↓
4. Verify password (bcrypt.verify)
   ↓
5. Create JWT token with user_id
   ↓
6. Return access_token
   ↓
7. Frontend stores token (localStorage)
   ↓
8. Set Authorization header for future requests
   ↓
9. Redirect to dashboard
```

### Protected Request Flow
```
1. User makes request to protected endpoint
   ↓
2. Frontend attaches "Authorization: Bearer {token}"
   ↓
3. Backend extracts token
   ↓
4. Verify and decode JWT
   ↓
5. Extract user_id from token
   ↓
6. Fetch user from database
   ↓
7. Inject user into endpoint (Depends)
   ↓
8. Process request with user context
   ↓
9. Return user-specific data
```

---

## Component Development

### Creating a New Frontend Component

**1. Create Component File:**
```typescript
// frontend/components/todo/TodoCard.tsx
'use client';

import React from 'react';
import { Todo } from '@/types';

interface TodoCardProps {
  todo: Todo;
  onUpdate?: (id: string, data: Partial<Todo>) => void;
  onDelete?: (id: string) => void;
}

export default function TodoCard({ todo, onUpdate, onDelete }: TodoCardProps) {
  return (
    <div className="border rounded-lg p-4 hover:shadow-md transition">
      <h3 className="text-lg font-semibold">{todo.title}</h3>
      {todo.description && (
        <p className="text-gray-600 mt-2">{todo.description}</p>
      )}
      {/* Add more UI elements */}
    </div>
  );
}
```

**2. Add Type Definitions (if needed):**
```typescript
// frontend/types/index.ts
export interface Todo {
  id: string;
  title: string;
  description?: string;
  // ... more fields
}
```

**3. Use Component:**
```typescript
// frontend/app/dashboard/page.tsx
import TodoCard from '@/components/todo/TodoCard';

export default function Dashboard() {
  return (
    <div>
      {todos.map(todo => (
        <TodoCard key={todo.id} todo={todo} />
      ))}
    </div>
  );
}
```

### Creating a New Backend Endpoint

**1. Define Data Model:**
```python
# backend/app/models.py
class MyDataCreate(BaseModel):
    field1: str = Field(..., max_length=100)
    field2: int = Field(ge=0, le=100)
```

**2. Create Endpoint:**
```python
# backend/app/Main.py
@app.post("/api/mydata", response_model=MyDataResponse)
async def create_mydata(
    data: MyDataCreate,
    current_user: dict = Depends(get_current_user)
):
    """
    Create new data entry.
    
    Steps:
    1. Validate input data
    2. Add user_id from authenticated user
    3. Save to database
    4. Return created entry
    """
    collection = get_mydata_collection()
    
    # Create document
    new_doc = {
        **data.dict(),
        "user_id": ObjectId(current_user["id"]),
        "created_at": datetime.utcnow()
    }
    
    # Insert
    result = await collection.insert_one(new_doc)
    
    # Return
    created = await collection.find_one({"_id": result.inserted_id})
    created["id"] = str(created["_id"])
    
    return created
```

---

## Best Practices

### Backend

1. **Always validate input with Pydantic models**
2. **Use dependency injection for common logic (auth, db)**
3. **Handle errors gracefully with HTTPException**
4. **Add comprehensive docstrings to every function**
5. **Use async/await for database operations**
6. **Never log sensitive data (passwords, tokens)**
7. **Use environment variables for configuration**
8. **Implement proper CORS for production**

### Frontend

1. **Use TypeScript for type safety**
2. **Handle loading and error states**
3. **Show user feedback (toasts, alerts)**
4. **Implement proper form validation**
5. **Use React hooks correctly (useEffect dependencies)**
6. **Keep components small and focused**
7. **Extract reusable logic into custom hooks**
8. **Use Tailwind utilities, avoid custom CSS**
9. **Implement proper error boundaries**
10. **Use environment variables for API URLs**

---

## Code Style Guide

### Python (Backend)

```python
# Imports: standard library, third party, local
from datetime import datetime
from fastapi import FastAPI
from app.models import Todo

# Function naming: snake_case
async def get_user_todos(user_id: str):
    """
    Get all todos for a user.
    
    Args:
        user_id: User's MongoDB ObjectId as string
        
    Returns:
        List of todo dictionaries
        
    Raises:
        HTTPException: If user not found
    """
    pass

# Constants: UPPER_CASE
MAX_TODOS_PER_USER = 1000

# Classes: PascalCase
class TodoService:
    pass
```

### TypeScript (Frontend)

```typescript
// Imports: external, internal, types
import React from 'react';
import apiClient from '@/lib/api/client';
import { Todo, User } from '@/types';

// Function naming: camelCase
async function fetchTodos(): Promise<Todo[]> {
  // Function logic
}

// Component naming: PascalCase
export default function TodoList() {
  return <div>...</div>;
}

// Constants: UPPER_SNAKE_CASE
const API_TIMEOUT = 5000;

// Interfaces: PascalCase
interface TodoListProps {
  onSelect?: (todo: Todo) => void;
}
```

---

## Next Steps

- Review [DEPLOYMENT.md](DEPLOYMENT.md) for testing and deployment
- Check [SECURITY.md](SECURITY.md) for security best practices
- Explore API at http://localhost:8000/docs

---

**Happy coding! 🚀**

