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
