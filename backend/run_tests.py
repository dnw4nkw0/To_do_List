#!/usr/bin/env python3
"""
Automated API Testing Script
=============================
Tests all API endpoints with authentication to verify functionality.

Run this after starting the backend server:
    python run_tests.py
"""

import requests
import json
from datetime import datetime, timedelta
from typing import Dict, Optional
import sys

# Configuration
API_BASE_URL = "http://localhost:8000"
TEST_USER = {
    "username": "testuser",
    "email": "test@example.com",
    "password": "Test123456",
    "full_name": "Test User"
}

class Colors:
    """Terminal colors for pretty output"""
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    END = '\033[0m'
    BOLD = '\033[1m'

class APITester:
    def __init__(self):
        self.base_url = API_BASE_URL
        self.token: Optional[str] = None
        self.user_id: Optional[str] = None
        self.todo_ids: list = []
        self.passed = 0
        self.failed = 0
        
    def log(self, message: str, status: str = "info"):
        """Print colored log message"""
        if status == "success":
            print(f"{Colors.GREEN}✓{Colors.END} {message}")
            self.passed += 1
        elif status == "error":
            print(f"{Colors.RED}✗{Colors.END} {message}")
            self.failed += 1
        elif status == "warning":
            print(f"{Colors.YELLOW}⚠{Colors.END} {message}")
        else:
            print(f"{Colors.BLUE}➜{Colors.END} {message}")
    
    def test_health(self):
        """Test health check endpoint"""
        self.log("Testing health check endpoint...", "info")
        try:
            response = requests.get(f"{self.base_url}/health")
            if response.status_code == 200:
                self.log("Health check passed", "success")
                return True
            else:
                self.log(f"Health check failed: {response.status_code}", "error")
                return False
        except Exception as e:
            self.log(f"Health check failed: {e}", "error")
            return False
    
    def test_register(self):
        """Test user registration"""
        self.log("Testing user registration...", "info")
        try:
            response = requests.post(
                f"{self.base_url}/api/auth/register",
                json=TEST_USER
            )
            if response.status_code == 201:
                data = response.json()
                self.user_id = data.get("_id")
                self.log(f"Registration successful (User ID: {self.user_id})", "success")
                return True
            elif response.status_code == 400 and "already registered" in response.text:
                self.log("User already exists (expected for repeated tests)", "warning")
                return True
            else:
                self.log(f"Registration failed: {response.status_code} - {response.text}", "error")
                return False
        except Exception as e:
            self.log(f"Registration failed: {e}", "error")
            return False
    
    def test_login(self):
        """Test user login and get JWT token"""
        self.log("Testing user login...", "info")
        try:
            response = requests.post(
                f"{self.base_url}/api/auth/login",
                data={
                    "username": TEST_USER["username"],
                    "password": TEST_USER["password"]
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"}
            )
            if response.status_code == 200:
                data = response.json()
                self.token = data.get("access_token")
                self.log(f"Login successful (Token: {self.token[:20]}...)", "success")
                return True
            else:
                self.log(f"Login failed: {response.status_code} - {response.text}", "error")
                return False
        except Exception as e:
            self.log(f"Login failed: {e}", "error")
            return False
    
    def test_get_current_user(self):
        """Test getting current user profile"""
        self.log("Testing get current user...", "info")
        try:
            response = requests.get(
                f"{self.base_url}/api/auth/me",
                headers={"Authorization": f"Bearer {self.token}"}
            )
            if response.status_code == 200:
                data = response.json()
                self.log(f"Got user profile: {data.get('username')}", "success")
                return True
            else:
                self.log(f"Get user failed: {response.status_code}", "error")
                return False
        except Exception as e:
            self.log(f"Get user failed: {e}", "error")
            return False
    
    def test_create_todo(self):
        """Test creating todos"""
        self.log("Testing todo creation...", "info")
        
        todos_to_create = [
            {
                "title": "Test Task 1",
                "description": "Urgent test task",
                "priority": "urgent",
                "status": "pending",
                "due_date": (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d"),
                "tags": ["test", "urgent"]
            },
            {
                "title": "Test Task 2",
                "description": "High priority task",
                "priority": "high",
                "status": "in_progress",
                "due_date": (datetime.now() + timedelta(days=2)).strftime("%Y-%m-%d"),
                "tags": ["test"]
            },
            {
                "title": "Test Task 3",
                "description": "Medium priority task",
                "priority": "medium",
                "due_date": (datetime.now() + timedelta(days=3)).strftime("%Y-%m-%d")
            }
        ]
        
        success_count = 0
        for todo in todos_to_create:
            try:
                response = requests.post(
                    f"{self.base_url}/api/todos",
                    json=todo,
                    headers={"Authorization": f"Bearer {self.token}"}
                )
                if response.status_code == 201:
                    data = response.json()
                    todo_id = data.get("_id")
                    self.todo_ids.append(todo_id)
                    self.log(f"Created todo: {todo['title']}", "success")
                    success_count += 1
                else:
                    self.log(f"Create todo failed: {response.status_code}", "error")
            except Exception as e:
                self.log(f"Create todo failed: {e}", "error")
        
        return success_count == len(todos_to_create)
    
    def test_get_todos(self):
        """Test getting all todos"""
        self.log("Testing get all todos...", "info")
        try:
            response = requests.get(
                f"{self.base_url}/api/todos",
                headers={"Authorization": f"Bearer {self.token}"}
            )
            if response.status_code == 200:
                data = response.json()
                self.log(f"Retrieved {len(data)} todos", "success")
                return True
            else:
                self.log(f"Get todos failed: {response.status_code}", "error")
                return False
        except Exception as e:
            self.log(f"Get todos failed: {e}", "error")
            return False
    
    def test_update_todo(self):
        """Test updating a todo"""
        if not self.todo_ids:
            self.log("No todos to update", "warning")
            return True
            
        self.log("Testing todo update...", "info")
        try:
            todo_id = self.todo_ids[0]
            response = requests.put(
                f"{self.base_url}/api/todos/{todo_id}",
                json={"completed": True},
                headers={"Authorization": f"Bearer {self.token}"}
            )
            if response.status_code == 200:
                self.log("Todo updated successfully", "success")
                return True
            else:
                self.log(f"Update todo failed: {response.status_code}", "error")
                return False
        except Exception as e:
            self.log(f"Update todo failed: {e}", "error")
            return False
    
    def test_get_calendar(self):
        """Test getting 14-day calendar"""
        self.log("Testing 14-day calendar endpoint...", "info")
        try:
            response = requests.get(
                f"{self.base_url}/api/calendar/14-days",
                headers={"Authorization": f"Bearer {self.token}"}
            )
            if response.status_code == 200:
                data = response.json()
                days_count = len(data.get("days", []))
                total_tasks = data.get("total_tasks", 0)
                self.log(f"Calendar retrieved: {days_count} days, {total_tasks} tasks", "success")
                return True
            else:
                self.log(f"Get calendar failed: {response.status_code}", "error")
                return False
        except Exception as e:
            self.log(f"Get calendar failed: {e}", "error")
            return False
    
    def test_get_stats(self):
        """Test getting user statistics"""
        self.log("Testing statistics endpoint...", "info")
        try:
            response = requests.get(
                f"{self.base_url}/api/stats/summary",
                headers={"Authorization": f"Bearer {self.token}"}
            )
            if response.status_code == 200:
                data = response.json()
                self.log(f"Stats: {data.get('total')} total, {data.get('completed')} completed", "success")
                return True
            else:
                self.log(f"Get stats failed: {response.status_code}", "error")
                return False
        except Exception as e:
            self.log(f"Get stats failed: {e}", "error")
            return False
    
    def test_delete_todo(self):
        """Test deleting a todo"""
        if not self.todo_ids:
            self.log("No todos to delete", "warning")
            return True
            
        self.log("Testing todo deletion...", "info")
        try:
            todo_id = self.todo_ids.pop()
            response = requests.delete(
                f"{self.base_url}/api/todos/{todo_id}",
                headers={"Authorization": f"Bearer {self.token}"}
            )
            if response.status_code == 200:
                self.log("Todo deleted successfully", "success")
                return True
            else:
                self.log(f"Delete todo failed: {response.status_code}", "error")
                return False
        except Exception as e:
            self.log(f"Delete todo failed: {e}", "error")
            return False
    
    def cleanup(self):
        """Clean up test data"""
        self.log("Cleaning up test todos...", "info")
        for todo_id in self.todo_ids:
            try:
                requests.delete(
                    f"{self.base_url}/api/todos/{todo_id}",
                    headers={"Authorization": f"Bearer {self.token}"}
                )
            except:
                pass
        self.log("Cleanup complete", "success")
    
    def run_all_tests(self):
        """Run all tests"""
        print(f"\n{Colors.BOLD}{'='*60}{Colors.END}")
        print(f"{Colors.BOLD}Starting API Tests{Colors.END}")
        print(f"{Colors.BOLD}{'='*60}{Colors.END}\n")
        
        # Test sequence
        tests = [
            ("Health Check", self.test_health),
            ("User Registration", self.test_register),
            ("User Login", self.test_login),
            ("Get Current User", self.test_get_current_user),
            ("Create Todos", self.test_create_todo),
            ("Get All Todos", self.test_get_todos),
            ("Update Todo", self.test_update_todo),
            ("Get 14-Day Calendar", self.test_get_calendar),
            ("Get Statistics", self.test_get_stats),
            ("Delete Todo", self.test_delete_todo),
        ]
        
        for test_name, test_func in tests:
            print(f"\n{Colors.BOLD}[{test_name}]{Colors.END}")
            test_func()
        
        # Cleanup
        print(f"\n{Colors.BOLD}[Cleanup]{Colors.END}")
        self.cleanup()
        
        # Summary
        print(f"\n{Colors.BOLD}{'='*60}{Colors.END}")
        print(f"{Colors.BOLD}Test Summary{Colors.END}")
        print(f"{Colors.BOLD}{'='*60}{Colors.END}")
        print(f"{Colors.GREEN}Passed: {self.passed}{Colors.END}")
        print(f"{Colors.RED}Failed: {self.failed}{Colors.END}")
        print(f"Total: {self.passed + self.failed}")
        
        if self.failed == 0:
            print(f"\n{Colors.GREEN}{Colors.BOLD}✓ All tests passed!{Colors.END}\n")
            return 0
        else:
            print(f"\n{Colors.RED}{Colors.BOLD}✗ Some tests failed{Colors.END}\n")
            return 1

if __name__ == "__main__":
    tester = APITester()
    exit_code = tester.run_all_tests()
    sys.exit(exit_code)

