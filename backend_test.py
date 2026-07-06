#!/usr/bin/env python3
"""
Backend API Test Suite for Dhangro - Software Items & Academy Items
Tests the newly added collections and public endpoints
"""

import requests
import json
import sys
from typing import Dict, Any, Optional

# Base URL from environment
BASE_URL = "https://lead-webinar-hub.preview.emergentagent.com/api"

# Admin credentials
ADMIN_EMAIL = "admin@dhangro.com"
ADMIN_PASSWORD = "Admin@12345"

# Global token storage
auth_token: Optional[str] = None

# Test results tracking
tests_passed = 0
tests_failed = 0
test_results = []


def log_test(name: str, passed: bool, message: str = ""):
    """Log test result"""
    global tests_passed, tests_failed
    status = "✅ PASS" if passed else "❌ FAIL"
    result = f"{status}: {name}"
    if message:
        result += f" - {message}"
    print(result)
    test_results.append({"name": name, "passed": passed, "message": message})
    if passed:
        tests_passed += 1
    else:
        tests_failed += 1


def admin_login() -> bool:
    """Login as admin and get token"""
    global auth_token
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            auth_token = data.get("token")
            if auth_token:
                log_test("Admin Login", True, f"Token received")
                return True
            else:
                log_test("Admin Login", False, "No token in response")
                return False
        else:
            log_test("Admin Login", False, f"Status {response.status_code}: {response.text}")
            return False
    except Exception as e:
        log_test("Admin Login", False, f"Exception: {str(e)}")
        return False


def get_headers(with_auth: bool = True) -> Dict[str, str]:
    """Get request headers"""
    headers = {"Content-Type": "application/json"}
    if with_auth and auth_token:
        headers["Authorization"] = f"Bearer {auth_token}"
    return headers


# ===== SOFTWARE ITEMS TESTS =====

def test_software_items_list():
    """Test GET /api/software-items - should return seeded items"""
    try:
        response = requests.get(f"{BASE_URL}/software-items", headers=get_headers(), timeout=10)
        if response.status_code == 200:
            items = response.json()
            if isinstance(items, list) and len(items) >= 5:
                # Check for seeded items
                names = [item.get("name", "") for item in items]
                expected = ["Billing", "Tally", "Taxation", "POS", "CRM"]
                found = sum(1 for exp in expected if any(exp in name for name in names))
                if found >= 4:
                    log_test("GET /api/software-items", True, f"Found {len(items)} items including seeded ones")
                    return items
                else:
                    log_test("GET /api/software-items", False, f"Expected seeded items not found")
                    return items
            else:
                log_test("GET /api/software-items", False, f"Expected list with 5+ items, got {len(items) if isinstance(items, list) else 'not a list'}")
                return []
        else:
            log_test("GET /api/software-items", False, f"Status {response.status_code}: {response.text[:200]}")
            return []
    except Exception as e:
        log_test("GET /api/software-items", False, f"Exception: {str(e)}")
        return []


def test_software_items_create():
    """Test POST /api/software-items - create new item"""
    try:
        payload = {
            "name": "Test Software",
            "slug": "test-software",
            "description": "Test software for automated testing",
            "category": "utility",
            "version": "1.0.0",
            "size": "10 MB",
            "platform": "Windows",
            "iconUrl": "🧪",
            "downloadUrl": "https://example.com/setup.exe",
            "price": 999,
            "isFree": False,
            "active": True,
            "order": 99,
            "features": ["Feature A", "Feature B"]
        }
        response = requests.post(f"{BASE_URL}/software-items", json=payload, headers=get_headers(), timeout=10)
        if response.status_code == 200:
            data = response.json()
            if data.get("id") and data.get("name") == "Test Software":
                log_test("POST /api/software-items", True, f"Created item with id: {data.get('id')}")
                return data
            else:
                log_test("POST /api/software-items", False, f"Response missing id or name: {data}")
                return None
        else:
            log_test("POST /api/software-items", False, f"Status {response.status_code}: {response.text[:200]}")
            return None
    except Exception as e:
        log_test("POST /api/software-items", False, f"Exception: {str(e)}")
        return None


