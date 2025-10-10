# Development Guide
## To-Do List Application
### Complete Development, Architecture & Implementation Documentation

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Architecture Overview](#architecture-overview)
3. [Backend Development](#backend-development)
4. [Frontend Development](#frontend-development)
5. [Search Functionality](#search-functionality)
6. [Label System](#label-system)
7. [Testing & Debugging](#testing--debugging)
8. [Code Style & Standards](#code-style--standards)
9. [Performance Optimization](#performance-optimization)
10. [Recent Implementations](#recent-implementations)

---

## Quick Start

### Development Environment Setup

**1. Backend (Python/FastAPI):**
```bash
cd backend
source venv/bin/activate
uvicorn app.Main:app --reload --host 0.0.0.0 --port 8000
```

**2. Frontend (Next.js):**
```bash
cd frontend
npm run dev
```

**Development URLs:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs (Swagger): http://localhost:8000/docs
- API Docs (ReDoc): http://localhost:8000/redoc

---

## Architecture Overview

### Tech Stack

**Frontend:**
- Next.js 15.0.3 (React 19.0.0)
- TypeScript
- Tailwind CSS
- Axios for API calls

**Backend:**
- FastAPI 0.115.5
- Python 3.12
- MongoDB (PyMongo)
- JWT Authentication (python-jose)
- Bcrypt (passlib)

### Project Structure

```
To_Do_List/
├── frontend/
│   ├── app/                    # Next.js app directory
│   │   ├── dashboard/          # Dashboard page
│   │   ├── login/              # Login page
│   │   └── register/           # Register page
│   ├── components/
│   │   ├── auth/               # Auth components
│   │   ├── calendar/           # Calendar views
│   │   ├── todo/               # Task components
│   │   ├── label/              # Label manager
│   │   ├── search/             # Search bar
│   │   ├── filters/            # Task filters
│   │   └── layout/             # Layout components
│   ├── contexts/               # React contexts
│   ├── hooks/                  # Custom hooks
│   ├── lib/
│   │   ├── api/                # API client
│   │   └── utils/              # Utility functions
│   └── types/                  # TypeScript types
└── backend/
    └── app/
        ├── Main.py             # FastAPI application
        ├── auth.py             # Authentication
        ├── database.py         # MongoDB connection
        ├── models.py           # Pydantic models
        ├── security_utils.py   # Security utilities
        └── rate_limiter.py     # Rate limiting
```

---

## Backend Development

### API Endpoints

**Authentication:**
```
POST   /api/auth/register  - Register new user
POST   /api/auth/login     - Login user
GET    /api/auth/me        - Get current user
```

**Todos:**
```
GET    /api/todos          - Get all todos
POST   /api/todos          - Create todo
GET    /api/todos/{id}     - Get specific todo
PUT    /api/todos/{id}     - Update todo
DELETE /api/todos/{id}     - Delete todo
GET    /api/todos/stats    - Get user statistics
```

**Calendar:**
```
GET    /api/calendar/14day - Get 14-day calendar view
```

**Labels:**
```
GET    /api/labels         - Get all labels
POST   /api/labels         - Create label
GET    /api/labels/{id}    - Get specific label
PUT    /api/labels/{id}    - Update label
DELETE /api/labels/{id}    - Delete label
```

### Data Models

**Todo Model:**
```python
class TodoBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    priority: TaskPriority = TaskPriority.MEDIUM
    status: TaskStatus = TaskStatus.PENDING
    due_date: Optional[date] = None
    completed: bool = False
    label_ids: Optional[List[str]] = []
    tags: Optional[List[str]] = []
```

**Label Model:**
```python
class LabelBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    color: str = Field(..., pattern="^#[0-9A-Fa-f]{6}$")
    description: Optional[str] = Field(None, max_length=200)
```

### Security Implementation

**Input Sanitization:**
```python
def sanitize_string_input(value: str, max_length: int = 200) -> str:
    """Prevent NoSQL injection"""
    dangerous_chars = {'$': '', '{': '', '}': '', '[': '', ']': ''}
    for char, replacement in dangerous_chars.items():
        value = value.replace(char, replacement)
    return value[:max_length].strip()
```

**Rate Limiting:**
```python
rate_limiter.check_rate_limit(
    identifier=client_ip,
    endpoint_type="login",  # or "register", "api_general", "search"
    is_user=False
)
```

---

## Frontend Development

### Component Hierarchy

```
Dashboard
├── SearchBar (multi-field search)
├── HeaderMenu (add task, labels, logout)
├── ThemeToggle
├── Calendar14Day
│   ├── Day cells (with label dots)
│   └── Label legend
├── ListView
│   ├── SearchBar
│   └── Grouped tasks (with labels)
├── DayView (modal)
│   └── Task list (with labels)
├── AddTaskModal (with label selection)
├── EditTaskModal (with label selection)
└── LabelManager (CRUD for labels)
```

### State Management

**Using React Context:**
- `AuthContext`: User authentication state
- `ThemeContext`: Dark/light mode theme

**Local State:**
- Task data (useState)
- Label data (useState)
- Search query (useState with debounce)
- Filter state (useState)

### Custom Hooks

**useDebounce:**
```typescript
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    
    return () => clearTimeout(handler);
  }, [value, delay]);
  
  return debouncedValue;
}
```

---

## Search Functionality

### Overview

Multi-field search across:
- Task titles
- Task descriptions
- Label names and descriptions
- Due dates
- Task status

### Implementation

**SearchBar Component:**
```typescript
// frontend/components/search/SearchBar.tsx
- Real-time search with 300ms debounce
- XSS protection (HTML entity encoding)
- ReDoS prevention (regex escaping)
- Character limit (100 chars)
- Keyboard shortcuts (⌘K)
```

**Search Logic:**
```typescript
// frontend/lib/utils/search.ts
export const searchTasks = (
  tasks: Todo[],
  query: string,
  labels: Label[]
): Todo[] => {
  // 1. Sanitize and escape regex
  // 2. Search title, description, status
  // 3. Search label names
  // 4. Search due dates
  // 5. Return filtered tasks
};
```

### Security Features

**XSS Prevention:**
```typescript
const sanitizeInput = (input: string): string => {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .substring(0, MAX_SEARCH_LENGTH);
};
```

**ReDoS Prevention:**
```typescript
const escapeRegex = (str: string): string => {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};
```

---

## Label System

### Features

**User-Defined Labels:**
- Custom names and colors
- Multiple labels per task
- Label-based filtering
- Visual dots in calendar
- Label manager UI

### Label Display

**Calendar View:**
```typescript
// Colored dots under task counter
<div className="absolute top-9 right-2 flex flex-col gap-0.5">
  {labels.map(label => (
    <div
      className="w-2.5 h-2.5 rounded-full shadow-sm border border-white/30"
      style={{ backgroundColor: label.color }}
    />
  ))}
</div>
```

**Task Cards:**
```typescript
// Label dots before title
{task.label_ids?.slice(0, 3).map(labelId => (
  <div 
    className="w-3 h-3 rounded-full shadow-sm"
    style={{ backgroundColor: label.color }}
  />
))}
```

### Label Manager

**Features:**
- Create, edit, delete labels
- Live preview of label
- Color picker
- Hex input with validation
- Theme-compliant styling

---

## Testing & Debugging

### Frontend Testing

**Browser DevTools:**
```javascript
// Check for console errors
console.log("Debug info:", data);

// Network tab for API calls
// React DevTools for component state
```

**Responsive Testing:**
- Mobile (320px - 768px)
- Tablet (768px - 1024px)
- Desktop (1024px+)
- Breakpoints tested: sm, md, lg, xl

### Backend Testing

**API Testing (curl):**
```bash
# Register user
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"test","email":"test@example.com","password":"Test123"}'

# Login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=test&password=Test123"

# Create todo (with token)
curl -X POST http://localhost:8000/api/todos \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Task","priority":"high"}'
```

**Pytest:**
```bash
cd backend
pytest -v
```

### Security Testing

**Manual Tests:**
- ✅ XSS attempts (HTML injection)
- ✅ NoSQL injection (MongoDB operators)
- ✅ Authentication bypass
- ✅ Authorization bypass (IDOR)
- ✅ Rate limiting
- ✅ Token manipulation

---

## Code Style & Standards

### Python (PEP 8)

```python
# Imports
from typing import List, Optional
import logging

# Class names: PascalCase
class UserService:
    pass

# Function names: snake_case
def get_user_by_id(user_id: str) -> Optional[User]:
    pass

# Constants: UPPER_SNAKE_CASE
MAX_LOGIN_ATTEMPTS = 5

# Type hints always
def process_data(items: List[str], timeout: int = 30) -> bool:
    pass
```

### TypeScript

```typescript
// Interfaces: PascalCase
interface TaskProps {
  task: Todo;
  onUpdate: (task: Todo) => void;
}

// Functions: camelCase
const handleSubmit = async (data: FormData): Promise<void> => {
  // ...
};

// Constants: UPPER_SNAKE_CASE
const MAX_SEARCH_LENGTH = 100;

// Type safety
const tasks: Todo[] = [];
```

### React Components

```typescript
// Component files: PascalCase.tsx
// SearchBar.tsx, AddTaskModal.tsx

// Props interface
interface SearchBarProps {
  onSearchChange: (query: string) => void;
  placeholder?: string;
}

// Component with proper typing
export default function SearchBar({ 
  onSearchChange, 
  placeholder 
}: SearchBarProps) {
  // ...
}
```

---

## Performance Optimization

### Frontend

**React Optimization:**
```typescript
// useMemo for expensive calculations
const filteredTasks = useMemo(() => {
  return searchTasks(allTasks, searchQuery, labels);
}, [allTasks, searchQuery, labels]);

// useCallback for stable functions
const handleSubmit = useCallback(async (data) => {
  // ...
}, [dependency]);

// Debouncing for search
const debouncedQuery = useDebounce(searchQuery, 300);
```

**Code Splitting:**
```typescript
// Dynamic imports for large components
const LabelManager = dynamic(() => import('@/components/label/LabelManager'));
```

### Backend

**Database Optimization:**
```python
# Indexes for frequent queries
db.todos.create_index([("user_id", 1), ("created_at", -1)])
db.labels.create_index([("user_id", 1), ("name", 1)])

# Projection for specific fields
todos = collection.find(
    {"user_id": user_id},
    {"_id": 1, "title": 1, "status": 1}
)
```

**Caching Strategy:**
```python
# In-memory rate limiter cache
# Automatic cleanup every 10 minutes
# Prevents memory leaks
```

---

## Recent Implementations

### Search Functionality (October 2025)

**Features Added:**
- Multi-field search across titles, descriptions, labels, dates, status
- Real-time filtering with debounce
- Search statistics display
- Keyboard shortcuts (⌘K)
- XSS and ReDoS protection

**Files Modified:**
- `frontend/components/search/SearchBar.tsx` (new)
- `frontend/lib/utils/search.ts` (new)
- `frontend/app/dashboard/page.tsx` (integrated search)
- `frontend/components/calendar/ListView.tsx` (integrated search)

### Label System Enhancement

**Features Added:**
- User-defined custom labels
- Label-colored dots in calendar (under task counter)
- Label manager UI with live preview
- Multi-label support per task
- Label-based task filtering

**Files Modified:**
- `frontend/components/label/LabelManager.tsx` (created)
- `frontend/components/calendar/Calendar14Day.tsx` (label dots)
- `frontend/components/todo/AddTaskModal.tsx` (label selection)
- `frontend/components/todo/EditTaskModal.tsx` (label selection)
- `backend/app/Main.py` (label endpoints)

### Security Enhancements

**Features Added:**
- Rate limiting system (sliding window)
- Comprehensive input sanitization
- Security audit completion (A- rating)
- OWASP Top 10 2021 compliance
- Enhanced security logging

**Files Added:**
- `backend/app/rate_limiter.py` (rate limiting)
- `SECURITY.md` (consolidated security docs)

---

## API Integration

### Making API Calls

**Using API Client:**
```typescript
import { getTodos, createTodo, getLabels } from '@/lib/api/client';

// Get all todos
const todos = await getTodos();

// Create todo with labels
const newTodo = await createTodo({
  title: "New Task",
  description: "Description",
  priority: "high",
  status: "pending",
  label_ids: ["label_id_1", "label_id_2"],
  due_date: "2025-10-15"
});

// Get labels
const labels = await getLabels();
```

### Error Handling

```typescript
try {
  const data = await apiCall();
  // Success handling
} catch (error) {
  if (error.response?.status === 401) {
    // Unauthorized - redirect to login
    router.push('/login');
  } else if (error.response?.status === 429) {
    // Rate limited
    setError('Too many requests. Please wait.');
  } else {
    // General error
    setError('An error occurred. Please try again.');
  }
}
```

---

## Deployment Considerations

### Environment Variables

**Backend (.env):**
```
MONGODB_URI=mongodb://localhost:27017/
DB_NAME=todo_db
SECRET_KEY=your-secret-key-here
CORS_ORIGINS=http://localhost:3000
```

**Frontend (.env.local):**
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### Production Checklist

- [ ] Set strong SECRET_KEY
- [ ] Configure CORS for production domain
- [ ] Enable HTTPS-only
- [ ] Set up MongoDB authentication
- [ ] Configure security headers
- [ ] Set up log aggregation
- [ ] Enable rate limiting
- [ ] Review error messages (no info disclosure)

---

## Best Practices

### Security

1. **Always sanitize user input**
2. **Use parameterized queries**
3. **Validate on both frontend and backend**
4. **Never log sensitive data**
5. **Use HTTPS in production**
6. **Implement rate limiting**
7. **Keep dependencies updated**

### Code Quality

1. **Write type-safe code (TypeScript)**
2. **Use meaningful variable names**
3. **Keep functions small and focused**
4. **Document complex logic**
5. **Handle errors gracefully**
6. **Write tests for critical paths**
7. **Use linters and formatters**

### Performance

1. **Debounce user input**
2. **Memoize expensive calculations**
3. **Use indexes for database queries**
4. **Implement pagination for large lists**
5. **Lazy load heavy components**
6. **Optimize images and assets**
7. **Monitor and profile regularly**

---

## Troubleshooting

### Common Issues

**"CORS error when calling API":**
```python
# Check CORS configuration in backend/app/Main.py
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Update for production
    allow_credentials=True,
)
```

**"MongoDB connection failed":**
```bash
# Ensure MongoDB is running
mongod --dbpath /path/to/data

# Check connection string in .env
MONGODB_URI=mongodb://localhost:27017/
```

**"Rate limit exceeded":**
```python
# Reset rate limits (development only)
from app.rate_limiter import rate_limiter
rate_limiter.reset_limit("127.0.0.1")
```

---

## Contributing

### Development Workflow

1. Create feature branch
2. Make changes
3. Test locally
4. Run linters
5. Commit with meaningful message
6. Create pull request
7. Address review comments
8. Merge to main

### Code Review Checklist

- [ ] Code follows style guide
- [ ] Tests pass
- [ ] No linter errors
- [ ] Documentation updated
- [ ] Security considered
- [ ] Performance acceptable
- [ ] Responsive design verified

---

## Resources

### Documentation
- **API Docs**: http://localhost:8000/docs
- **TypeScript**: https://www.typescriptlang.org/docs/
- **FastAPI**: https://fastapi.tiangolo.com/
- **Next.js**: https://nextjs.org/docs
- **MongoDB**: https://docs.mongodb.com/

### Security
- **OWASP Top 10**: https://owasp.org/www-project-top-ten/
- **NIST CSF**: https://www.nist.gov/cyberframework
- **JWT Best Practices**: https://tools.ietf.org/html/rfc8725

---

*Document Version: 2.0*  
*Last Updated: October 10, 2025*  
*Maintained By: Development Team*
# Component Reference Guide
## To-Do List Application - Complete Component Inventory

**Last Updated:** October 10, 2025  
**NIST CSF Compliance:** All components follow NIST Cybersecurity Framework guidelines  
**Purpose:** Comprehensive directory of all application components with locations and descriptions

---

## Table of Contents

1. [Backend Components](#backend-components)
2. [Frontend Components](#frontend-components)
3. [Shared Utilities](#shared-utilities)
4. [Configuration Files](#configuration-files)
5. [Database Schema](#database-schema)
6. [API Endpoints Reference](#api-endpoints-reference)

---

## Backend Components

### Core Application Files

| File Path | Component | Description | NIST Reference |
|-----------|-----------|-------------|----------------|
| `backend/app/Main.py` | FastAPI Application | Main application entry point. Contains all API endpoints, middleware configuration, CORS settings, and route handlers. Implements comprehensive security logging and rate limiting. | PR.AC-4, PR.DS-2 |
| `backend/app/models.py` | Pydantic Data Models | Defines all data validation models including User, Todo, Label, and authentication models. Ensures type safety and input validation. | PR.DS-1, PR.DS-2 |
| `backend/app/auth.py` | Authentication Module | Handles JWT token creation/validation, password hashing with bcrypt, user authentication, and session management. | PR.AC-1, PR.AC-7 |
| `backend/app/database.py` | Database Connection | MongoDB connection management, collection access, health checks, and index initialization. Implements connection pooling and error handling. | ID.AM-1, PR.DS-1 |
| `backend/app/security_utils.py` | Security Utilities | Input sanitization, SQL injection prevention, XSS prevention, security logging, audit trails, and IP address extraction. | PR.DS-2, DE.CM-1 |
| `backend/app/rate_limiter.py` | Rate Limiting | Sliding window rate limiting implementation with progressive penalties. Prevents brute force attacks and API abuse. | PR.AC-7, DE.AE-2 |
| `backend/app/error_codes.py` | Error Code Definitions | Centralized error code constants for consistent error handling across the application. | RS.CO-3 |

### Database Migration Scripts

| File Path | Component | Description | Purpose |
|-----------|-----------|-------------|---------|
| `backend/migrate_password_updated_at.py` | Password Field Migration | Adds `password_updated_at` field to existing users in MongoDB. Idempotent script safe to run multiple times. | Database schema updates |
| `backend/verify_mongodb_schema.py` | Schema Verification | Displays actual MongoDB schema and validates field presence. Useful for debugging and verification. | Database validation |

### Backend Configuration

| File Path | Component | Description | Purpose |
|-----------|-----------|-------------|---------|
| `backend/requirements.txt` | Python Dependencies | Lists all Python package dependencies with versions. Includes FastAPI, pymongo, bcrypt, pydantic, etc. | Dependency management |
| `backend/.env` | Environment Variables | Stores sensitive configuration (MongoDB URI, JWT secret, etc.). Never committed to git. | Configuration |
| `backend/venv/` | Virtual Environment | Isolated Python environment with all dependencies installed. | Dependency isolation |

---

## Frontend Components

### Page Components

| File Path | Component | Description | Features |
|-----------|-----------|-------------|----------|
| `frontend/app/page.tsx` | Landing Page | Application landing page with navigation to login/register. Clean, modern design with gradient effects. | Homepage routing |
| `frontend/app/login/page.tsx` | Login Page | User login page with form validation and error handling. | User authentication |
| `frontend/app/register/page.tsx` | Register Page | New user registration with password strength validation. | User onboarding |
| `frontend/app/dashboard/page.tsx` | Main Dashboard | Primary application interface with 14-day calendar, task stats, list views, and task management. Central hub for all user interactions. | Task management UI |
| `frontend/app/layout.tsx` | Root Layout | Application root layout with theme provider, auth context, and error boundary. Wraps all pages. | Global layout |

### Authentication Components

| File Path | Component | Description | Features |
|-----------|-----------|-------------|----------|
| `frontend/components/auth/LoginForm.tsx` | Login Form | Interactive login form with username/password inputs, "Forgot Password" link, validation, and loading states. Theme-compliant with gradient effects. | User login, Password reset access |
| `frontend/components/auth/RegisterForm.tsx` | Registration Form | User registration form with real-time validation, password strength indicators, and 12-character minimum enforcement. | User registration |
| `frontend/components/auth/ForgotPasswordModal.tsx` | Password Reset Modal | Three-step password reset flow: request token → enter new password → success confirmation. Handles email validation and token verification. | Password recovery |

### User Management Components

| File Path | Component | Description | Features |
|-----------|-----------|-------------|----------|
| `frontend/components/user/UserProfileModal.tsx` | Profile Modal | Tabbed modal for viewing/editing profile (username, email) and changing password. Displays account creation date, password last updated timestamp, and account status. | Profile management, Password changes |
| `frontend/components/user/WeakPasswordPrompt.tsx` | Password Warning Banner | Dismissible banner that prompts users with passwords < 12 characters to update. Links to profile modal. | Security compliance |

### Task Management Components

| File Path | Component | Description | Features |
|-----------|-----------|-------------|----------|
| `frontend/components/todo/AddTaskModal.tsx` | Add Task Modal | Modal for creating new tasks. Includes title, description, due date, status, priority (legacy), and multi-select label assignment. Real-time validation. | Task creation |
| `frontend/components/todo/EditTaskModal.tsx` | Edit Task Modal | Modal for editing existing tasks. Pre-populated with current values. Supports label updates and tracks changes. | Task editing |

### Calendar Components

| File Path | Component | Description | Features |
|-----------|-----------|-------------|----------|
| `frontend/components/calendar/Calendar14Day.tsx` | 14-Day Calendar View | Displays 14-day scrolling calendar with task counts, label dots per day, clickable days to view tasks. Supports navigation and refresh. | Visual task overview |
| `frontend/components/calendar/DayView.tsx` | Day Detail Modal | Shows all tasks for a selected day. Supports task completion toggle, editing, and deletion. Displays custom label badges. | Daily task management |
| `frontend/components/calendar/ListView.tsx` | List View | Comprehensive list view of all tasks with search, filters, sorting, and custom label display. Grouped by date or status. | Task listing |

### Label Management Components

| File Path | Component | Description | Features |
|-----------|-----------|-------------|----------|
| `frontend/components/label/LabelManager.tsx` | Label Manager | Full CRUD interface for custom labels. Create, edit, delete labels with color picker, name input, and live preview. Theme-compliant with validation. | Label management |

### Layout Components

| File Path | Component | Description | Features |
|-----------|-----------|-------------|----------|
| `frontend/components/layout/ThemeToggle.tsx` | Theme Toggle Button | Switches between light and dark modes. Persists preference to localStorage. Smooth transitions. | Theme management |
| `frontend/components/layout/HeaderMenu.tsx` | Header Menu Dropdown | Consolidated dropdown menu in dashboard header with options: Add Task, Manage Labels, My Profile, Logout. Saves header space. | Navigation |

### UI Components (MagicUI)

| File Path | Component | Description | Features |
|-----------|-----------|-------------|----------|
| `frontend/components/magicui/ripple-button.tsx` | Ripple Button | Interactive button with ripple effect animation on click. Used throughout app for primary actions. | Visual feedback |
| `frontend/components/magicui/shine-border.tsx` | Shine Border | Animated border component with gradient shine effect. Used for cards and modals. | Visual enhancement |
| `frontend/components/magicui/terminal.tsx` | Terminal Display | Terminal-style code display component. | Code display |
| `frontend/components/magicui/text-highlighter.tsx` | Text Highlighter | Animated text highlighting component with gradient effects. | Visual enhancement |

### Filtering & Search Components

| File Path | Component | Description | Features |
|-----------|-----------|-------------|----------|
| `frontend/components/filters/TaskFilters.tsx` | Task Filters | Advanced filtering UI with multi-label selection, sort options (date, title), and show/hide completed toggle. Visual indicator for active filters. | Task filtering |
| `frontend/components/search/SearchBar.tsx` | Search Bar | Debounced search input with real-time validation, character counter, and keyboard shortcuts (Ctrl+K). Sanitizes input to prevent XSS. | Task searching |

### Error Handling Components

| File Path | Component | Description | Features |
|-----------|-----------|-------------|----------|
| `frontend/components/ui/ErrorDialog.tsx` | Error Dialog Modal | Centralized error display modal with title, message, solution, and retry button. Theme-compliant with accessibility features. | Error handling |
| `frontend/components/errors/ErrorBoundary.tsx` | React Error Boundary | Catches React errors and displays fallback UI. Prevents app crashes. Shows stack trace in development mode. | Error recovery |
| `frontend/components/ui/button.tsx` | Base Button | Base button component with variants and sizes. | UI primitive |

---

## Shared Utilities

### Frontend Utilities

| File Path | Component | Description | Purpose |
|-----------|-----------|-------------|---------|
| `frontend/lib/api/client.ts` | API Client | Axios-based API client with authentication, request/response interceptors, error handling, and all API endpoint functions. Centralized backend communication. | Backend communication |
| `frontend/lib/utils/colors.ts` | Color Utilities | Color scheme definitions for task status and label display. Theme-aware color management. | Visual consistency |
| `frontend/lib/utils/dates.ts` | Date Utilities | Date formatting, parsing, and manipulation functions. Handles timezone conversions and relative time display. | Date handling |
| `frontend/lib/utils/validation.ts` | Validation Utilities | Comprehensive input validation functions: email, username, password (12+ chars), task title, label name, color hex codes. | Input validation |
| `frontend/lib/utils/search.ts` | Search Utilities | Multi-field search implementation, query sanitization (XSS/ReDoS prevention), and search statistics calculation. | Search functionality |
| `frontend/lib/utils/errorMessages.ts` | Error Messages | Centralized error message definitions with titles, descriptions, and solutions. Maps error codes to user-friendly messages. | Error handling |
| `frontend/lib/utils/retry.ts` | Retry Logic | Network request retry with exponential backoff. Handles transient failures gracefully. | Network resilience |
| `frontend/lib/utils.ts` | General Utilities | General utility functions including class name merging (cn). | Helper functions |

### Frontend Contexts

| File Path | Component | Description | Purpose |
|-----------|-----------|-------------|---------|
| `frontend/contexts/AuthContext.tsx` | Authentication Context | Global authentication state management. Provides login, logout, user data, and authentication status. Handles token persistence and refresh. | Auth state |
| `frontend/contexts/ThemeContext.tsx` | Theme Context | Global theme state management. Handles light/dark mode toggle and persistence. | Theme state |

### Frontend Hooks

| File Path | Component | Description | Purpose |
|-----------|-----------|-------------|---------|
| `frontend/hooks/useDebounce.ts` | Debounce Hook | Custom React hook for debouncing values. Used for search input optimization. | Performance |
| `frontend/hooks/useErrorDialog.ts` | Error Dialog Hook | Custom hook for simplified ErrorDialog usage. Provides showError function and component. | Error handling |

### Frontend Types

| File Path | Component | Description | Purpose |
|-----------|-----------|-------------|---------|
| `frontend/types/index.ts` | TypeScript Definitions | All TypeScript interfaces and types: User, Todo, Label, Auth, Calendar, Stats, Filters, Errors. Ensures type safety. | Type definitions |

---

## Configuration Files

### Backend Configuration

| File Path | Purpose | Description |
|-----------|---------|-------------|
| `backend/requirements.txt` | Dependencies | Python package dependencies |
| `backend/.env` | Environment | Sensitive configuration (not in git) |
| `backend/venv/pyvenv.cfg` | Virtual Env Config | Python virtual environment settings |

### Frontend Configuration

| File Path | Purpose | Description |
|-----------|---------|-------------|
| `frontend/package.json` | Dependencies & Scripts | NPM dependencies and run scripts |
| `frontend/package-lock.json` | Dependency Lock | Exact dependency versions |
| `frontend/tsconfig.json` | TypeScript Config | TypeScript compiler configuration |
| `frontend/next.config.ts` | Next.js Config | Next.js framework configuration |
| `frontend/postcss.config.mjs` | PostCSS Config | CSS post-processing configuration |
| `frontend/tailwind.config.ts` | Tailwind Config | Tailwind CSS configuration |
| `frontend/components.json` | shadcn/ui Config | shadcn/ui component configuration |
| `frontend/.env.local` | Environment | Local environment variables |
| `frontend/next-env.d.ts` | Next.js Types | Next.js TypeScript definitions |

### Root Configuration

| File Path | Purpose | Description |
|-----------|---------|-------------|
| `.gitignore` | Git Exclusions | Files to exclude from version control |
| `start.sh` | Startup Script | Unified script to start both backend and frontend |

---

## Database Schema

### MongoDB Collections

#### **Users Collection** (`users`)

| Field | Type | Description | Indexed | Unique |
|-------|------|-------------|---------|--------|
| `_id` | ObjectId | Primary key | Yes | Yes |
| `username` | String | Unique username (3-50 chars) | Yes | Yes |
| `email` | String | Email address | Yes | Yes |
| `full_name` | String | User's full name (optional) | No | No |
| `hashed_password` | String | Bcrypt hashed password (12 rounds) | No | No |
| `created_at` | DateTime | Account creation timestamp | No | No |
| `is_active` | Boolean | Account active status | Yes | No |
| `last_login` | DateTime | Last login timestamp (optional) | No | No |
| `password_updated_at` | DateTime | Last password update timestamp | Yes | No |
| `password_needs_update` | Boolean | Flag for weak passwords (optional) | No | No |

**Indexes:**
- `_id_` (Primary)
- `username_unique_idx` (Unique)
- `email_unique_idx` (Unique)
- `is_active_idx`
- `password_updated_at_1`

**NIST Compliance:** PR.AC-1 (Identity management), PR.DS-1 (Data protection)

---

#### **Todos Collection** (`todos`)

| Field | Type | Description | Indexed | Unique |
|-------|------|-------------|---------|--------|
| `_id` | ObjectId | Primary key | Yes | Yes |
| `user_id` | ObjectId | Reference to user | Yes | No |
| `title` | String | Task title (1-200 chars) | No | No |
| `description` | String | Task description (optional, max 1000) | No | No |
| `completed` | Boolean | Completion status | Yes | No |
| `label_ids` | Array[String] | Custom label IDs | No | No |
| `priority` | String | Legacy priority (low/medium/high/urgent) | No | No |
| `status` | String | Status (pending/in_progress/completed) | No | No |
| `due_date` | Date | Due date (optional) | Yes | No |
| `tags` | Array[String] | Legacy tags (optional) | No | No |
| `created_at` | DateTime | Creation timestamp | Yes | No |
| `updated_at` | DateTime | Last update timestamp | No | No |

**Indexes:**
- `_id_` (Primary)
- `user_id_idx`
- `completed_idx`
- `due_date_idx`
- `created_at_idx`
- `compound_user_completed_idx` (user_id + completed)

**NIST Compliance:** PR.AC-4 (Access control), PR.DS-2 (Data integrity)

---

#### **Labels Collection** (`labels`)

| Field | Type | Description | Indexed | Unique |
|-------|------|-------------|---------|--------|
| `_id` | ObjectId | Primary key | Yes | Yes |
| `user_id` | ObjectId | Reference to user | Yes | No |
| `name` | String | Label name (1-50 chars, alphanumeric) | No | No |
| `color` | String | Hex color code (e.g., #FF5733) | No | No |
| `description` | String | Label description (optional, max 200) | No | No |
| `created_at` | DateTime | Creation timestamp | No | No |
| `updated_at` | DateTime | Last update timestamp | No | No |

**Indexes:**
- `_id_` (Primary)
- `label_user_id_idx`
- `user_label_name_idx` (user_id + name compound)

**NIST Compliance:** ID.AM-5 (Resource categorization)

---

## API Endpoints Reference

### Authentication Endpoints

| Method | Endpoint | Description | Auth Required | NIST Reference |
|--------|----------|-------------|---------------|----------------|
| POST | `/api/auth/register` | Register new user account | No | PR.AC-1 |
| POST | `/api/auth/login` | User login (returns JWT) | No | PR.AC-7 |
| GET | `/api/auth/me` | Get current user profile | Yes | PR.AC-4 |
| PUT | `/api/auth/me` | Update user profile | Yes | PR.AC-4 |
| PUT | `/api/auth/password` | Change password | Yes | PR.AC-1 |
| POST | `/api/auth/forgot-password` | Request password reset | No | PR.AC-1 |
| POST | `/api/auth/reset-password` | Reset password with token | No | PR.AC-1 |
| GET | `/api/auth/password-check` | Check password requirements | Yes | PR.AC-1 |
| POST | `/api/auth/password-strength` | Check password strength | No | PR.AC-1 |

### Todo/Task Endpoints

| Method | Endpoint | Description | Auth Required | NIST Reference |
|--------|----------|-------------|---------------|----------------|
| POST | `/api/todos` | Create new task | Yes | PR.AC-4 |
| GET | `/api/todos` | Get all user's tasks | Yes | PR.AC-4 |
| GET | `/api/todos/{id}` | Get specific task | Yes | PR.AC-4 |
| PUT | `/api/todos/{id}` | Update task | Yes | PR.AC-4 |
| DELETE | `/api/todos/{id}` | Delete task | Yes | PR.AC-4 |
| GET | `/api/todos/stats` | Get task statistics | Yes | ID.AM-5 |
| GET | `/api/todos/calendar/{start_date}` | Get calendar data (14 days) | Yes | ID.AM-5 |

### Label Endpoints

| Method | Endpoint | Description | Auth Required | NIST Reference |
|--------|----------|-------------|---------------|----------------|
| POST | `/api/labels` | Create new label | Yes | PR.AC-4 |
| GET | `/api/labels` | Get all user's labels | Yes | PR.AC-4 |
| GET | `/api/labels/{id}` | Get specific label | Yes | PR.AC-4 |
| PUT | `/api/labels/{id}` | Update label | Yes | PR.AC-4 |
| DELETE | `/api/labels/{id}` | Delete label | Yes | PR.AC-4 |

### System Endpoints

| Method | Endpoint | Description | Auth Required | NIST Reference |
|--------|----------|-------------|---------------|----------------|
| GET | `/` | API root/welcome | No | N/A |
| GET | `/health` | Health check | No | DE.CM-1 |
| GET | `/docs` | Swagger API documentation | No | N/A |
| GET | `/redoc` | ReDoc API documentation | No | N/A |

---

## Security Features & NIST Compliance

### Authentication & Authorization (PR.AC-1, PR.AC-4, PR.AC-7)

| Feature | Implementation | NIST Control |
|---------|----------------|--------------|
| Password Hashing | Bcrypt with 12 rounds | PR.AC-1 |
| JWT Tokens | Signed tokens with expiration | PR.AC-7 |
| Password Requirements | 12+ characters, letters + numbers | PR.AC-1 |
| Password History | `password_updated_at` tracking | PR.AC-1 |
| Session Management | Token-based with automatic expiration | PR.AC-7 |
| Resource Ownership | Verified on every data access | PR.AC-4 |

### Input Validation & Sanitization (PR.DS-2)

| Feature | Implementation | Protection Against |
|---------|----------------|---------------------|
| String Sanitization | Remove special characters, enforce length limits | SQL Injection, NoSQL Injection |
| Email Validation | Regex pattern matching | Invalid data |
| URL Validation | Protocol and domain validation | XSS, SSRF |
| ObjectId Validation | MongoDB ObjectId format check | Invalid references |
| Query Sanitization | Recursive dictionary cleaning | NoSQL Injection |
| ReDoS Prevention | Regex timeout limits | Denial of Service |
| XSS Prevention | HTML entity encoding | Cross-Site Scripting |

### Audit & Logging (DE.CM-1, RS.CO-3)

| Log Type | Information Captured | Purpose |
|----------|---------------------|---------|
| Security Events | User ID, IP, timestamp, event type | Incident detection |
| Authentication | Username, IP, success/failure, reason | Login monitoring |
| Authorization | User ID, resource, action, success | Access tracking |
| Data Access | User ID, resource type/ID, action, IP | Activity audit |
| Suspicious Activity | IP, pattern, severity, details | Threat detection |

### Rate Limiting (DE.AE-2)

| Endpoint Type | Limit | Window | Purpose |
|---------------|-------|--------|---------|
| Login | 5 requests | 15 minutes | Brute force prevention |
| Registration | 3 requests | 60 minutes | Abuse prevention |
| General API | 100 requests | 60 seconds | Resource protection |
| Search | 20 requests | 60 seconds | Performance protection |

### Data Protection (PR.DS-1, PR.DS-2)

| Feature | Implementation | NIST Control |
|---------|----------------|--------------|
| Encryption at Rest | MongoDB encryption | PR.DS-1 |
| Encryption in Transit | HTTPS/TLS | PR.DS-2 |
| Password Storage | Bcrypt hashing (never plaintext) | PR.DS-1 |
| Sensitive Data Exposure | Passwords excluded from API responses | PR.DS-1 |
| Data Validation | Pydantic models with strict typing | PR.DS-2 |

---

## Frontend Routing

| Route | Component | Description | Auth Required |
|-------|-----------|-------------|---------------|
| `/` | Landing Page | Application homepage | No |
| `/login` | Login Page | User login form | No |
| `/register` | Register Page | User registration form | No |
| `/dashboard` | Dashboard | Main application interface | Yes |

**Protected Routes:** All dashboard routes require authentication. Unauthenticated users are redirected to `/login`.

---

## Component Dependencies

### Key Dependencies Flow

```
Root Layout (Error Boundary)
  └─ Theme Provider
      └─ Auth Provider
          └─ Pages
              ├─ Public (/, /login, /register)
              └─ Protected (/dashboard)
                  ├─ Header Menu → Modals
                  ├─ Stats Cards
                  ├─ Calendar View → Day View
                  ├─ List View → Search, Filters
                  └─ Task Modals → Label Selection
```

### Context Providers

1. **ThemeContext** - Wraps entire app, provides theme state
2. **AuthContext** - Wraps entire app, provides authentication state
3. **ErrorBoundary** - Wraps entire app, catches React errors

---

## Code Quality Standards

### Backend Standards

- **Type Hints:** All functions use Python type hints
- **Docstrings:** Google-style docstrings for all functions
- **Error Handling:** Try-catch blocks with specific exception handling
- **Logging:** Comprehensive security and error logging
- **Validation:** Pydantic models for all inputs/outputs
- **NIST Comments:** Security controls referenced in comments

### Frontend Standards

- **TypeScript:** Strict mode enabled, no `any` types without justification
- **Component Documentation:** JSDoc comments for all components
- **Props Validation:** TypeScript interfaces for all props
- **Error Handling:** Try-catch with user-friendly error messages
- **Accessibility:** ARIA labels, keyboard navigation support
- **Theme Compliance:** All components support light/dark modes

---

## Testing Guidelines

### Backend Testing

```bash
cd backend
source venv/bin/activate
python test_api.py
```

**Test Coverage:**
- Authentication flows (login, register, password reset)
- CRUD operations for todos and labels
- Input validation and sanitization
- Rate limiting enforcement
- Error handling

### Frontend Testing

```bash
cd frontend
npm run build
npm run start
```

**Manual Testing Checklist:**
- [ ] User registration with strong password
- [ ] User login and logout
- [ ] Password reset flow
- [ ] Profile updates
- [ ] Task CRUD operations
- [ ] Label CRUD operations
- [ ] Search functionality
- [ ] Filter functionality
- [ ] Calendar navigation
- [ ] Theme switching
- [ ] Responsive design (mobile, tablet, desktop)

---

## Performance Considerations

### Backend Optimizations

- **Database Indexes:** Strategic indexes on frequently queried fields
- **Connection Pooling:** MongoDB connection reuse
- **Rate Limiting:** Prevents resource exhaustion
- **Query Optimization:** Projection to return only needed fields
- **Pagination:** Large datasets paginated

### Frontend Optimizations

- **Code Splitting:** Next.js automatic code splitting
- **Debouncing:** Search input debounced (300ms)
- **Memoization:** React.memo, useMemo, useCallback used strategically
- **Lazy Loading:** Components loaded on demand
- **Image Optimization:** Next.js Image component used

---

## Deployment Checklist

### Backend Deployment

- [ ] Environment variables configured
- [ ] MongoDB connection string secured
- [ ] JWT secret rotated
- [ ] CORS origins restricted
- [ ] HTTPS/TLS enabled
- [ ] Rate limiting configured
- [ ] Logging configured
- [ ] Health checks enabled
- [ ] Database indexes created
- [ ] Database migrations run

### Frontend Deployment

- [ ] Environment variables set
- [ ] API endpoint URLs updated
- [ ] Build optimized for production
- [ ] Error tracking configured
- [ ] Analytics configured
- [ ] Service worker configured (if applicable)
- [ ] HTTPS/TLS enabled
- [ ] CDN configured

---

## Maintenance & Monitoring

### Regular Tasks

- **Daily:** Monitor error logs, check system health
- **Weekly:** Review security logs, check for anomalies
- **Monthly:** Update dependencies, security patches
- **Quarterly:** Security audit, penetration testing
- **Yearly:** NIST compliance review, disaster recovery drill

### Monitoring Metrics

- API response times
- Error rates
- Authentication success/failure rates
- Database query performance
- Rate limit violations
- User activity patterns

---

## Troubleshooting Guide

### Common Issues

| Issue | Symptoms | Solution |
|-------|----------|----------|
| Database Connection | "Failed to connect" errors | Check MongoDB is running, verify connection string |
| Authentication Failures | "Invalid credentials" | Check JWT secret consistency, verify password hash |
| CORS Errors | Browser console errors | Verify CORS origins in Main.py |
| Rate Limit Exceeded | 429 status codes | Adjust rate limits or wait for window reset |
| Theme Not Persisting | Theme resets on reload | Check localStorage accessibility |
| Labels Not Showing | Empty label list | Verify database migration ran, check API response |

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 2.0.0 | 2025-10-10 | Added password_updated_at field, forgot password flow, user profile management, comprehensive documentation |
| 1.5.0 | 2025-10-09 | Added custom labels, deprecated fixed priorities, enhanced search, added filters |
| 1.0.0 | 2025-10-08 | Initial release with core task management, calendar view, authentication |

---

## Contributing Guidelines

### Code Contributions

1. Follow existing code style and patterns
2. Add comprehensive comments and documentation
3. Include NIST compliance references for security features
4. Test thoroughly before submitting
5. Update this component reference guide for new components

### Documentation Contributions

1. Keep component descriptions concise but complete
2. Include code examples where helpful
3. Reference NIST controls where applicable
4. Maintain table formatting consistency

---

## Support & Resources

- **API Documentation:** http://localhost:8000/docs
- **NIST CSF Framework:** https://www.nist.gov/cyberframework
- **FastAPI Docs:** https://fastapi.tiangolo.com/
- **Next.js Docs:** https://nextjs.org/docs
- **MongoDB Docs:** https://docs.mongodb.com/

---

**End of Component Reference Guide**

