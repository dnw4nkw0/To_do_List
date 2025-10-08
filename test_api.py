"""
Simple script to test the To-Do API endpoints
Run this after starting your FastAPI server
"""

import requests
import json
from time import sleep

BASE_URL = "http://127.0.0.1:8000"

def print_response(title, response):
    """Pretty print API response"""
    print(f"\n{'='*60}")
    print(f"🧪 {title}")
    print(f"{'='*60}")
    print(f"Status Code: {response.status_code}")
    try:
        print(f"Response: {json.dumps(response.json(), indent=2)}")
    except:
        print(f"Response: {response.text}")
    print(f"{'='*60}\n")

def test_api():
    """Test all API endpoints"""
    
    print("🚀 Starting API Tests...\n")
    
    # 1. Test root endpoint
    response = requests.get(f"{BASE_URL}/")
    print_response("Test 1: GET / (Root Endpoint)", response)
    sleep(0.5)
    
    # 2. Test health endpoint
    response = requests.get(f"{BASE_URL}/health")
    print_response("Test 2: GET /health (Health Check)", response)
    sleep(0.5)
    
    # 3. Create first todo
    todo1_data = {
        "title": "Buy groceries",
        "description": "Milk, eggs, bread, and cheese",
        "completed": False
    }
    response = requests.post(f"{BASE_URL}/todos", json=todo1_data)
    print_response("Test 3: POST /todos (Create Todo #1)", response)
    todo1_id = response.json().get("id") if response.status_code == 201 else None
    sleep(0.5)
    
    # 4. Create second todo
    todo2_data = {
        "title": "Complete Python homework",
        "description": "Finish the FastAPI assignment",
        "completed": False
    }
    response = requests.post(f"{BASE_URL}/todos", json=todo2_data)
    print_response("Test 4: POST /todos (Create Todo #2)", response)
    todo2_id = response.json().get("id") if response.status_code == 201 else None
    sleep(0.5)
    
    # 5. Create third todo (already completed)
    todo3_data = {
        "title": "Learn MongoDB",
        "description": "Study MongoDB basics and integration",
        "completed": True
    }
    response = requests.post(f"{BASE_URL}/todos", json=todo3_data)
    print_response("Test 5: POST /todos (Create Todo #3 - Completed)", response)
    todo3_id = response.json().get("id") if response.status_code == 201 else None
    sleep(0.5)
    
    # 6. Get all todos
    response = requests.get(f"{BASE_URL}/todos")
    print_response("Test 6: GET /todos (Get All Todos)", response)
    sleep(0.5)
    
    # 7. Get completed todos only
    response = requests.get(f"{BASE_URL}/todos?completed=true")
    print_response("Test 7: GET /todos?completed=true (Filter Completed)", response)
    sleep(0.5)
    
    # 8. Get pending todos only
    response = requests.get(f"{BASE_URL}/todos?completed=false")
    print_response("Test 8: GET /todos?completed=false (Filter Pending)", response)
    sleep(0.5)
    
    # 9. Get single todo
    if todo1_id:
        response = requests.get(f"{BASE_URL}/todos/{todo1_id}")
        print_response(f"Test 9: GET /todos/{todo1_id} (Get Single Todo)", response)
        sleep(0.5)
    
    # 10. Update a todo (mark as completed)
    if todo1_id:
        update_data = {"completed": True}
        response = requests.put(f"{BASE_URL}/todos/{todo1_id}", json=update_data)
        print_response(f"Test 10: PUT /todos/{todo1_id} (Update Todo)", response)
        sleep(0.5)
    
    # 11. Get statistics
    response = requests.get(f"{BASE_URL}/todos/stats/summary")
    print_response("Test 11: GET /todos/stats/summary (Get Statistics)", response)
    sleep(0.5)
    
    # 12. Delete a todo
    if todo2_id:
        response = requests.delete(f"{BASE_URL}/todos/{todo2_id}")
        print_response(f"Test 12: DELETE /todos/{todo2_id} (Delete Todo)", response)
        sleep(0.5)
    
    # 13. Verify deletion
    response = requests.get(f"{BASE_URL}/todos")
    print_response("Test 13: GET /todos (Verify Deletion)", response)
    
    # 14. Final statistics
    response = requests.get(f"{BASE_URL}/todos/stats/summary")
    print_response("Test 14: GET /todos/stats/summary (Final Statistics)", response)
    
    print("\n✅ API Testing Complete!\n")

if __name__ == "__main__":
    try:
        test_api()
    except requests.exceptions.ConnectionError:
        print("\n❌ Error: Could not connect to the API")
        print("💡 Make sure the FastAPI server is running:")
        print("   uvicorn app.Main:app --reload\n")
    except Exception as e:
        print(f"\n❌ Error occurred: {e}\n")

