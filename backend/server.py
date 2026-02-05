from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'library-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# ============= MODELS =============

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    email: str
    name: str
    role: str

class LoginResponse(BaseModel):
    token: str
    user: UserResponse

class MemberCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str
    address: str
    duration: str  # '6months', '1year', '2years'

class MemberUpdate(BaseModel):
    membership_number: str
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    extend_duration: Optional[str] = None  # '6months', '1year', '2years'
    cancel: Optional[bool] = False

class Member(BaseModel):
    model_config = ConfigDict(extra="ignore")
    membership_number: str
    name: str
    email: str
    phone: str
    address: str
    duration: str
    start_date: str
    end_date: str
    status: str  # 'active', 'expired', 'cancelled'
    cancelled: bool = False

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str  # 'admin' or 'user'

class UserUpdateModel(BaseModel):
    email: EmailStr
    name: Optional[str] = None
    password: Optional[str] = None
    role: Optional[str] = None

class Book(BaseModel):
    model_config = ConfigDict(extra="ignore")
    book_id: str
    title: str
    author: str
    isbn: str
    category: str
    quantity: int
    available_quantity: int

class IssueBook(BaseModel):
    membership_number: str
    book_id: str

class ReturnBook(BaseModel):
    issue_id: str

class RequestBook(BaseModel):
    book_id: str

class Issue(BaseModel):
    model_config = ConfigDict(extra="ignore")
    issue_id: str
    membership_number: str
    member_name: str
    book_id: str
    book_title: str
    issue_date: str
    due_date: str
    return_date: Optional[str] = None
    status: str  # 'issued', 'returned', 'overdue'

class BookRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    request_id: str
    user_email: str
    user_name: str
    book_id: str
    book_title: str
    status: str  # 'pending', 'approved', 'rejected'
    request_date: str

