"""
Database Module
===============
This module handles all MongoDB database connections and operations.
It provides secure connection management and collection access functions.

Security Features:
- Environment variable configuration for credentials
- Connection pooling for performance
- Secure credential handling (never hardcoded)

NIST CSF Compliance:
- PR.AC-3: Remote access management
- PR.DS-1: Data-at-rest protection (MongoDB encryption)
- PR.DS-2: Data-in-transit protection (TLS/SSL connections)
"""

from pymongo import MongoClient, ASCENDING
from pymongo.errors import ConnectionFailure, OperationFailure
from dotenv import load_dotenv
import os
from typing import Optional

# ============================================================================
# ENVIRONMENT CONFIGURATION
# ============================================================================

# Load environment variables from .env file
# This ensures sensitive credentials are never hardcoded
# NIST CSF: PR.AC-1 - Credentials management
load_dotenv()

# MongoDB Configuration from environment variables
MONGODB_URI = os.getenv("MONGODB_URI")
MONGODB_DB_NAME = os.getenv("MONGODB_DB_NAME", "todo_app")

# Validate required environment variables
if not MONGODB_URI:
    print("⚠️  WARNING: MONGODB_URI not set in environment variables")
    print("💡 Please create a .env file with MONGODB_URI")


# ============================================================================
# DATABASE CONNECTION
# ============================================================================

# Initialize MongoDB client with connection pooling
# Connection pooling improves performance by reusing connections
try:
    # Create MongoDB client instance
    # The connection string should include TLS/SSL parameters for secure connections
    # Example: mongodb+srv://... (automatically uses TLS)
    client = MongoClient(
        MONGODB_URI,
        # Connection pool settings for optimal performance
        maxPoolSize=50,  # Maximum number of connections in the pool
        minPoolSize=10,  # Minimum number of connections to maintain
        # Timeout settings
        serverSelectionTimeoutMS=5000,  # Timeout for server selection
        connectTimeoutMS=10000,  # Timeout for initial connection
        socketTimeoutMS=20000,  # Timeout for socket operations
        # Security settings
        retryWrites=True,  # Automatically retry failed writes
    )
    
    # Get database instance
    db = client[MONGODB_DB_NAME]
    
    print(f"📦 MongoDB client initialized for database: {MONGODB_DB_NAME}")
    
except Exception as e:
    # Handle connection errors gracefully
    # Never expose sensitive connection details in error messages
    print(f"⚠️  Error initializing MongoDB client: {e}")
    client = None
    db = None


# ============================================================================
# COLLECTION REFERENCES
# ============================================================================

# Define collection references
# Collections are lazy-loaded - they're created on first document insertion
todos_collection = db["todos"] if db is not None else None
users_collection = db["users"] if db is not None else None
labels_collection = db["labels"] if db is not None else None


# ============================================================================
# DATABASE INITIALIZATION AND INDEXES
# ============================================================================

def initialize_database():
    """
    Initialize database with required indexes for optimal performance
    
    Indexes improve query performance significantly:
    - User lookup by username/email (authentication)
    - Todo lookup by user_id (user's tasks)
    - Todo lookup by due_date (calendar view)
    
    NIST CSF: PR.IP-1 - Baseline configuration
    """
    try:
        if db is None:
            print("❌ Database not initialized - skipping index creation")
            return False
        
        # Create indexes for users collection
        if users_collection is not None:
            # Unique index on username for fast lookup and uniqueness constraint
            users_collection.create_index(
                [("username", ASCENDING)], 
                unique=True,
                name="username_unique_idx"
            )
            
            # Unique index on email for fast lookup and uniqueness constraint
            users_collection.create_index(
                [("email", ASCENDING)], 
                unique=True,
                name="email_unique_idx"
            )
            
            # Index on is_active for filtering active users
            users_collection.create_index(
                [("is_active", ASCENDING)],
                name="is_active_idx"
            )
            
            print("✅ User collection indexes created")
        
        # Create indexes for todos collection
        if todos_collection is not None:
            # Index on user_id for fast retrieval of user's todos
            todos_collection.create_index(
                [("user_id", ASCENDING)],
                name="user_id_idx"
            )
            
            # Compound index on user_id and due_date for calendar queries
            todos_collection.create_index(
                [("user_id", ASCENDING), ("due_date", ASCENDING)],
                name="user_due_date_idx"
            )
            
            # Index on completed status for filtering
            todos_collection.create_index(
                [("completed", ASCENDING)],
                name="completed_idx"
            )
            
            # Index on priority for sorting
            todos_collection.create_index(
                [("priority", ASCENDING)],
                name="priority_idx"
            )
            
            # Text index for searching todos by title and description
            todos_collection.create_index(
                [("title", "text"), ("description", "text")],
                name="text_search_idx"
            )
            
            print("✅ Todos collection indexes created")
        
        # Create indexes for labels collection
        if labels_collection is not None:
            # Index on user_id for fast retrieval of user's labels
            labels_collection.create_index(
                [("user_id", ASCENDING)],
                name="label_user_id_idx"
            )
            
            # Compound index on user_id and name for unique label names per user
            labels_collection.create_index(
                [("user_id", ASCENDING), ("name", ASCENDING)],
                unique=True,
                name="user_label_name_idx"
            )
            
            print("✅ Labels collection indexes created")
        
        return True
        
    except Exception as e:
        print(f"⚠️  Error creating indexes: {e}")
        return False


