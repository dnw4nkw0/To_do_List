"""
Database Migration: Add password_updated_at field to existing users
====================================================================
This script adds the password_updated_at field to all existing users in MongoDB.
For existing users, it sets the value to their created_at timestamp.

Run this script once to migrate existing data.
"""

import sys
import os
from datetime import datetime, timezone

# Add the backend directory to the Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import get_users_collection, test_connection, close_connection


def migrate_password_updated_at():
    """
    Add password_updated_at field to all existing users
    """
    print("=" * 70)
    print("DATABASE MIGRATION: Add password_updated_at field")
    print("=" * 70)
    
    # Test database connection
    print("\n[1/4] Testing database connection...")
    if not test_connection():
        print("❌ Failed to connect to database")
        return False
    print("✅ Database connection successful")
    
    # Get users collection
    print("\n[2/4] Accessing users collection...")
    users_collection = get_users_collection()
    
    # Count users without password_updated_at field
    users_without_field = users_collection.count_documents({
        "password_updated_at": {"$exists": False}
    })
    
    print(f"📊 Found {users_without_field} users without password_updated_at field")
    
    if users_without_field == 0:
        print("✅ All users already have password_updated_at field")
        return True
    
    # Update users
    print(f"\n[3/4] Migrating {users_without_field} users...")
    
    # Get all users without the field
    users_to_update = users_collection.find({
        "password_updated_at": {"$exists": False}
    })
    
    updated_count = 0
    error_count = 0
    
    for user in users_to_update:
        try:
            # Use created_at as the initial password_updated_at value
            # This assumes the password was set when the account was created
            password_updated_at = user.get("created_at", datetime.now(timezone.utc))
            
            result = users_collection.update_one(
                {"_id": user["_id"]},
                {"$set": {"password_updated_at": password_updated_at}}
            )
            
            if result.modified_count > 0:
                updated_count += 1
                username = user.get("username", "unknown")
                print(f"  ✓ Updated user: {username}")
        
        except Exception as e:
            error_count += 1
            username = user.get("username", "unknown")
            print(f"  ✗ Failed to update user {username}: {str(e)}")
    
    print(f"\n[4/4] Migration complete!")
    print(f"  ✅ Successfully updated: {updated_count} users")
    if error_count > 0:
        print(f"  ⚠️  Errors: {error_count} users")
    
    # Verify migration
    print("\n[5/5] Verifying migration...")
    remaining = users_collection.count_documents({
        "password_updated_at": {"$exists": False}
    })
    
    if remaining == 0:
        print("✅ Migration verification successful - all users have password_updated_at field")
        
        # Create index for password_updated_at
        print("\n[6/6] Creating index for password_updated_at...")
        try:
            users_collection.create_index("password_updated_at")
            print("✅ Index created successfully")
        except Exception as e:
            print(f"⚠️  Index creation failed (may already exist): {str(e)}")
        
        return True
    else:
        print(f"⚠️  {remaining} users still missing password_updated_at field")
        return False


def verify_migration():
    """
    Verify that all users have the password_updated_at field
    """
    print("\n" + "=" * 70)
    print("VERIFICATION: Checking password_updated_at field")
    print("=" * 70)
    
    users_collection = get_users_collection()
    
    total_users = users_collection.count_documents({})
    users_with_field = users_collection.count_documents({
        "password_updated_at": {"$exists": True}
    })
    users_without_field = users_collection.count_documents({
        "password_updated_at": {"$exists": False}
    })
    
    print(f"\n📊 Database Statistics:")
    print(f"  Total users: {total_users}")
    print(f"  Users with password_updated_at: {users_with_field}")
    print(f"  Users without password_updated_at: {users_without_field}")
    
    if users_without_field == 0 and total_users > 0:
        print("\n✅ All users have password_updated_at field")
        
        # Show sample data
        print("\n📋 Sample user data:")
        sample_user = users_collection.find_one({}, {
            "username": 1,
            "created_at": 1,
            "password_updated_at": 1
        })
        
        if sample_user:
            print(f"  Username: {sample_user.get('username')}")
            print(f"  Created at: {sample_user.get('created_at')}")
            print(f"  Password updated at: {sample_user.get('password_updated_at')}")
        
        return True
    elif total_users == 0:
        print("\n⚠️  No users found in database")
        return True
    else:
        print("\n❌ Some users are missing password_updated_at field")
        return False


if __name__ == "__main__":
    try:
        print("\n🚀 Starting database migration...\n")
        
        # Run migration
        success = migrate_password_updated_at()
        
        if success:
            # Verify migration
            verify_migration()
            print("\n" + "=" * 70)
            print("✅ MIGRATION COMPLETED SUCCESSFULLY")
            print("=" * 70)
        else:
            print("\n" + "=" * 70)
            print("❌ MIGRATION FAILED")
            print("=" * 70)
            sys.exit(1)
    
    except Exception as e:
        print(f"\n❌ Migration error: {str(e)}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
    
    finally:
        # Close database connection
        close_connection()
        print("\n🔒 Database connection closed\n")