def test_software_items_update(item_id: str):
    """Test PUT /api/software-items/<id> - update item"""
    try:
        payload = {"price": 1999}
        response = requests.put(f"{BASE_URL}/software-items/{item_id}", json=payload, headers=get_headers(), timeout=10)
        if response.status_code == 200:
            data = response.json()
            if data.get("price") == 1999:
                log_test("PUT /api/software-items/<id>", True, f"Updated price to 1999")
                return True
            else:
                log_test("PUT /api/software-items/<id>", False, f"Price not updated: {data.get('price')}")
                return False
        else:
            log_test("PUT /api/software-items/<id>", False, f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("PUT /api/software-items/<id>", False, f"Exception: {str(e)}")
        return False


def test_software_items_delete(item_id: str):
    """Test DELETE /api/software-items/<id> - delete item"""
    try:
        response = requests.delete(f"{BASE_URL}/software-items/{item_id}", headers=get_headers(), timeout=10)
        if response.status_code == 200:
            data = response.json()
            if data.get("ok"):
                log_test("DELETE /api/software-items/<id>", True, "Item deleted successfully")
                return True
            else:
                log_test("DELETE /api/software-items/<id>", False, f"Response: {data}")
                return False
        else:
            log_test("DELETE /api/software-items/<id>", False, f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("DELETE /api/software-items/<id>", False, f"Exception: {str(e)}")
        return False


def test_software_items_auth():
    """Test that software-items endpoints require auth"""
    try:
        response = requests.get(f"{BASE_URL}/software-items", headers=get_headers(with_auth=False), timeout=10)
        if response.status_code == 401:
            log_test("Software Items Auth Check", True, "Correctly returns 401 without token")
            return True
        else:
            log_test("Software Items Auth Check", False, f"Expected 401, got {response.status_code}")
            return False
    except Exception as e:
        log_test("Software Items Auth Check", False, f"Exception: {str(e)}")
        return False


# ===== ACADEMY ITEMS TESTS =====

def test_academy_items_list():
    """Test GET /api/academy-items - should return seeded items"""
    try:
        response = requests.get(f"{BASE_URL}/academy-items", headers=get_headers(), timeout=10)
        if response.status_code == 200:
            items = response.json()
            if isinstance(items, list) and len(items) >= 6:
                log_test("GET /api/academy-items", True, f"Found {len(items)} items")
                return items
            else:
                log_test("GET /api/academy-items", False, f"Expected list with 6+ items, got {len(items) if isinstance(items, list) else 'not a list'}")
                return []
        else:
            log_test("GET /api/academy-items", False, f"Status {response.status_code}: {response.text[:200]}")
            return []
    except Exception as e:
        log_test("GET /api/academy-items", False, f"Exception: {str(e)}")
        return []


def test_academy_items_create():
    """Test POST /api/academy-items - create new item"""
    try:
        payload = {
            "title": "Test Course",
            "slug": "test-course",
            "description": "Test course for automated testing",
            "contentType": "video",
            "category": "loans",
            "level": "Beginner",
            "duration": "10 min",
            "videoUrl": "https://www.youtube.com/embed/test",
            "instructor": "Test Instructor",
            "price": 0,
            "isFree": True,
            "active": True,
            "order": 99,
            "tags": ["test", "automation"]
        }
        response = requests.post(f"{BASE_URL}/academy-items", json=payload, headers=get_headers(), timeout=10)
        if response.status_code == 200:
            data = response.json()
            if data.get("id") and data.get("title") == "Test Course":
                log_test("POST /api/academy-items", True, f"Created item with id: {data.get('id')}")
                return data
            else:
                log_test("POST /api/academy-items", False, f"Response missing id or title: {data}")
                return None
        else:
            log_test("POST /api/academy-items", False, f"Status {response.status_code}: {response.text[:200]}")
            return None
    except Exception as e:
        log_test("POST /api/academy-items", False, f"Exception: {str(e)}")
        return None


def test_academy_items_update(item_id: str):
    """Test PUT /api/academy-items/<id> - update item"""
    try:
        payload = {"title": "Updated Test Course"}
        response = requests.put(f"{BASE_URL}/academy-items/{item_id}", json=payload, headers=get_headers(), timeout=10)
        if response.status_code == 200:
            data = response.json()
            if data.get("title") == "Updated Test Course":
                log_test("PUT /api/academy-items/<id>", True, "Updated title successfully")
                return True
            else:
                log_test("PUT /api/academy-items/<id>", False, f"Title not updated: {data.get('title')}")
                return False
        else:
            log_test("PUT /api/academy-items/<id>", False, f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("PUT /api/academy-items/<id>", False, f"Exception: {str(e)}")
        return False


def test_academy_items_delete(item_id: str):
    """Test DELETE /api/academy-items/<id> - delete item"""
    try:
        response = requests.delete(f"{BASE_URL}/academy-items/{item_id}", headers=get_headers(), timeout=10)
        if response.status_code == 200:
            data = response.json()
            if data.get("ok"):
                log_test("DELETE /api/academy-items/<id>", True, "Item deleted successfully")
                return True
            else:
                log_test("DELETE /api/academy-items/<id>", False, f"Response: {data}")
                return False
        else:
            log_test("DELETE /api/academy-items/<id>", False, f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("DELETE /api/academy-items/<id>", False, f"Exception: {str(e)}")
        return False


# ===== PUBLIC ENDPOINTS TESTS =====

def test_public_software_items():
    """Test GET /api/public/software-items - should return only active items"""
    try:
        response = requests.get(f"{BASE_URL}/public/software-items", timeout=10)
        if response.status_code == 200:
            items = response.json()
            if isinstance(items, list):
                # Check that all items have expected fields
                if items:
                    first = items[0]
                    required_fields = ["id", "name", "slug", "description", "category", "version", "size", "platform", "iconUrl", "downloadUrl", "price", "isFree", "features", "order"]
                    missing = [f for f in required_fields if f not in first]
                    if not missing:
                        log_test("GET /api/public/software-items", True, f"Found {len(items)} active items with correct fields")
                        return items
                    else:
                        log_test("GET /api/public/software-items", False, f"Missing fields: {missing}")
                        return items
                else:
                    log_test("GET /api/public/software-items", True, "Empty list (no active items)")
                    return []
            else:
                log_test("GET /api/public/software-items", False, f"Expected list, got {type(items)}")
                return []
        else:
            log_test("GET /api/public/software-items", False, f"Status {response.status_code}: {response.text[:200]}")
            return []
    except Exception as e:
        log_test("GET /api/public/software-items", False, f"Exception: {str(e)}")
        return []


def test_public_academy_items():
    """Test GET /api/public/academy-items - should return only active items"""
    try:
        response = requests.get(f"{BASE_URL}/public/academy-items", timeout=10)
        if response.status_code == 200:
            items = response.json()
            if isinstance(items, list):
                # Check that all items have expected fields
                if items:
                    first = items[0]
                    required_fields = ["id", "title", "slug", "description", "contentType", "category", "level", "duration", "videoUrl", "instructor", "price", "isFree", "tags", "order"]
                    missing = [f for f in required_fields if f not in first]
                    if not missing:
                        log_test("GET /api/public/academy-items", True, f"Found {len(items)} active items with correct fields")
                        return items
                    else:
                        log_test("GET /api/public/academy-items", False, f"Missing fields: {missing}")
                        return items
                else:
                    log_test("GET /api/public/academy-items", True, "Empty list (no active items)")
                    return []
            else:
                log_test("GET /api/public/academy-items", False, f"Expected list, got {type(items)}")
                return []
        else:
            log_test("GET /api/public/academy-items", False, f"Status {response.status_code}: {response.text[:200]}")
            return []
    except Exception as e:
        log_test("GET /api/public/academy-items", False, f"Exception: {str(e)}")
        return []


def test_active_filtering():
    """Test that inactive items don't appear in public endpoints"""
    try:
        # Create a software item with active=false
        payload = {
            "name": "Inactive Test Software",
            "slug": "inactive-test",
            "description": "Should not appear in public list",
            "category": "test",
            "version": "1.0.0",
            "size": "1 MB",
            "platform": "Test",
            "iconUrl": "🚫",
            "downloadUrl": "",
            "price": 0,
            "isFree": True,
            "active": False,
            "order": 999,
            "features": []
        }
        create_response = requests.post(f"{BASE_URL}/software-items", json=payload, headers=get_headers(), timeout=10)
        if create_response.status_code != 200:
            log_test("Active Filtering Test", False, f"Failed to create inactive item: {create_response.status_code}")
            return False
        
        created_item = create_response.json()
        item_id = created_item.get("id")
        
        # Check public endpoint
        public_response = requests.get(f"{BASE_URL}/public/software-items", timeout=10)
        if public_response.status_code == 200:
            public_items = public_response.json()
            inactive_found = any(item.get("id") == item_id for item in public_items)
            
            # Clean up
            requests.delete(f"{BASE_URL}/software-items/{item_id}", headers=get_headers(), timeout=10)
            
            if not inactive_found:
                log_test("Active Filtering Test", True, "Inactive item correctly excluded from public endpoint")
                return True
            else:
                log_test("Active Filtering Test", False, "Inactive item appeared in public endpoint")
                return False
        else:
            log_test("Active Filtering Test", False, f"Public endpoint failed: {public_response.status_code}")
            return False
    except Exception as e:
        log_test("Active Filtering Test", False, f"Exception: {str(e)}")
        return False


# ===== REGRESSION TESTS =====

def test_public_services_all():
    """Test GET /api/public/services-all - regression test"""
    try:
        response = requests.get(f"{BASE_URL}/public/services-all", timeout=10)
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                log_test("GET /api/public/services-all (regression)", True, f"Returns list with {len(data)} items")
                return True
            else:
                log_test("GET /api/public/services-all (regression)", False, f"Expected list, got {type(data)}")
                return False
        else:
            log_test("GET /api/public/services-all (regression)", False, f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("GET /api/public/services-all (regression)", False, f"Exception: {str(e)}")
        return False


def test_public_categories():
    """Test GET /api/public/categories - regression test"""
    try:
        response = requests.get(f"{BASE_URL}/public/categories", timeout=10)
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                log_test("GET /api/public/categories (regression)", True, f"Returns list with {len(data)} items")
                return True
            else:
                log_test("GET /api/public/categories (regression)", False, f"Expected list, got {type(data)}")
                return False
        else:
            log_test("GET /api/public/categories (regression)", False, f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("GET /api/public/categories (regression)", False, f"Exception: {str(e)}")
        return False


def test_public_loan_offer():
    """Test GET /api/public/loan-offer - regression test"""
    try:
        response = requests.get(f"{BASE_URL}/public/loan-offer", timeout=10)
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, dict):
                log_test("GET /api/public/loan-offer (regression)", True, "Returns object")
                return True
            else:
                log_test("GET /api/public/loan-offer (regression)", False, f"Expected object, got {type(data)}")
                return False
        else:
            log_test("GET /api/public/loan-offer (regression)", False, f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("GET /api/public/loan-offer (regression)", False, f"Exception: {str(e)}")
        return False


# ===== MAIN TEST RUNNER =====

def main():
    """Run all tests"""
    print("=" * 80)
    print("DHANGRO BACKEND API TESTS - Software Items & Academy Items")
    print("=" * 80)
    print()
    
    # Step 1: Admin login
    print("🔐 Step 1: Admin Authentication")
    print("-" * 80)
    if not admin_login():
        print("\n❌ CRITICAL: Admin login failed. Cannot proceed with tests.")
        sys.exit(1)
    print()
    
    # Step 2: Software Items CRUD
    print("💻 Step 2: Software Items CRUD Tests")
    print("-" * 80)
    test_software_items_auth()
    software_items = test_software_items_list()
    created_software = test_software_items_create()
    if created_software:
        test_software_items_update(created_software["id"])
        test_software_items_delete(created_software["id"])
    print()
    
    # Step 3: Academy Items CRUD
    print("🎓 Step 3: Academy Items CRUD Tests")
    print("-" * 80)
    academy_items = test_academy_items_list()
    created_academy = test_academy_items_create()
    if created_academy:
        test_academy_items_update(created_academy["id"])
        test_academy_items_delete(created_academy["id"])
    print()
    
    # Step 4: Public Endpoints
    print("🌐 Step 4: Public Endpoints Tests")
    print("-" * 80)
    test_public_software_items()
    test_public_academy_items()
    test_active_filtering()
    print()
    
    # Step 5: Regression Tests
    print("🔄 Step 5: Regression Tests")
    print("-" * 80)
    test_public_services_all()
    test_public_categories()
    test_public_loan_offer()
    print()
    
    # Summary
    print("=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    print(f"✅ Passed: {tests_passed}")
    print(f"❌ Failed: {tests_failed}")
    print(f"📊 Total:  {tests_passed + tests_failed}")
    print()
    
    if tests_failed > 0:
        print("❌ SOME TESTS FAILED")
        print("\nFailed tests:")
        for result in test_results:
            if not result["passed"]:
                print(f"  - {result['name']}: {result['message']}")
        sys.exit(1)
    else:
        print("✅ ALL TESTS PASSED")
        sys.exit(0)


if __name__ == "__main__":
    main()
