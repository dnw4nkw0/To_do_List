from pymongo import MongoClient
from dotenv import load_dotenv
import os

# Load environment variables from .env file
load_dotenv()

# MongoDB Configuration
MONGODB_URI = os.getenv("MONGODB_URI")
MONGODB_DB_NAME = os.getenv("MONGODB_DB_NAME", "todo_app")

# Create MongoDB client
try:
    client = MongoClient(MONGODB_URI)
    db = client[MONGODB_DB_NAME]
    print(f"📦 MongoDB client initialized for database: {MONGODB_DB_NAME}")
except Exception as e:
    print(f"⚠️  Error initializing MongoDB client: {e}")
    client = None
    db = None

# Collections
todos_collection = db["todos"] if db else None
users_collection = db["users"] if db else None

def get_database():
    """Return database instance"""
    if db is None:
        raise Exception("Database not initialized. Check your MONGODB_URI in .env file")
    return db

def get_todos_collection():
    """Return todos collection"""
    if todos_collection is None:
        raise Exception("Todos collection not initialized")
    return todos_collection

def get_users_collection():
    """Return users collection"""
    if users_collection is None:
        raise Exception("Users collection not initialized")
    return users_collection

def test_connection():
    """Test MongoDB connection"""
    try:
        if client is None:
            print("❌ MongoDB client is None - check your .env file")
            return False
        
        # Ping the database
        client.admin.command('ping')
        print("✅ MongoDB connection successful!")
        print(f"📊 Connected to database: {MONGODB_DB_NAME}")
        
        # List collections
        collections = db.list_collection_names()
        if collections:
            print(f"📁 Existing collections: {', '.join(collections)}")
        else:
            print("📁 No collections yet (will be created on first insert)")
        
        return True
    except Exception as e:
        print(f"❌ MongoDB connection failed: {e}")
        print("💡 Make sure to update MONGODB_URI in your .env file")
        return False

def close_connection():
    """Close MongoDB connection"""
    if client:
        client.close()
        print("🔒 MongoDB connection closed")

