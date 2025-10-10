"""
Verify MongoDB User Schema
===========================
This script displays the actual schema of users in MongoDB
to confirm the password_updated_at field exists.
"""

import sys
import os
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import get_users_collection, close_connection
from bson import ObjectId


def display_user_schema():
    """Display actual user documents from MongoDB"""
    print("\n" + "=" * 80)
    print("MONGODB USER COLLECTION SCHEMA VERIFICATION")
    print("=" * 80)
    
    users_collection = get_users_collection()
    
    # Get total count
    total_users = users_collection.count_documents({})
    print(f"\n📊 Total users in database: {total_users}")
    
    if total_users == 0:
        print("⚠️  No users found in database")
        return
    
    # Get one sample user to show full schema
    print("\n" + "-" * 80)
    print("SAMPLE USER DOCUMENT (showing all fields):")
    print("-" * 80)
    
    sample_user = users_collection.find_one({})
    
    if sample_user:
        print(f"\n🆔 User ID: {sample_user.get('_id')}")
        print(f"👤 Username: {sample_user.get('username')}")
        print(f"📧 Email: {sample_user.get('email')}")
        print(f"📝 Full Name: {sample_user.get('full_name', 'N/A')}")
        print(f"🔐 Has Password Hash: {'✅' if sample_user.get('hashed_password') else '❌'}")
        print(f"📅 Created At: {sample_user.get('created_at')}")
        print(f"🔑 Password Updated At: {sample_user.get('password_updated_at')}")
        print(f"✅ Is Active: {sample_user.get('is_active', True)}")
        print(f"🕐 Last Login: {sample_user.get('last_login', 'Never')}")
        
        # Check if password_needs_update flag exists
        if 'password_needs_update' in sample_user:
            print(f"⚠️  Password Needs Update: {sample_user.get('password_needs_update')}")
    
    # Show all users with their password_updated_at timestamps
    print("\n" + "-" * 80)
    print("ALL USERS - PASSWORD UPDATE TIMESTAMPS:")
    print("-" * 80)
    
    all_users = users_collection.find({}, {
        'username': 1,
        'email': 1,
        'created_at': 1,
        'password_updated_at': 1,
        'is_active': 1
    }).sort('username', 1)
    
    print(f"\n{'Username':<20} {'Email':<30} {'Password Updated At':<30}")
    print("-" * 80)
    
    for user in all_users:
        username = user.get('username', 'N/A')
        email = user.get('email', 'N/A')
        pwd_updated = user.get('password_updated_at')
        
        if pwd_updated:
            if isinstance(pwd_updated, datetime):
                pwd_str = pwd_updated.strftime('%Y-%m-%d %H:%M:%S UTC')
            else:
                pwd_str = str(pwd_updated)
        else:
            pwd_str = '❌ MISSING'
        
        print(f"{username:<20} {email:<30} {pwd_str:<30}")
    
    # Check for users without the field
    print("\n" + "-" * 80)
    print("VALIDATION CHECK:")
    print("-" * 80)
    
    users_with_field = users_collection.count_documents({
        'password_updated_at': {'$exists': True}
    })
    users_without_field = users_collection.count_documents({
        'password_updated_at': {'$exists': False}
    })
    
    print(f"\n✅ Users WITH password_updated_at: {users_with_field}")
    print(f"❌ Users WITHOUT password_updated_at: {users_without_field}")
    
    if users_without_field == 0:
        print("\n🎉 SUCCESS: All users have the password_updated_at field!")
    else:
        print(f"\n⚠️  WARNING: {users_without_field} users are missing the password_updated_at field")
    
    # Check indexes
    print("\n" + "-" * 80)
    print("DATABASE INDEXES:")
    print("-" * 80)
    
    indexes = users_collection.list_indexes()
    print("\n📑 Indexes on 'users' collection:")
    for idx in indexes:
        print(f"  • {idx.get('name')}: {idx.get('key')}")
    
    print("\n" + "=" * 80)


if __name__ == "__main__":
    try:
        display_user_schema()
    except Exception as e:
        print(f"\n❌ Error: {str(e)}")
        import traceback
        traceback.print_exc()
    finally:
        close_connection()
        print("\n🔒 Database connection closed\n")