# ============= HELPER FUNCTIONS =============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(email: str, role: str) -> str:
    payload = {
        'email': email,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        email = payload.get('email')
        role = payload.get('role')
        if not email:
            raise HTTPException(status_code=401, detail="Invalid token")
        return {'email': email, 'role': role}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def require_admin(user: dict = Depends(get_current_user)):
    if user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

def generate_membership_number() -> str:
    import random
    return f"MEM{random.randint(100, 999)}"

def generate_book_id() -> str:
    import random
    return f"BK{random.randint(1000, 9999)}"

def generate_issue_id() -> str:
    import random
    return f"ISS{random.randint(10000, 99999)}"

def generate_request_id() -> str:
    import random
    return f"REQ{random.randint(10000, 99999)}"

def calculate_end_date(start_date: datetime, duration: str) -> datetime:
    if duration == '6months':
        return start_date + timedelta(days=180)
    elif duration == '1year':
        return start_date + timedelta(days=365)
    elif duration == '2years':
        return start_date + timedelta(days=730)
    return start_date + timedelta(days=180)

# ============= ROUTES =============

@api_router.get("/")
async def root():
    return {"message": "Library Management System API"}

# Authentication
@api_router.post("/auth/login", response_model=LoginResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user['email'], user['role'])
    return LoginResponse(
        token=token,
        user=UserResponse(email=user['email'], name=user['name'], role=user['role'])
    )

@api_router.post("/auth/logout")
async def logout(user: dict = Depends(get_current_user)):
    return {"message": "Logged out successfully"}

# Maintenance - Members (Admin Only)
@api_router.post("/maintenance/members", response_model=Member)
async def add_member(member: MemberCreate, admin: dict = Depends(require_admin)):
    # Check if email exists
    existing = await db.members.find_one({"email": member.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Member with this email already exists")
    
    membership_number = generate_membership_number()
    start_date = datetime.now(timezone.utc)
    end_date = calculate_end_date(start_date, member.duration)
    
    member_doc = {
        "membership_number": membership_number,
        "name": member.name,
        "email": member.email,
        "phone": member.phone,
        "address": member.address,
        "duration": member.duration,
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat(),
        "status": "active",
        "cancelled": False
    }
    
    await db.members.insert_one(member_doc)
    return Member(**member_doc)

@api_router.get("/maintenance/members", response_model=List[Member])
async def get_members(admin: dict = Depends(require_admin)):
    members = await db.members.find({}, {"_id": 0}).to_list(1000)
    return members

@api_router.get("/maintenance/members/{membership_number}", response_model=Member)
async def get_member(membership_number: str, admin: dict = Depends(require_admin)):
    member = await db.members.find_one({"membership_number": membership_number}, {"_id": 0})
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    return Member(**member)

@api_router.put("/maintenance/members", response_model=Member)
async def update_member(update: MemberUpdate, admin: dict = Depends(require_admin)):
    member = await db.members.find_one({"membership_number": update.membership_number}, {"_id": 0})
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    
    update_data = {}
    if update.name:
        update_data['name'] = update.name
    if update.email:
        update_data['email'] = update.email
    if update.phone:
        update_data['phone'] = update.phone
    if update.address:
        update_data['address'] = update.address
    
    if update.cancel:
        update_data['status'] = 'cancelled'
        update_data['cancelled'] = True
    elif update.extend_duration:
        current_end = datetime.fromisoformat(member['end_date'])
        new_end = calculate_end_date(current_end, update.extend_duration)
        update_data['end_date'] = new_end.isoformat()
        update_data['status'] = 'active'
    
    await db.members.update_one(
        {"membership_number": update.membership_number},
        {"$set": update_data}
    )
    
    updated_member = await db.members.find_one({"membership_number": update.membership_number}, {"_id": 0})
    return Member(**updated_member)

# Maintenance - Users (Admin Only)
@api_router.post("/maintenance/users", response_model=UserResponse)
async def add_user(user: UserCreate, admin: dict = Depends(require_admin)):
    existing = await db.users.find_one({"email": user.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="User with this email already exists")
    
    user_doc = {
        "email": user.email,
        "name": user.name,
        "password_hash": hash_password(user.password),
        "role": user.role
    }
    
    await db.users.insert_one(user_doc)
    return UserResponse(email=user.email, name=user.name, role=user.role)

@api_router.get("/maintenance/users", response_model=List[UserResponse])
async def get_users(admin: dict = Depends(require_admin)):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

@api_router.put("/maintenance/users", response_model=UserResponse)
async def update_user(update: UserUpdateModel, admin: dict = Depends(require_admin)):
    user = await db.users.find_one({"email": update.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    update_data = {}
    if update.name:
        update_data['name'] = update.name
    if update.password:
        update_data['password_hash'] = hash_password(update.password)
    if update.role:
        update_data['role'] = update.role
    
    await db.users.update_one({"email": update.email}, {"$set": update_data})
    
    updated_user = await db.users.find_one({"email": update.email}, {"_id": 0})
    return UserResponse(email=updated_user['email'], name=updated_user['name'], role=updated_user['role'])

# Transactions - Books
@api_router.get("/transactions/books", response_model=List[Book])
async def get_books(user: dict = Depends(get_current_user)):
    books = await db.books.find({}, {"_id": 0}).to_list(1000)
    return books

@api_router.post("/transactions/issue", response_model=Issue)
async def issue_book(issue: IssueBook, admin: dict = Depends(require_admin)):
    # Check member
    member = await db.members.find_one({"membership_number": issue.membership_number}, {"_id": 0})
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    if member['status'] != 'active':
        raise HTTPException(status_code=400, detail="Member is not active")
    
    # Check book availability
    book = await db.books.find_one({"book_id": issue.book_id}, {"_id": 0})
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    if book['available_quantity'] <= 0:
        raise HTTPException(status_code=400, detail="Book not available")
    
    # Create issue
    issue_id = generate_issue_id()
    issue_date = datetime.now(timezone.utc)
    due_date = issue_date + timedelta(days=14)  # 14 days borrowing period
    
    issue_doc = {
        "issue_id": issue_id,
        "membership_number": issue.membership_number,
        "member_name": member['name'],
        "book_id": issue.book_id,
        "book_title": book['title'],
        "issue_date": issue_date.isoformat(),
        "due_date": due_date.isoformat(),
        "return_date": None,
        "status": "issued"
    }
    
    await db.issues.insert_one(issue_doc)
    
    # Update book availability
    await db.books.update_one(
        {"book_id": issue.book_id},
        {"$inc": {"available_quantity": -1}}
    )
    
    return Issue(**issue_doc)

@api_router.post("/transactions/return")
async def return_book(return_data: ReturnBook, user: dict = Depends(get_current_user)):
    issue = await db.issues.find_one({"issue_id": return_data.issue_id}, {"_id": 0})
    if not issue:
        raise HTTPException(status_code=404, detail="Issue record not found")
    if issue['status'] == 'returned':
        raise HTTPException(status_code=400, detail="Book already returned")
    
    return_date = datetime.now(timezone.utc)
    due_date = datetime.fromisoformat(issue['due_date'])
    
    status = 'returned'
    if return_date > due_date:
        status = 'overdue'
    
    await db.issues.update_one(
        {"issue_id": return_data.issue_id},
        {"$set": {"return_date": return_date.isoformat(), "status": status}}
    )
    
    # Update book availability
    await db.books.update_one(
        {"book_id": issue['book_id']},
        {"$inc": {"available_quantity": 1}}
    )
    
    return {"message": "Book returned successfully", "status": status}

@api_router.post("/transactions/request", response_model=BookRequest)
async def request_book(request: RequestBook, user: dict = Depends(get_current_user)):
    # Get user details
    user_doc = await db.users.find_one({"email": user['email']}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get book details
    book = await db.books.find_one({"book_id": request.book_id}, {"_id": 0})
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    
    request_id = generate_request_id()
    request_doc = {
        "request_id": request_id,
        "user_email": user['email'],
        "user_name": user_doc['name'],
        "book_id": request.book_id,
        "book_title": book['title'],
        "status": "pending",
        "request_date": datetime.now(timezone.utc).isoformat()
    }
    
    await db.requests.insert_one(request_doc)
    return BookRequest(**request_doc)

@api_router.get("/transactions/requests", response_model=List[BookRequest])
async def get_requests(user: dict = Depends(get_current_user)):
    if user['role'] == 'admin':
        requests = await db.requests.find({}, {"_id": 0}).to_list(1000)
    else:
        requests = await db.requests.find({"user_email": user['email']}, {"_id": 0}).to_list(1000)
    return requests

@api_router.get("/transactions/issues", response_model=List[Issue])
async def get_issues(user: dict = Depends(get_current_user)):
    issues = await db.issues.find({}, {"_id": 0}).to_list(1000)
    return issues

# Reports
@api_router.get("/reports/members", response_model=List[Member])
async def get_member_report(user: dict = Depends(get_current_user)):
    members = await db.members.find({}, {"_id": 0}).to_list(1000)
    return members

@api_router.get("/reports/books", response_model=List[Issue])
async def get_book_report(user: dict = Depends(get_current_user)):
    issues = await db.issues.find({}, {"_id": 0}).to_list(1000)
    return issues

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_db():
    # Initialize sample data
    admin_exists = await db.users.find_one({"email": "admin@library.com"})
    if not admin_exists:
        await db.users.insert_one({
            "email": "admin@library.com",
            "name": "Admin User",
            "password_hash": hash_password("admin123"),
            "role": "admin"
        })
        
        await db.users.insert_one({
            "email": "user@library.com",
            "name": "Regular User",
            "password_hash": hash_password("user123"),
            "role": "user"
        })
        
        # Sample members
        start_date = datetime.now(timezone.utc)
        await db.members.insert_one({
            "membership_number": "MEM001",
            "name": "John Doe",
            "email": "john@example.com",
            "phone": "1234567890",
            "address": "123 Main St",
            "duration": "1year",
            "start_date": start_date.isoformat(),
            "end_date": calculate_end_date(start_date, "1year").isoformat(),
            "status": "active",
            "cancelled": False
        })
        
        await db.members.insert_one({
            "membership_number": "MEM002",
            "name": "Jane Smith",
            "email": "jane@example.com",
            "phone": "0987654321",
            "address": "456 Oak Ave",
            "duration": "6months",
            "start_date": start_date.isoformat(),
            "end_date": calculate_end_date(start_date, "6months").isoformat(),
            "status": "active",
            "cancelled": False
        })
        
        # Sample books
        books = [
            {"book_id": "BK1001", "title": "Introduction to Python", "author": "Mark Lutz", "isbn": "978-1449355739", "category": "Programming", "quantity": 5, "available_quantity": 5},
            {"book_id": "BK1002", "title": "Clean Code", "author": "Robert C. Martin", "isbn": "978-0132350884", "category": "Software Engineering", "quantity": 3, "available_quantity": 3},
            {"book_id": "BK1003", "title": "Data Structures and Algorithms", "author": "Narasimha Karumanchi", "isbn": "978-8192107592", "category": "Computer Science", "quantity": 4, "available_quantity": 4},
            {"book_id": "BK1004", "title": "The Pragmatic Programmer", "author": "Andrew Hunt", "isbn": "978-0135957059", "category": "Software Engineering", "quantity": 3, "available_quantity": 3},
            {"book_id": "BK1005", "title": "Introduction to Algorithms", "author": "Thomas H. Cormen", "isbn": "978-0262033848", "category": "Computer Science", "quantity": 2, "available_quantity": 2},
        ]
        await db.books.insert_many(books)
        
        logger.info("Sample data initialized")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()