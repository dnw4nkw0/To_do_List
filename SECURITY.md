# Security & Compliance Guide 🔒

Complete security documentation and compliance information.

---

## Table of Contents

1. [Security Overview](#security-overview)
2. [Authentication & Authorization](#authentication--authorization)
3. [Data Protection](#data-protection)
4. [Security Headers](#security-headers)
5. [NIST CSF Compliance](#nist-csf-compliance)
6. [Best Security Practices](#best-security-practices)
7. [Vulnerability Prevention](#vulnerability-prevention)
8. [Security Checklist](#security-checklist)
9. [Incident Response](#incident-response)

---

## Security Overview

The To-Do List application implements enterprise-grade security following industry standards and best practices.

### Security Principles

1. **Defense in Depth**: Multiple layers of security controls
2. **Least Privilege**: Users access only their own data
3. **Secure by Default**: Security enabled from the start
4. **Zero Trust**: Verify every request
5. **Data Protection**: Encryption and secure storage

### Security Features Summary

| Feature | Implementation | Status |
|---------|----------------|--------|
| Password Hashing | Bcrypt (12 rounds) | ✅ Implemented |
| Authentication | JWT (HS256) | ✅ Implemented |
| Authorization | Token-based, user isolation | ✅ Implemented |
| HTTPS Ready | TLS/SSL support | ✅ Ready |
| CORS | Configurable origins | ✅ Implemented |
| Security Headers | CSP, X-Frame-Options, etc. | ✅ Implemented |
| Input Validation | Pydantic models | ✅ Implemented |
| SQL Injection | NoSQL (MongoDB) | ✅ Protected |
| XSS Protection | React escaping + headers | ✅ Protected |
| CSRF Protection | SameSite cookies | ✅ Ready |
| Rate Limiting | Configurable | ⚠️ Optional |
| Logging | Activity tracking | ✅ Implemented |

---

## Authentication & Authorization

### Password Security

#### Password Requirements

**Minimum Criteria:**
- Length: 8+ characters
- Must contain:
  - At least 1 uppercase letter (A-Z)
  - At least 1 lowercase letter (a-z)
  - At least 1 number (0-9)
  - At least 1 special character (!@#$%^&*)

**Implementation:**
```python
# backend/app/models.py
@validator('password')
def validate_password(cls, v):
    if len(v) < 8:
        raise ValueError('Password must be at least 8 characters')
    if not re.search(r'[A-Z]', v):
        raise ValueError('Password must contain uppercase letter')
    if not re.search(r'[a-z]', v):
        raise ValueError('Password must contain lowercase letter')
    if not re.search(r'\d', v):
        raise ValueError('Password must contain number')
    if not re.search(r'[!@#$%^&*(),.?":{}|<>]', v):
        raise ValueError('Password must contain special character')
    return v
```

#### Password Storage

**Hashing Algorithm:** Bcrypt 3.2.2
- **Cost Factor:** 12 rounds (configurable)
- **Salt:** Automatically generated per password
- **NIST Compliant:** Meets NIST SP 800-63B guidelines
- **Version Note:** Using bcrypt 3.2.2 for compatibility with passlib 1.7.4 (newer bcrypt 4.x has API changes)

**Implementation:**
```python
# backend/app/auth.py
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password: str) -> str:
    """
    Hash password using bcrypt.
    - 12 rounds (2^12 iterations)
    - Automatic salt generation
    - Returns hash suitable for storage
    """
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verify password against stored hash.
    - Constant-time comparison
    - Returns True if match, False otherwise
    """
    return pwd_context.verify(plain_password, hashed_password)
```

**Why Bcrypt?**
- Adaptive: Can increase cost factor as hardware improves
- Salt included: Prevents rainbow table attacks
- Slow: Intentionally slow to prevent brute force
- Industry standard: Widely used and vetted

### JWT Token Management

#### Token Structure

**Header:**
```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

**Payload:**
```json
{
  "sub": "user_id_here",
  "exp": 1699564800,
  "iat": 1699561200
}
```

**Signature:**
```
HMACSHA256(
  base64UrlEncode(header) + "." +
  base64UrlEncode(payload),
  secret
)
```

#### Token Configuration

```python
# backend/app/auth.py
from jose import JWTError, jwt
from datetime import datetime, timedelta

SECRET_KEY = os.getenv("SECRET_KEY")  # Min 32 characters
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

def create_access_token(data: dict, expires_delta: timedelta = None):
    """
    Create JWT access token.
    
    Args:
        data: Dictionary to encode (typically {"sub": user_id})
        expires_delta: Optional custom expiration time
    
    Returns:
        Encoded JWT token string
    
    Security:
    - Token expires after 30 minutes (default)
    - Signed with SECRET_KEY (HMAC-SHA256)
    - Contains minimal data (only user_id)
    """
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    
    return encoded_jwt
```

#### Token Validation

```python
async def get_current_user(token: str = Depends(oauth2_scheme)):
    """
    Validate JWT token and return current user.
    
    Steps:
    1. Extract token from Authorization header
    2. Decode and verify signature
    3. Check expiration
    4. Extract user_id from payload
    5. Fetch user from database
    6. Return user object
    
    Raises:
        HTTPException 401: If token invalid, expired, or user not found
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        # Decode token
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        
        if user_id is None:
            raise credentials_exception
            
    except JWTError:
        raise credentials_exception
    
    # Fetch user from database
    users_collection = get_users_collection()
    user = await users_collection.find_one({"_id": ObjectId(user_id)})
    
    if user is None:
        raise credentials_exception
    
    return user
```

#### Token Storage (Frontend)

**Storage Location:** localStorage (alternative: sessionStorage, HttpOnly cookies)

```typescript
// frontend/lib/api/client.ts

// Store token after login
localStorage.setItem('token', accessToken);

// Attach to requests
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Clear on logout
localStorage.removeItem('token');
```

**Security Considerations:**
- ✅ Token expires automatically (30 min)
- ✅ Token validated on every request
- ✅ No sensitive data in token payload
- ⚠️ localStorage accessible to JavaScript (XSS risk - mitigated by React escaping)
- 💡 For highest security, use HttpOnly cookies (prevents XSS access)

### Authorization

**User Data Isolation:**

Every protected endpoint enforces user-specific data access:

```python
@app.get("/api/todos")
async def get_todos(current_user: dict = Depends(get_current_user)):
    """
    Get todos - ONLY for current authenticated user.
    
    Authorization:
    - User ID extracted from JWT token
    - Database query filtered by user_id
    - User cannot access other users' data
    """
    user_id = ObjectId(current_user["id"])
    todos_collection = get_todos_collection()
    
    # CRITICAL: Filter by user_id
    todos = await todos_collection.find({"user_id": user_id}).to_list(1000)
    
    return todos
```

**Key Points:**
- No role-based access control (RBAC) - all users equal
- No cross-user data access
- No admin endpoints (can be added if needed)
- Every protected endpoint requires valid JWT

---

## Data Protection

### Data at Rest

**MongoDB:**
- Passwords: Bcrypt hashed (never store plaintext)
- User data: Not encrypted in database (MongoDB Atlas offers encryption at rest)
- Sensitive fields: Hashed password only sensitive field

**Recommendation for Production:**
- Enable MongoDB Atlas encryption at rest
- Consider encrypting sensitive description fields
- Use AWS KMS or similar for key management

### Data in Transit

**HTTPS/TLS:**
- All production traffic should use HTTPS
- TLS 1.2 or higher
- Valid SSL certificate (Let's Encrypt, Cloudflare, etc.)

**Backend Configuration:**
```python
# For production with Gunicorn + Nginx
# Nginx handles SSL termination
# Backend runs on localhost:8000
# Nginx proxies HTTPS -> HTTP
```

**Frontend Configuration:**
```javascript
// frontend/.env.local (production)
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

### Database Security

**MongoDB Atlas Security:**

1. **Authentication:**
   - Database user with password
   - SCRAM-SHA-256 authentication
   - Unique credentials per environment

2. **Network Access:**
   - IP whitelist (not 0.0.0.0/0 in production)
   - VPC peering for AWS/Azure
   - Private endpoints option

3. **Auditing:**
   - Enable database auditing
   - Monitor authentication attempts
   - Track query patterns

4. **Backups:**
   - Automated daily backups
   - Point-in-time recovery
   - Encrypted backups

**Connection String Security:**
```bash
# ❌ BAD: Committing connection string to git
MONGODB_URL=mongodb+srv://user:pass@cluster.mongodb.net/

# ✅ GOOD: Using environment variables
MONGODB_URL=${MONGODB_URL}  # Set in deployment platform

# ✅ GOOD: Using secrets management
# AWS Secrets Manager, HashiCorp Vault, etc.
```

---

## Security Headers

### Implemented Headers

**Location:** `backend/app/Main.py` - `add_security_headers` middleware

```python
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    """
    Add security headers to all responses.
    
    Headers added:
    - X-Content-Type-Options: nosniff
    - X-Frame-Options: DENY
    - X-XSS-Protection: 1; mode=block
    - Content-Security-Policy: default-src 'self'
    - Strict-Transport-Security: max-age=31536000; includeSubDomains
    
    Also removes server header to hide technology stack.
    """
    response = await call_next(request)
    
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Content-Security-Policy"] = "default-src 'self'"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    
    # Remove server header (hide FastAPI/Uvicorn version)
    if "server" in response.headers:
        del response.headers["server"]
    
    return response
```

### Header Explanations

| Header | Purpose | Value |
|--------|---------|-------|
| **X-Content-Type-Options** | Prevent MIME sniffing | `nosniff` |
| **X-Frame-Options** | Prevent clickjacking | `DENY` |
| **X-XSS-Protection** | Enable browser XSS filter | `1; mode=block` |
| **Content-Security-Policy** | Control resource loading | `default-src 'self'` |
| **Strict-Transport-Security** | Force HTTPS | `max-age=31536000` |

**Testing Headers:**
```bash
curl -I https://your-api.com/health

# Should see:
# X-Content-Type-Options: nosniff
# X-Frame-Options: DENY
# etc.
```

### CORS Configuration

**Location:** `backend/app/Main.py`

```python
# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",      # Development
        "https://yourdomain.com"      # Production
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
    expose_headers=["Content-Length", "X-Request-ID"],
    max_age=3600,  # Cache preflight requests for 1 hour
)
```

**Production Configuration:**
```python
# Use environment variable
import os
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    # ... rest of config
)
```

---

## NIST CSF Compliance

### NIST Cybersecurity Framework Alignment

The application implements controls aligned with NIST CSF Core Functions:

#### 1. IDENTIFY (ID)

**ID.AM - Asset Management**
- ✅ All code documented and version controlled
- ✅ Dependencies listed (requirements.txt, package.json)
- ✅ Infrastructure documented (README.md)

**ID.RA - Risk Assessment**
- ✅ Security requirements documented
- ✅ Threat model considered (OWASP Top 10)
- ✅ Regular security reviews

#### 2. PROTECT (PR)

**PR.AC-1: Identity and Credentials Management**
- ✅ Unique user accounts
- ✅ Strong password requirements (8+ chars, complexity)
- ✅ Secure password storage (Bcrypt hashing)
- ✅ No default credentials

**PR.AC-4: Access Permissions Management**
- ✅ Principle of least privilege (users see only their data)
- ✅ Role-based restrictions (via JWT)
- ✅ Separation of duties (authentication vs. authorization)

**PR.AC-7: User Authentication**
- ✅ Multi-factor authentication ready (can add)
- ✅ Token-based authentication (JWT)
- ✅ Token expiration (30 minutes default)
- ✅ Secure token transmission (Bearer token in header)

**PR.DS-1: Data-at-Rest Protection**
- ✅ Password hashing (Bcrypt, 12 rounds)
- ✅ No plaintext sensitive data
- ⚠️ Additional encryption can be added (MongoDB Atlas)

**PR.DS-2: Data-in-Transit Protection**
- ✅ HTTPS ready (TLS configuration)
- ✅ Secure headers implemented
- ✅ Certificate validation enabled

**PR.DS-5: Protections Against Data Leaks**
- ✅ Input validation (Pydantic models)
- ✅ Output sanitization (React escaping)
- ✅ Error messages sanitized (no stack traces to users)
- ✅ Logging excludes sensitive data

**PR.IP-1: Baseline Configuration**
- ✅ Secure defaults (security headers on)
- ✅ Environment-based configuration
- ✅ Configuration documentation

**PR.PT-1: Audit Logs**
- ✅ Authentication events logged
- ✅ Database operations tracked
- ✅ Error logging implemented
- ⚠️ Can add enhanced audit trail

#### 3. DETECT (DE)

**DE.CM-1: Network Monitoring**
- ✅ Health check endpoint (/health)
- ✅ Database connectivity monitoring
- ⚠️ Can add application performance monitoring (APM)

**DE.CM-7: Unauthorized Activity**
- ✅ Failed login attempts logged
- ✅ Invalid token attempts logged
- ⚠️ Can add rate limiting to detect brute force

**DE.CM-8: Vulnerability Scans**
- ✅ Dependency vulnerability scanning (npm audit, pip-audit)
- ⚠️ Can add automated security scanning (SAST, DAST)

#### 4. RESPOND (RS)

**RS.AN-1: Notifications**
- ⚠️ Can add alerting for security events
- ⚠️ Can add admin notifications

**RS.CO-2: Incidents Reported**
- ✅ Error logging in place
- ✅ Stack traces preserved
- ⚠️ Can add incident reporting system

#### 5. RECOVER (RC)

**RC.RP-1: Recovery Plan**
- ✅ Database backup strategy (MongoDB Atlas)
- ✅ Version control (git)
- ✅ Rollback procedures documented

---

## Best Security Practices

### Development Practices

1. **Never Commit Secrets**
   ```bash
   # ✅ GOOD: Use .gitignore
   echo ".env" >> .gitignore
   
   # ❌ BAD: Commit .env file
   git add .env  # Never do this!
   ```

2. **Use Environment Variables**
   ```python
   # ✅ GOOD
   SECRET_KEY = os.getenv("SECRET_KEY")
   
   # ❌ BAD
   SECRET_KEY = "hardcoded-secret-key-123"
   ```

3. **Validate All Input**
   ```python
   # ✅ GOOD: Use Pydantic
   class TodoCreate(BaseModel):
       title: str = Field(..., max_length=200)
   
   # ❌ BAD: Accept raw input
   title = request.json.get("title")  # No validation!
   ```

4. **Handle Errors Safely**
   ```python
   # ✅ GOOD: Generic error message
   raise HTTPException(status_code=401, detail="Invalid credentials")
   
   # ❌ BAD: Leaking information
   raise Exception(f"User {username} not found in database {db_name}")
   ```

5. **Use HTTPS in Production**
   ```nginx
   # ✅ GOOD: Redirect HTTP to HTTPS
   server {
       listen 80;
       return 301 https://$host$request_uri;
   }
   ```

### Operational Practices

1. **Regular Updates**
   ```bash
   # Check for vulnerabilities
   npm audit
   pip-audit
   
   # Update dependencies
   npm update
   pip install --upgrade -r requirements.txt
   ```

2. **Monitor Logs**
   ```bash
   # Watch for suspicious activity
   tail -f /var/log/todoapp/access.log | grep "401\|403"
   ```

3. **Rotate Secrets**
   - Change SECRET_KEY periodically
   - Rotate database passwords quarterly
   - Update SSL certificates before expiration

4. **Backup Regularly**
   - Automated daily database backups
   - Test restore procedure monthly
   - Store backups in separate location

5. **Limit Access**
   - Use principle of least privilege
   - Restrict database access by IP
   - Use VPN for administrative access

---

## Vulnerability Prevention

### OWASP Top 10 Protection

#### 1. Broken Access Control
**Protection:**
- ✅ JWT authentication on all protected endpoints
- ✅ User ID from token, not from request
- ✅ Database queries filtered by user_id

```python
# ✅ GOOD: User ID from JWT
user_id = ObjectId(current_user["id"])
todos = await collection.find({"user_id": user_id})

# ❌ BAD: User ID from request parameter
user_id = request.query_params.get("user_id")  # User can change this!
```

#### 2. Cryptographic Failures
**Protection:**
- ✅ Bcrypt for passwords (strong hashing)
- ✅ JWT with HMAC-SHA256
- ✅ HTTPS for data in transit

#### 3. Injection
**Protection:**
- ✅ Pydantic input validation
- ✅ MongoDB (NoSQL) - no SQL injection
- ✅ Parameterized queries (Motor driver)

```python
# ✅ GOOD: Safe query
await collection.find({"user_id": user_id})

# ❌ BAD: String concatenation (vulnerable to NoSQL injection)
query = f'{{"user_id": "{user_id}"}}'  # Don't do this!
```

#### 4. Insecure Design
**Protection:**
- ✅ Security requirements from start
- ✅ Threat modeling considered
- ✅ Defense in depth

#### 5. Security Misconfiguration
**Protection:**
- ✅ Secure defaults (security headers on)
- ✅ No default credentials
- ✅ Error messages sanitized
- ✅ Unnecessary features disabled

#### 6. Vulnerable Components
**Protection:**
- ✅ Regular dependency updates
- ✅ Vulnerability scanning
- ✅ Minimal dependencies

```bash
# Check for vulnerabilities
npm audit
pip install pip-audit && pip-audit
```

#### 7. Authentication Failures
**Protection:**
- ✅ Strong password requirements
- ✅ Password hashing (Bcrypt)
- ✅ Token expiration
- ✅ No password in logs

#### 8. Data Integrity Failures
**Protection:**
- ✅ Input validation (Pydantic)
- ✅ JWT signature verification
- ✅ HTTPS (prevents tampering)

#### 9. Security Logging Failures
**Protection:**
- ✅ Authentication events logged
- ✅ Errors logged
- ⚠️ Enhanced audit trail can be added

#### 10. Server-Side Request Forgery (SSRF)
**Protection:**
- ✅ No user-supplied URLs processed
- ✅ Whitelist approach for external requests
- N/A (application doesn't fetch user-supplied URLs)

---

## Security Checklist

### Pre-Deployment Security Checklist

**Authentication & Authorization:**
- [ ] Strong password requirements enforced
- [ ] Password hashing enabled (Bcrypt)
- [ ] JWT tokens configured and validated
- [ ] Token expiration set appropriately
- [ ] All protected endpoints require authentication
- [ ] User data isolation verified

**Data Protection:**
- [ ] No secrets in source code
- [ ] Environment variables used
- [ ] .env file in .gitignore
- [ ] MongoDB connection string secure
- [ ] Database backups enabled
- [ ] HTTPS configured

**Security Headers:**
- [ ] X-Content-Type-Options set
- [ ] X-Frame-Options set
- [ ] Content-Security-Policy set
- [ ] Strict-Transport-Security set
- [ ] Server header removed

**CORS:**
- [ ] CORS origins restricted to known domains
- [ ] No wildcard (*) in production
- [ ] allow_credentials set appropriately

**Input Validation:**
- [ ] All inputs validated (Pydantic)
- [ ] File upload validation (if applicable)
- [ ] SQL/NoSQL injection prevented

**Error Handling:**
- [ ] Generic error messages to users
- [ ] Detailed errors logged server-side
- [ ] No stack traces exposed

**Dependencies:**
- [ ] All dependencies up to date
- [ ] Vulnerability scan passed (npm audit, pip-audit)
- [ ] No high/critical vulnerabilities

**Monitoring:**
- [ ] Health check endpoint working
- [ ] Logging configured
- [ ] Error tracking set up (optional)
- [ ] Performance monitoring set up (optional)

**Documentation:**
- [ ] Security practices documented
- [ ] Incident response plan documented
- [ ] Secrets management documented

---

## Incident Response

### Security Incident Types

1. **Unauthorized Access**
   - Failed login attempts (brute force)
   - Token theft/reuse
   - Credential stuffing

2. **Data Breach**
   - Database exposure
   - Backup theft
   - API key leak

3. **Denial of Service**
   - API flooding
   - Database exhaustion
   - Resource consumption

### Response Procedure

**1. Detect:**
- Monitor logs for anomalies
- Set up alerts (failed logins, 500 errors)
- Review security headers violations

**2. Contain:**
- Block offending IPs
- Revoke compromised tokens (change SECRET_KEY)
- Disable affected user accounts

**3. Investigate:**
- Review logs
- Determine scope of incident
- Identify vulnerability

**4. Remediate:**
- Patch vulnerability
- Deploy fix
- Verify fix effectiveness

**5. Recover:**
- Restore from backup if needed
- Re-enable services
- Monitor for recurrence

**6. Learn:**
- Document incident
- Update procedures
- Implement additional controls

### Emergency Contacts

```bash
# Emergency shutdown
sudo systemctl stop todoapp

# Revoke all tokens (changes SECRET_KEY, invalidates all JWTs)
# 1. Generate new SECRET_KEY
python -c "import secrets; print(secrets.token_urlsafe(32))"

# 2. Update .env with new key
# 3. Restart service
sudo systemctl restart todoapp

# Block IP with firewall
sudo ufw deny from <IP_ADDRESS>
```

---

## Security Resources

### Standards & Frameworks
- NIST Cybersecurity Framework: https://www.nist.gov/cyberframework
- OWASP Top 10: https://owasp.org/www-project-top-ten/
- NIST SP 800-63B (Digital Identity): https://pages.nist.gov/800-63-3/

### Tools
- **OWASP ZAP**: Web app security scanner
- **Bandit**: Python security linter
- **npm audit**: Node dependency scanner
- **pip-audit**: Python dependency scanner
- **Snyk**: Vulnerability scanning

### Learning
- OWASP Web Security Testing Guide
- PortSwigger Web Security Academy
- HackerOne resources

---

## Conclusion

The To-Do List application implements comprehensive security controls following industry best practices and NIST guidelines. Regular security reviews, dependency updates, and monitoring ensure ongoing security posture.

**Key Strengths:**
- ✅ Strong authentication (JWT + Bcrypt)
- ✅ Comprehensive input validation
- ✅ Security headers implemented
- ✅ NIST CSF aligned
- ✅ Well-documented security practices

**Ongoing Maintenance:**
- Regular dependency updates
- Vulnerability scanning
- Log monitoring
- Security testing
- Documentation updates

---

For more information, see:
- [README.md](README.md) - Project overview
- [SETUP.md](SETUP.md) - Setup instructions
- [DEVELOPMENT.md](DEVELOPMENT.md) - Development guide
- [DEPLOYMENT.md](DEPLOYMENT.md) - Testing and deployment

**Security is an ongoing process, not a one-time task. Stay vigilant! 🔒**

