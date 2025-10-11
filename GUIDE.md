# Complete User & Deployment Guide
## To-Do List Application

---

## Table of Contents

1. [User Guide](#user-guide)
2. [Testing](#testing)
3. [Deployment](#deployment)
4. [Monitoring & Maintenance](#monitoring--maintenance)
5. [Troubleshooting](#troubleshooting)

---

## User Guide

### Getting Started

#### Creating Your Account
1. Navigate to http://localhost:3000/register
2. Fill out registration form:
   - **Username**: 3-30 characters, alphanumeric
   - **Email**: Valid email address
   - **Password**: 12+ characters with uppercase, lowercase, and numbers
3. Real-time password strength indicator shows quality
4. Click "Create Account" → Automatically logged in

#### Logging In
1. Navigate to http://localhost:3000/login
2. Enter username and password
3. Click "Login" → Redirected to dashboard

#### Password Management
- **Change Password**: Menu → My Profile → Password tab
- **Forgot Password**: Login page → "Forgot Password?" link
- **Weak Password Prompt**: App notifies if password < 12 characters

---

### Task Management

#### Creating Tasks
1. Dashboard → Click "+" button (or menu → "Add Task")
2. Fill in task details:
   - **Title** (required): Task name
   - **Description** (optional): Additional details
   - **Due Date** (optional): When it's due
   - **Status**: Pending, In Progress, Completed, or Cancelled
   - **Labels**: Select custom color-coded labels (multi-select)
   - **Priority** (optional): Low, Medium, High, or Urgent
3. Click "Add Task" → Appears immediately

#### Editing Tasks
1. Find task in calendar, day view, or list view
2. Click edit icon (pencil)
3. Modify any field
4. Click "Save Changes" → Updates instantly

#### Completing Tasks
- **Quick Toggle**: Click checkbox next to task
- **In Edit Modal**: Change status to "Completed"
- Completed tasks show with strikethrough styling

#### Deleting Tasks
1. Open task in edit modal
2. Click "Delete" button
3. Confirm deletion → Removed permanently

---

### Label System

#### Why Use Labels?
Labels are the primary way to categorize tasks. They replace fixed priorities with flexible, color-coded categories you create.

#### Creating Labels
1. Menu → "Manage Labels"
2. Click "New Label"
3. Enter:
   - **Name**: Category name (e.g., "Work", "Personal", "Urgent")
   - **Color**: Choose hex code (color picker included)
   - **Description** (optional): What this label means
4. Live preview shows label as you create it
5. Click "Create"

#### Using Labels
- Assign multiple labels to any task
- Labels appear as colored badges on tasks
- See label dots on calendar days
- Filter tasks by labels

---

### Calendar & Views

#### 14-Day Calendar View (Default)
- Shows current day + next 13 days
- **Task Count Badge**: Number shows total tasks per day
- **Label Dots**: Colored dots show label categories
- **Click Day**: Opens detailed task list
- **Navigation**: Previous/Today/Next buttons

#### Day View
- Shows all tasks for specific date
- Quick completion checkbox
- Edit and delete buttons per task
- Sorted by completion status

#### List View
- Shows ALL tasks in scrollable list
- Search bar at top (Ctrl+K shortcut)
- Advanced filters available
- Sort options: Date, Title, Priority

---

### Search & Filtering

#### Search Functionality
1. Open List View
2. Click search bar or press Ctrl+K
3. Type query (searches across):
   - Task titles
   - Descriptions
   - Label names
   - Due dates
   - Status types
4. Results filter in real-time
5. Search statistics displayed

#### Advanced Filtering
1. List View → Click "Filters"
2. **Filter by Labels**: Multi-select
3. **Sort Options**:
   - Newest/Oldest First
   - Due Date (soonest first)
   - Title (A-Z or Z-A)
4. **Show/Hide Completed**: Toggle
5. Active filters show indicator badges
6. Click "Clear Filters" to reset

---

### Profile Management

#### Viewing Profile
1. Menu → "My Profile"
2. View account information:
   - Username and email
   - Account creation date
   - Password last updated
   - Account status

#### Updating Profile
- **Profile Tab**: Update username or email
- **Password Tab**: Change password (requires current password)
- All changes save immediately

---

### Dashboard Statistics

**Stats Overview** (Top of dashboard):
- **Total Tasks**: All tasks created
- **Completed**: Tasks marked complete (with %)
- **Pending**: Not yet started
- **Overdue**: Past due date

**Live Updates**:
Stats refresh automatically when you:
- Create/delete tasks
- Complete tasks
- Change due dates

---

## Testing

### Manual Testing

#### Backend API Testing (Swagger UI)

1. **Start Backend**:
   ```bash
   cd backend && ./start.sh
   ```

2. **Open Swagger**: http://localhost:8000/docs

3. **Test Registration**:
   - Find `POST /api/auth/register`
   - Click "Try it out"
   - Fill request body:
     ```json
     {
       "username": "testuser",
       "email": "test@example.com",
       "password": "SecurePass123!",
       "full_name": "Test User"
     }
     ```
   - Expected: 201 Created

4. **Test Login**:
   - Find `POST /api/auth/login`
   - Fill credentials
   - Expected: 200 OK with JWT token
   - **Copy token**

5. **Authorize Swagger**:
   - Click "Authorize" button
   - Enter: `Bearer <YOUR_TOKEN>`
   - Now all endpoints use your token

6. **Test Protected Endpoints**:
   - Create Todo: `POST /api/todos`
   - Get Todos: `GET /api/todos`
   - Get Calendar: `GET /api/calendar/14-days`

#### Frontend Testing Checklist

**Registration Flow:**
- [ ] Try weak password - should show validation error
- [ ] Try duplicate username - should show error
- [ ] Register with valid data - should succeed
- [ ] Should redirect to dashboard

**Login Flow:**
- [ ] Try wrong password - should show error
- [ ] Login correctly - should redirect to dashboard
- [ ] Should see username in header

**Dashboard:**
- [ ] Calendar displays 14 days
- [ ] Label dots appear on days with tasks
- [ ] Click day opens task list
- [ ] Checkbox marks complete
- [ ] Navigation works

**Responsive Design:**
- [ ] Test mobile viewport (DevTools)
- [ ] Test tablet viewport
- [ ] All layouts adapt properly

### Automated Testing

#### Backend Tests
```bash
cd backend
source venv/bin/activate
python run_tests.py
```

**Tests Performed:**
- ✅ User Registration
- ✅ User Login (JWT)
- ✅ Get Current User
- ✅ CRUD Operations (Create, Read, Update, Delete)
- ✅ Calendar Endpoints
- ✅ Statistics
- ✅ Security (auth required)
- ✅ Health Check

Expected: **100% passing (14/14)**

#### Frontend Tests
```bash
cd frontend
npm run build  # Build test
npm run start  # Production test
```

---

## Deployment

### Pre-Deployment Checklist

- [ ] All tests passing (100%)
- [ ] Environment variables configured
- [ ] Database indexes created
- [ ] Security headers enabled
- [ ] CORS configured for production domain
- [ ] Error logging configured
- [ ] Backup strategy in place
- [ ] SSL certificates ready

### Backend Deployment

#### Option 1: Docker (Recommended)

**Dockerfile:**
```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app/ ./app/
EXPOSE 8000
CMD ["uvicorn", "app.Main:app", "--host", "0.0.0.0", "--port", "8000"]
```

**Build and Run:**
```bash
cd backend
docker build -t todoapp-backend .
docker run -d -p 8000:8000 --env-file .env todoapp-backend
```

#### Option 2: Cloud Deployment (Railway/Render)

**Railway:**
1. Push code to GitHub
2. Connect repository to Railway
3. Add environment variables in dashboard
4. Deploy automatically on push

**Render:**
1. Create new Web Service
2. Connect GitHub repository
3. Build Command: `pip install -r requirements.txt`
4. Start Command: `uvicorn app.Main:app --host 0.0.0.0 --port $PORT`
5. Add environment variables

#### Option 3: VPS (DigitalOcean/AWS)

```bash
# 1. Install dependencies
sudo apt update
sudo apt install python3.12 python3-pip nginx

# 2. Clone and setup
git clone <repo>
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt gunicorn

# 3. Create systemd service
sudo nano /etc/systemd/system/todoapp.service
```

**Systemd Service:**
```ini
[Unit]
Description=Todo App Backend
After=network.target

[Service]
User=ubuntu
WorkingDirectory=/home/ubuntu/backend
Environment="PATH=/home/ubuntu/backend/venv/bin"
ExecStart=/home/ubuntu/backend/venv/bin/gunicorn -w 4 -k uvicorn.workers.UvicornWorker app.Main:app --bind 0.0.0.0:8000

[Install]
WantedBy=multi-user.target
```

**Start Service:**
```bash
sudo systemctl daemon-reload
sudo systemctl start todoapp
sudo systemctl enable todoapp
```

**Nginx Configuration:**
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Frontend Deployment

#### Option 1: Vercel (Recommended)
```bash
npm install -g vercel
cd frontend
vercel
```

#### Option 2: Netlify
```bash
npm install -g netlify-cli
cd frontend
npm run build
netlify deploy --prod
```

#### Option 3: Static Export
```bash
cd frontend
npm run build
npm run export
# Upload 'out' directory to any static hosting
```

### Environment Variables

**Production Backend (.env):**
```bash
MONGODB_URI=mongodb+srv://user:pass@production-cluster.mongodb.net/todo_app
SECRET_KEY=<GENERATE-SECURE-64-CHAR-KEY>
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
DEBUG=False
CORS_ORIGINS=https://your-frontend-domain.com
```

**Production Frontend (.env.local):**
```bash
NEXT_PUBLIC_API_URL=https://your-backend-domain.com
NEXT_PUBLIC_DEBUG=false
```

### Database Preparation

**MongoDB Atlas Production:**

1. **Create Production Cluster**
   - Use M2+ tier (not free)
   - Enable backups
   - Set up monitoring

2. **Security:**
   - Whitelist only production IPs
   - Use strong passwords
   - Enable encryption at rest

3. **Indexes** (Already created by app):
   - users: username, email
   - todos: user_id, due_date, completed
   - labels: user_id, name

4. **Backup Schedule:**
   - Daily automated backups
   - Point-in-time recovery enabled
   - Test restore procedure monthly

---

## Monitoring & Maintenance

### Health Monitoring

**Endpoint Check:**
```bash
# Cron job (every 5 minutes)
*/5 * * * * curl -f https://your-api.com/health || echo "API Down" | mail -s "Alert" admin@example.com
```

**Tools:**
- **Sentry**: Error tracking
- **LogRocket**: User session recording
- **Datadog**: Infrastructure monitoring
- **Grafana**: Custom dashboards

### Logging

**Backend Logging:**
```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

logger = logging.getLogger(__name__)
logger.info(f"User {user_id} created todo {todo_id}")
```

### Database Maintenance

**Regular Tasks:**
- Monitor slow queries
- Review and optimize indexes
- Check database size
- Archive old completed tasks (if needed)

**Weekly Backup Verification:**
1. Download backup
2. Restore to test database
3. Verify data integrity

### Performance Optimization

**Backend:**
- Enable Redis caching for frequent queries
- Use connection pooling (already implemented)
- Enable compression for responses
- CDN for static assets

**Frontend:**
- Code splitting (Next.js handles this)
- Optimize images (WebP, lazy loading)
- Enable gzip/brotli compression
- Service worker for caching

---

## Troubleshooting

### Common Production Issues

#### 1. "502 Bad Gateway"
**Cause:** Backend not running

**Fix:**
```bash
sudo systemctl status todoapp
sudo journalctl -u todoapp -n 50
sudo systemctl restart todoapp
```

#### 2. "CORS Error"
**Cause:** Frontend domain not whitelisted

**Fix:** Update `CORS_ORIGINS` in backend `.env` and restart

#### 3. "Database Connection Timeout"
**Cause:** IP not whitelisted

**Fix:** Check MongoDB Atlas network access settings

#### 4. "Invalid JWT Token"
**Cause:** SECRET_KEY changed or token expired

**Fix:** Users need to login again

#### 5. Slow API Responses
**Cause:** Missing indexes or inefficient queries

**Fix:**
```javascript
// Check slow queries
db.setProfilingLevel(1, { slowms: 100 });
db.system.profile.find().sort({ ts: -1 }).limit(5);
```

### Development Issues

#### Backend: "ModuleNotFoundError"
```bash
cd backend
source venv/bin/activate
pip install -r requirements.txt
```

#### Backend: "MongoDB Connection Failed"
- Check `.env` file
- Verify MongoDB is running
- Check connection string format

#### Backend: "Port 8000 in use"
```bash
lsof -ti:8000 | xargs kill -9
```

#### Frontend: "npm ERR! code ENOENT"
```bash
rm -rf node_modules package-lock.json
npm install
```

#### Frontend: "Cannot connect to backend"
- Verify backend is running: `curl http://localhost:8000/health`
- Check `NEXT_PUBLIC_API_URL` in `.env.local`

#### Frontend: "Port 3000 in use"
```bash
lsof -ti:3000 | xargs kill -9
```

### Load Testing

**Using Apache Bench:**
```bash
ab -n 1000 -c 10 https://your-api.com/health
```

**Expected Performance:**
- Health check: < 50ms
- Simple queries: < 100ms
- Complex queries: < 500ms
- 95th percentile: < 1s

### Rollback Procedure

**Git Rollback:**
```bash
git revert HEAD
git push
# Trigger re-deployment
```

**Docker Rollback:**
```bash
docker ps
docker stop <container-id>
docker run <previous-image-tag>
```

**Database Rollback:**
```bash
mongorestore --uri="mongodb+srv://..." --drop backup/
```

---

## CI/CD

### GitHub Actions Example

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  test-and-deploy:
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
          python run_tests.py
      
      - name: Deploy
        if: success()
        run: |
          # Your deployment script
```

---

## Support

**Need Help?**
- [SETUP.md](SETUP.md) - Configuration help
- [DEVELOPMENT.md](DEVELOPMENT.md) - Development guide
- [SECURITY.md](SECURITY.md) - Security questions
- API Docs: http://localhost:8000/docs

**Performance:**
- Expected: 100+ tasks without slowdown
- Scales to thousands of tasks per user
- Optimized database indexes

---

**Ready for production! 🚀**

*Last Updated: October 2025*