# ============================================================================
# COLLECTION ACCESS FUNCTIONS
# ============================================================================

def get_database():
    """
    Return database instance
    
    Returns:
        Database: MongoDB database instance
        
    Raises:
        Exception: If database is not initialized
    """
    if db is None:
        raise Exception(
            "Database not initialized. Check your MONGODB_URI in .env file"
        )
    return db


def get_todos_collection():
    """
    Return todos collection
    
    Returns:
        Collection: MongoDB todos collection
        
    Raises:
        Exception: If collection is not initialized
        
    Security Note: Always filter todos by user_id to ensure users
    can only access their own todos (Authorization check)
    """
    if todos_collection is None:
        raise Exception("Todos collection not initialized")
    return todos_collection


def get_users_collection():
    """
    Return users collection
    
    Returns:
        Collection: MongoDB users collection
        
    Raises:
        Exception: If collection is not initialized
        
    Security Note: Never expose password hashes via API responses
    Always exclude hashed_password field from user queries
    """
    if users_collection is None:
        raise Exception("Users collection not initialized")
    return users_collection


def get_labels_collection():
    """
    Return labels collection
    
    Returns:
        Collection: MongoDB labels collection
        
    Raises:
        Exception: If collection is not initialized
        
    Security Note: Always filter labels by user_id to ensure users
    can only access their own labels (Authorization check)
    """
    if labels_collection is None:
        raise Exception("Labels collection not initialized")
    return labels_collection


# ============================================================================
# CONNECTION TESTING AND HEALTH CHECK
# ============================================================================

def test_connection() -> bool:
    """
    Test MongoDB connection and display connection status
    
    This function:
    1. Pings the MongoDB server
    2. Lists existing collections
    3. Provides troubleshooting information
    
    Returns:
        bool: True if connection successful, False otherwise
        
    NIST CSF: DE.CM-1 - Network monitoring
    """
    try:
        # Check if client is initialized
        if client is None:
            print("❌ MongoDB client is None - check your .env file")
            print("💡 Required: MONGODB_URI=mongodb+srv://...")
            return False
        
        # Ping the database server to verify connection
        # This is a lightweight operation that confirms connectivity
        client.admin.command('ping')
        print("✅ MongoDB connection successful!")
        print(f"📊 Connected to database: {MONGODB_DB_NAME}")
        
        # List existing collections for diagnostic purposes
        collections = db.list_collection_names()
        if collections:
            print(f"📁 Existing collections: {', '.join(collections)}")
        else:
            print("📁 No collections yet (will be created on first insert)")
        
        # Initialize indexes
        initialize_database()
        
        return True
        
    except ConnectionFailure as e:
        # Connection failed - likely network or credential issue
        print(f"❌ MongoDB connection failed: {e}")
        print("💡 Troubleshooting:")
        print("   1. Check MONGODB_URI in .env file")
        print("   2. Verify MongoDB Atlas whitelist includes your IP")
        print("   3. Confirm database user credentials are correct")
        return False
        
    except OperationFailure as e:
        # Operation failed - likely authentication issue
        print(f"❌ MongoDB authentication failed: {e}")
        print("💡 Check your database username and password")
        return False
        
    except Exception as e:
        # Unexpected error
        print(f"❌ Unexpected error testing connection: {e}")
        return False


def health_check() -> dict:
    """
    Perform database health check
    
    Returns:
        dict: Health status information including:
            - status: "healthy" or "unhealthy"
            - database: database name
            - collections: list of collections
            - connection: connection status
    
    Used by the /health endpoint for monitoring
    NIST CSF: DE.CM-1 - System monitoring
    """
    try:
        if client is None or db is None:
            return {
                "status": "unhealthy",
                "error": "Database not initialized",
                "database": None,
                "collections": []
            }
        
        # Ping to verify connection
        client.admin.command('ping')
        
        # Get collection information
        collections = db.list_collection_names()
        
        return {
            "status": "healthy",
            "database": MONGODB_DB_NAME,
            "collections": collections,
            "connection": "active"
        }
        
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e),
            "database": MONGODB_DB_NAME,
            "collections": []
        }


# ============================================================================
# CONNECTION CLEANUP
# ============================================================================

def close_connection():
    """
    Close MongoDB connection gracefully
    
    Should be called during application shutdown to properly
    release resources and close all connections in the pool.
    
    NIST CSF: PR.IP-3 - Configuration change control
    """
    if client:
        client.close()
        print("🔒 MongoDB connection closed")


# ============================================================================
# UTILITY FUNCTIONS
# ============================================================================

def get_collection_stats(collection_name: str) -> Optional[dict]:
    """
    Get statistics for a specific collection
    
    Args:
        collection_name: Name of the collection
        
    Returns:
        dict: Collection statistics or None if error
        
    Useful for monitoring and optimization
    """
    try:
        if db is None:
            return None
        
        stats = db.command("collStats", collection_name)
        
        return {
            "count": stats.get("count", 0),
            "size": stats.get("size", 0),
            "avgObjSize": stats.get("avgObjSize", 0),
            "storageSize": stats.get("storageSize", 0),
            "indexes": stats.get("nindexes", 0)
        }
        
    except Exception as e:
        print(f"Error getting collection stats: {e}")
        return None
