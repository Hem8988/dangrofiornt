#!/usr/bin/env python3
"""
Dhangro Backend API Test Suite
Tests all backend endpoints systematically
"""

import requests
import json
import sys
from datetime import datetime, timedelta

# Base URL from environment
BASE_URL = "https://lead-webinar-hub.preview.emergentagent.com/api"

# Test results tracking
results = {
    "auth": {"passed": 0, "failed": 0, "details": []},
    "public": {"passed": 0, "failed": 0, "details": []},
    "lead_capture": {"passed": 0, "failed": 0, "details": []},
    "facebook_webhook": {"passed": 0, "failed": 0, "details": []},
    "crud": {"passed": 0, "failed": 0, "details": []},
    "settings": {"passed": 0, "failed": 0, "details": []},
    "stats": {"passed": 0, "failed": 0, "details": []},
}

# Global token storage
auth_token = None
created_webinar_id = None
verify_token = None

def log_result(category, test_name, passed, message="", response_data=None):
    """Log test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status}: {test_name}")
    if message:
        print(f"   {message}")
    if response_data and not passed:
        print(f"   Response: {json.dumps(response_data, indent=2)[:500]}")
    
    results[category]["details"].append({
        "test": test_name,
        "passed": passed,
        "message": message
    })
    if passed:
        results[category]["passed"] += 1
    else:
        results[category]["failed"] += 1

def test_auth():
    """Test authentication endpoints"""
    global auth_token
    print("\n" + "="*60)
    print("TESTING: AUTH ENDPOINTS")
    print("="*60)
    
    # Test 1: Login with valid credentials
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"email": "admin@dhangro.com", "password": "Admin@12345"},
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            if "token" in data and "user" in data:
                auth_token = data["token"]
                if "password" not in data["user"]:
                    log_result("auth", "POST /api/auth/login (valid credentials)", True, 
                              f"Token received, user: {data['user'].get('email')}")
                else:
                    log_result("auth", "POST /api/auth/login (valid credentials)", False, 
                              "Password field should not be in user response", data)
            else:
                log_result("auth", "POST /api/auth/login (valid credentials)", False, 
                          "Missing token or user in response", data)
        else:
            log_result("auth", "POST /api/auth/login (valid credentials)", False, 
                      f"Expected 200, got {response.status_code}", response.json())
    except Exception as e:
        log_result("auth", "POST /api/auth/login (valid credentials)", False, f"Exception: {str(e)}")
    
    # Test 2: Login with invalid password
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"email": "admin@dhangro.com", "password": "WrongPassword"},
            timeout=10
        )
        if response.status_code == 401:
            log_result("auth", "POST /api/auth/login (invalid password)", True, 
                      "Correctly returned 401")
        else:
            log_result("auth", "POST /api/auth/login (invalid password)", False, 
                      f"Expected 401, got {response.status_code}", response.json())
    except Exception as e:
        log_result("auth", "POST /api/auth/login (invalid password)", False, f"Exception: {str(e)}")
    
    # Test 3: GET /auth/me with token
    if auth_token:
        try:
            response = requests.get(
                f"{BASE_URL}/auth/me",
                headers={"Authorization": f"Bearer {auth_token}"},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if "email" in data and "password" not in data:
                    log_result("auth", "GET /api/auth/me (with token)", True, 
                              f"User data received: {data.get('email')}")
                else:
                    log_result("auth", "GET /api/auth/me (with token)", False, 
                              "Password field should not be present", data)
            else:
                log_result("auth", "GET /api/auth/me (with token)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("auth", "GET /api/auth/me (with token)", False, f"Exception: {str(e)}")
    
    # Test 4: POST /auth/logout
    if auth_token:
        try:
            response = requests.post(
                f"{BASE_URL}/auth/logout",
                headers={"Authorization": f"Bearer {auth_token}"},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if data.get("ok") == True:
                    log_result("auth", "POST /api/auth/logout", True, "Logout successful")
                    # Re-login for subsequent tests
                    login_resp = requests.post(
                        f"{BASE_URL}/auth/login",
                        json={"email": "admin@dhangro.com", "password": "Admin@12345"},
                        timeout=10
                    )
                    if login_resp.status_code == 200:
                        auth_token = login_resp.json()["token"]
                else:
                    log_result("auth", "POST /api/auth/logout", False, 
                              "Expected {ok: true}", data)
            else:
                log_result("auth", "POST /api/auth/logout", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("auth", "POST /api/auth/logout", False, f"Exception: {str(e)}")

def test_public_endpoints():
    """Test public endpoints"""
    print("\n" + "="*60)
    print("TESTING: PUBLIC ENDPOINTS")
    print("="*60)
    
    # Test 1: GET /public/services
    try:
        response = requests.get(f"{BASE_URL}/public/services", timeout=10)
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                active_count = sum(1 for s in data if s.get("active") and s.get("showOnWebsite"))
                if active_count == 10:
                    log_result("public", "GET /api/public/services", True, 
                              f"Returned {active_count} active services")
                else:
                    log_result("public", "GET /api/public/services", False, 
                              f"Expected 10 active services, got {active_count}")
            else:
                log_result("public", "GET /api/public/services", False, 
                          "Expected array response", data)
        else:
            log_result("public", "GET /api/public/services", False, 
                      f"Expected 200, got {response.status_code}", response.json())
    except Exception as e:
        log_result("public", "GET /api/public/services", False, f"Exception: {str(e)}")
    
    # Test 2: GET /public/categories
    try:
        response = requests.get(f"{BASE_URL}/public/categories", timeout=10)
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list) and len(data) == 6:
                expected_slugs = ['fintech', 'loans', 'insurance', 'taxation', 'software', 'academy']
                actual_slugs = [c.get('slug') for c in data]
                if all(slug in actual_slugs for slug in expected_slugs):
                    log_result("public", "GET /api/public/categories", True, 
                              f"Returned 6 categories: {', '.join(actual_slugs)}")
                else:
                    log_result("public", "GET /api/public/categories", False, 
                              f"Missing expected categories. Got: {actual_slugs}")
            else:
                log_result("public", "GET /api/public/categories", False, 
                          f"Expected 6 categories, got {len(data) if isinstance(data, list) else 'non-array'}")
        else:
            log_result("public", "GET /api/public/categories", False, 
                      f"Expected 200, got {response.status_code}", response.json())
    except Exception as e:
        log_result("public", "GET /api/public/categories", False, f"Exception: {str(e)}")
    
    # Test 3: GET /public/menus
    try:
        response = requests.get(f"{BASE_URL}/public/menus", timeout=10)
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list) and len(data) >= 1:
                # Check if sorted by order
                orders = [m.get('order', 0) for m in data]
                is_sorted = orders == sorted(orders)
                if is_sorted:
                    log_result("public", "GET /api/public/menus", True, 
                              f"Returned {len(data)} menu items, sorted by order")
                else:
                    log_result("public", "GET /api/public/menus", False, 
                              "Menu items not sorted by order")
            else:
                log_result("public", "GET /api/public/menus", False, 
                          f"Expected array with >=1 items, got {len(data) if isinstance(data, list) else 'non-array'}")
        else:
            log_result("public", "GET /api/public/menus", False, 
                      f"Expected 200, got {response.status_code}", response.json())
    except Exception as e:
        log_result("public", "GET /api/public/menus", False, f"Exception: {str(e)}")
    
    # Test 4: GET /public/webinars
    try:
        response = requests.get(f"{BASE_URL}/public/webinars", timeout=10)
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                log_result("public", "GET /api/public/webinars", True, 
                          f"Returned array with {len(data)} webinars")
            else:
                log_result("public", "GET /api/public/webinars", False, 
                          "Expected array response", data)
        else:
            log_result("public", "GET /api/public/webinars", False, 
                      f"Expected 200, got {response.status_code}", response.json())
    except Exception as e:
        log_result("public", "GET /api/public/webinars", False, f"Exception: {str(e)}")
    
    # Test 5: GET /public/app
    try:
        response = requests.get(f"{BASE_URL}/public/app", timeout=10)
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, dict) and data.get("appName") == "Dhangro":
                log_result("public", "GET /api/public/app", True, 
                          f"Returned app settings with appName: {data.get('appName')}")
            else:
                log_result("public", "GET /api/public/app", False, 
                          "Expected object with appName='Dhangro'", data)
        else:
            log_result("public", "GET /api/public/app", False, 
                      f"Expected 200, got {response.status_code}", response.json())
    except Exception as e:
        log_result("public", "GET /api/public/app", False, f"Exception: {str(e)}")

def test_lead_capture():
    """Test lead capture and auto webinar registration"""
    global created_webinar_id, auth_token
    print("\n" + "="*60)
    print("TESTING: LEAD CAPTURE & AUTO WEBINAR REGISTRATION")
    print("="*60)
    
    # Test 1: Create lead without webinar
    try:
        response = requests.post(
            f"{BASE_URL}/public/lead",
            json={
                "name": "Rajesh Kumar",
                "mobile": "9999999999",
                "serviceInterest": "Aadhaar"
            },
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            if data.get("ok") and "lead" in data and data.get("registration") is None:
                log_result("lead_capture", "POST /api/public/lead (without webinar)", True, 
                          f"Lead created: {data['lead'].get('name')}, registration is null")
            else:
                log_result("lead_capture", "POST /api/public/lead (without webinar)", False, 
                          "Expected {ok:true, lead:{...}, registration:null}", data)
        else:
            log_result("lead_capture", "POST /api/public/lead (without webinar)", False, 
                      f"Expected 200, got {response.status_code}", response.json())
    except Exception as e:
        log_result("lead_capture", "POST /api/public/lead (without webinar)", False, f"Exception: {str(e)}")
    
    # Test 2: Create a webinar first
    if auth_token:
        try:
            webinar_date = (datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d")
            response = requests.post(
                f"{BASE_URL}/webinars",
                headers={"Authorization": f"Bearer {auth_token}"},
                json={
                    "title": "MVP Test Webinar",
                    "date": webinar_date,
                    "time": "18:00",
                    "platform": "Zoom",
                    "joinLink": "https://zoom.us/j/abc123",
                    "registrationOpen": True
                },
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if "id" in data:
                    created_webinar_id = data["id"]
                    log_result("lead_capture", "POST /api/webinars (create test webinar)", True, 
                              f"Webinar created: {data.get('title')}, ID: {created_webinar_id}")
                else:
                    log_result("lead_capture", "POST /api/webinars (create test webinar)", False, 
                              "Missing id in response", data)
            else:
                log_result("lead_capture", "POST /api/webinars (create test webinar)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("lead_capture", "POST /api/webinars (create test webinar)", False, f"Exception: {str(e)}")
    
    # Test 3: Verify 4 default reminders were created
    if created_webinar_id and auth_token:
        try:
            response = requests.get(
                f"{BASE_URL}/webinar-reminders",
                headers={"Authorization": f"Bearer {auth_token}"},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                webinar_reminders = [r for r in data if r.get("webinarId") == created_webinar_id]
                if len(webinar_reminders) == 4:
                    log_result("lead_capture", "GET /api/webinar-reminders (verify 4 defaults)", True, 
                              f"Found 4 default reminders for webinar {created_webinar_id}")
                else:
                    log_result("lead_capture", "GET /api/webinar-reminders (verify 4 defaults)", False, 
                              f"Expected 4 reminders, found {len(webinar_reminders)}")
            else:
                log_result("lead_capture", "GET /api/webinar-reminders (verify 4 defaults)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("lead_capture", "GET /api/webinar-reminders (verify 4 defaults)", False, f"Exception: {str(e)}")
    
    # Test 4: Create lead with auto webinar registration
    if created_webinar_id:
        try:
            response = requests.post(
                f"{BASE_URL}/public/lead",
                json={
                    "name": "Priya Sharma",
                    "mobile": "9111111111",
                    "serviceInterest": "webinar",
                    "autoWebinarId": created_webinar_id
                },
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if (data.get("ok") and "lead" in data and 
                    data.get("registration") is not None and 
                    data.get("webinar") is not None):
                    log_result("lead_capture", "POST /api/public/lead (with autoWebinarId)", True, 
                              f"Lead created with auto-registration, webinar: {data['webinar'].get('title')}")
                else:
                    log_result("lead_capture", "POST /api/public/lead (with autoWebinarId)", False, 
                              "Expected registration and webinar to be populated", data)
            else:
                log_result("lead_capture", "POST /api/public/lead (with autoWebinarId)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("lead_capture", "POST /api/public/lead (with autoWebinarId)", False, f"Exception: {str(e)}")
    
    # Test 5: Verify webinar registration exists
    if auth_token:
        try:
            response = requests.get(
                f"{BASE_URL}/webinar-registrations",
                headers={"Authorization": f"Bearer {auth_token}"},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    log_result("lead_capture", "GET /api/webinar-registrations (verify exists)", True, 
                              f"Found {len(data)} webinar registration(s)")
                else:
                    log_result("lead_capture", "GET /api/webinar-registrations (verify exists)", False, 
                              "Expected at least 1 registration")
            else:
                log_result("lead_capture", "GET /api/webinar-registrations (verify exists)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("lead_capture", "GET /api/webinar-registrations (verify exists)", False, f"Exception: {str(e)}")

def test_facebook_webhook():
    """Test Facebook webhook endpoints"""
    global verify_token, auth_token, created_webinar_id
    print("\n" + "="*60)
    print("TESTING: FACEBOOK WEBHOOK")
    print("="*60)
    
    # Test 1: Get verify token from settings
    if auth_token:
        try:
            response = requests.get(
                f"{BASE_URL}/settings/facebook",
                headers={"Authorization": f"Bearer {auth_token}"},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if "verifyToken" in data:
                    verify_token = data["verifyToken"]
                    log_result("facebook_webhook", "GET /api/settings/facebook (get verifyToken)", True, 
                              f"Verify token retrieved: {verify_token[:20]}...")
                else:
                    log_result("facebook_webhook", "GET /api/settings/facebook (get verifyToken)", False, 
                              "Missing verifyToken in response", data)
            else:
                log_result("facebook_webhook", "GET /api/settings/facebook (get verifyToken)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("facebook_webhook", "GET /api/settings/facebook (get verifyToken)", False, f"Exception: {str(e)}")
    
    # Test 2: GET webhook verification with correct token
    if verify_token:
        try:
            response = requests.get(
                f"{BASE_URL}/webhook/facebook",
                params={
                    "hub.mode": "subscribe",
                    "hub.verify_token": verify_token,
                    "hub.challenge": "CHAL123"
                },
                timeout=10
            )
            if response.status_code == 200 and response.text == "CHAL123":
                log_result("facebook_webhook", "GET /api/webhook/facebook (correct token)", True, 
                          "Returned challenge string correctly")
            else:
                log_result("facebook_webhook", "GET /api/webhook/facebook (correct token)", False, 
                          f"Expected 200 with 'CHAL123', got {response.status_code}: {response.text}")
        except Exception as e:
            log_result("facebook_webhook", "GET /api/webhook/facebook (correct token)", False, f"Exception: {str(e)}")
    
    # Test 3: GET webhook verification with wrong token
    try:
        response = requests.get(
            f"{BASE_URL}/webhook/facebook",
            params={
                "hub.mode": "subscribe",
                "hub.verify_token": "WRONG_TOKEN",
                "hub.challenge": "X"
            },
            timeout=10
        )
        if response.status_code == 403:
            log_result("facebook_webhook", "GET /api/webhook/facebook (wrong token)", True, 
                      "Correctly returned 403")
        else:
            log_result("facebook_webhook", "GET /api/webhook/facebook (wrong token)", False, 
                      f"Expected 403, got {response.status_code}")
    except Exception as e:
        log_result("facebook_webhook", "GET /api/webhook/facebook (wrong token)", False, f"Exception: {str(e)}")
    
    # Test 4: Update settings to enable auto webinar
    if auth_token and created_webinar_id:
        try:
            response = requests.put(
                f"{BASE_URL}/settings/facebook",
                headers={"Authorization": f"Bearer {auth_token}"},
                json={
                    "autoWebinarId": created_webinar_id,
                    "autoWebinarEnabled": True,
                    "verifyToken": verify_token
                },
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if data.get("ok"):
                    log_result("facebook_webhook", "PUT /api/settings/facebook (enable auto webinar)", True, 
                              f"Auto webinar enabled for webinar ID: {created_webinar_id}")
                else:
                    log_result("facebook_webhook", "PUT /api/settings/facebook (enable auto webinar)", False, 
                              "Expected {ok: true}", data)
            else:
                log_result("facebook_webhook", "PUT /api/settings/facebook (enable auto webinar)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("facebook_webhook", "PUT /api/settings/facebook (enable auto webinar)", False, f"Exception: {str(e)}")
    
    # Test 5: POST webhook with mock Facebook lead
    try:
        mock_payload = {
            "entry": [{
                "changes": [{
                    "value": {
                        "campaign_name": "Camp1",
                        "adset_name": "AS1",
                        "ad_name": "Ad1",
                        "form_id": "F1",
                        "field_data": [
                            {"name": "full_name", "values": ["Amit Verma"]},
                            {"name": "phone_number", "values": ["9222222222"]},
                            {"name": "email", "values": ["amit@example.com"]}
                        ]
                    }
                }]
            }]
        }
        response = requests.post(
            f"{BASE_URL}/webhook/facebook",
            json=mock_payload,
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            if data.get("ok"):
                log_result("facebook_webhook", "POST /api/webhook/facebook (mock lead)", True, 
                          "Facebook lead webhook processed successfully")
            else:
                log_result("facebook_webhook", "POST /api/webhook/facebook (mock lead)", False, 
                          "Expected {ok: true}", data)
        else:
            log_result("facebook_webhook", "POST /api/webhook/facebook (mock lead)", False, 
                      f"Expected 200, got {response.status_code}", response.json())
    except Exception as e:
        log_result("facebook_webhook", "POST /api/webhook/facebook (mock lead)", False, f"Exception: {str(e)}")
    
    # Test 6: Verify lead was created with source=facebook_ads
    if auth_token:
        try:
            response = requests.get(
                f"{BASE_URL}/leads",
                headers={"Authorization": f"Bearer {auth_token}"},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                fb_leads = [l for l in data if l.get("source") == "facebook_ads" and l.get("name") == "Amit Verma"]
                if len(fb_leads) > 0:
                    fb_lead = fb_leads[0]
                    has_fb_tag = "facebook_ads" in fb_lead.get("tags", [])
                    if has_fb_tag:
                        log_result("facebook_webhook", "GET /api/leads (verify FB lead created)", True, 
                                  f"FB lead found: {fb_lead.get('name')}, tags: {fb_lead.get('tags')}")
                    else:
                        log_result("facebook_webhook", "GET /api/leads (verify FB lead created)", False, 
                                  "FB lead missing 'facebook_ads' tag")
                else:
                    log_result("facebook_webhook", "GET /api/leads (verify FB lead created)", False, 
                              "No FB lead found with source=facebook_ads and name=Amit Verma")
            else:
                log_result("facebook_webhook", "GET /api/leads (verify FB lead created)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("facebook_webhook", "GET /api/leads (verify FB lead created)", False, f"Exception: {str(e)}")
    
    # Test 7: Verify auto webinar registration was created
    if auth_token:
        try:
            response = requests.get(
                f"{BASE_URL}/webinar-registrations",
                headers={"Authorization": f"Bearer {auth_token}"},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                fb_regs = [r for r in data if r.get("name") == "Amit Verma"]
                if len(fb_regs) > 0:
                    log_result("facebook_webhook", "GET /api/webinar-registrations (verify auto-reg)", True, 
                              f"Auto-registration found for FB lead: {fb_regs[0].get('name')}")
                else:
                    log_result("facebook_webhook", "GET /api/webinar-registrations (verify auto-reg)", False, 
                              "No auto-registration found for FB lead")
            else:
                log_result("facebook_webhook", "GET /api/webinar-registrations (verify auto-reg)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("facebook_webhook", "GET /api/webinar-registrations (verify auto-reg)", False, f"Exception: {str(e)}")
    
    # Test 8: Verify facebook log entry
    if auth_token:
        try:
            response = requests.get(
                f"{BASE_URL}/facebook-logs",
                headers={"Authorization": f"Bearer {auth_token}"},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                received_logs = [l for l in data if l.get("status") == "received"]
                if len(received_logs) > 0:
                    log_result("facebook_webhook", "GET /api/facebook-logs (verify log entry)", True, 
                              f"Found {len(received_logs)} 'received' log(s)")
                else:
                    log_result("facebook_webhook", "GET /api/facebook-logs (verify log entry)", False, 
                              "No 'received' log entries found")
            else:
                log_result("facebook_webhook", "GET /api/facebook-logs (verify log entry)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("facebook_webhook", "GET /api/facebook-logs (verify log entry)", False, f"Exception: {str(e)}")

def test_crud():
    """Test generic CRUD operations"""
    global auth_token
    print("\n" + "="*60)
    print("TESTING: GENERIC CRUD (Services)")
    print("="*60)
    
    created_service_id = None
    
    # Test 1: POST /services (create)
    if auth_token:
        try:
            response = requests.post(
                f"{BASE_URL}/services",
                headers={"Authorization": f"Bearer {auth_token}"},
                json={
                    "name": "Test Service",
                    "slug": "test-svc",
                    "categorySlug": "fintech",
                    "icon": "⚡",
                    "description": "Test service description",
                    "price": 0,
                    "active": True,
                    "showOnWebsite": True
                },
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if "id" in data:
                    created_service_id = data["id"]
                    log_result("crud", "POST /api/services (create)", True, 
                              f"Service created: {data.get('name')}, ID: {created_service_id}")
                else:
                    log_result("crud", "POST /api/services (create)", False, 
                              "Missing id in response", data)
            else:
                log_result("crud", "POST /api/services (create)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("crud", "POST /api/services (create)", False, f"Exception: {str(e)}")
    
    # Test 2: PUT /services/:id (update)
    if auth_token and created_service_id:
        try:
            response = requests.put(
                f"{BASE_URL}/services/{created_service_id}",
                headers={"Authorization": f"Bearer {auth_token}"},
                json={"price": 1500},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if data.get("price") == 1500:
                    log_result("crud", "PUT /api/services/:id (update)", True, 
                              f"Service updated, new price: {data.get('price')}")
                else:
                    log_result("crud", "PUT /api/services/:id (update)", False, 
                              f"Expected price=1500, got {data.get('price')}", data)
            else:
                log_result("crud", "PUT /api/services/:id (update)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("crud", "PUT /api/services/:id (update)", False, f"Exception: {str(e)}")
    
    # Test 3: DELETE /services/:id (delete)
    if auth_token and created_service_id:
        try:
            response = requests.delete(
                f"{BASE_URL}/services/{created_service_id}",
                headers={"Authorization": f"Bearer {auth_token}"},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if data.get("ok"):
                    log_result("crud", "DELETE /api/services/:id (delete)", True, 
                              f"Service deleted: {created_service_id}")
                else:
                    log_result("crud", "DELETE /api/services/:id (delete)", False, 
                              "Expected {ok: true}", data)
            else:
                log_result("crud", "DELETE /api/services/:id (delete)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("crud", "DELETE /api/services/:id (delete)", False, f"Exception: {str(e)}")

def test_settings():
    """Test settings endpoints"""
    global auth_token
    print("\n" + "="*60)
    print("TESTING: SETTINGS")
    print("="*60)
    
    # Test 1: GET /settings (all)
    if auth_token:
        try:
            response = requests.get(
                f"{BASE_URL}/settings",
                headers={"Authorization": f"Bearer {auth_token}"},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                expected_keys = ['app', 'facebook', 'whatsapp', 'sms', 'smtp']
                if all(key in data for key in expected_keys):
                    log_result("settings", "GET /api/settings (all)", True, 
                              f"All settings retrieved: {', '.join(data.keys())}")
                else:
                    log_result("settings", "GET /api/settings (all)", False, 
                              f"Missing expected keys. Got: {list(data.keys())}")
            else:
                log_result("settings", "GET /api/settings (all)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("settings", "GET /api/settings (all)", False, f"Exception: {str(e)}")
    
    # Test 2: PUT /settings/whatsapp
    if auth_token:
        try:
            response = requests.put(
                f"{BASE_URL}/settings/whatsapp",
                headers={"Authorization": f"Bearer {auth_token}"},
                json={
                    "provider": "gupshup",
                    "apiKey": "test_api_key_123",
                    "senderId": "DHNGRO"
                },
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if data.get("ok"):
                    log_result("settings", "PUT /api/settings/whatsapp (update)", True, 
                              "WhatsApp settings updated")
                else:
                    log_result("settings", "PUT /api/settings/whatsapp (update)", False, 
                              "Expected {ok: true}", data)
            else:
                log_result("settings", "PUT /api/settings/whatsapp (update)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("settings", "PUT /api/settings/whatsapp (update)", False, f"Exception: {str(e)}")
    
    # Test 3: GET /settings/whatsapp (verify update)
    if auth_token:
        try:
            response = requests.get(
                f"{BASE_URL}/settings/whatsapp",
                headers={"Authorization": f"Bearer {auth_token}"},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                if (data.get("provider") == "gupshup" and 
                    data.get("apiKey") == "test_api_key_123" and 
                    data.get("senderId") == "DHNGRO"):
                    log_result("settings", "GET /api/settings/whatsapp (verify)", True, 
                              "WhatsApp settings verified")
                else:
                    log_result("settings", "GET /api/settings/whatsapp (verify)", False, 
                              "Settings values don't match", data)
            else:
                log_result("settings", "GET /api/settings/whatsapp (verify)", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("settings", "GET /api/settings/whatsapp (verify)", False, f"Exception: {str(e)}")

def test_stats():
    """Test stats endpoint"""
    global auth_token
    print("\n" + "="*60)
    print("TESTING: STATS")
    print("="*60)
    
    if auth_token:
        try:
            response = requests.get(
                f"{BASE_URL}/stats",
                headers={"Authorization": f"Bearer {auth_token}"},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                expected_fields = ['services', 'leads', 'webinars', 'registrations', 'users', 'fbLogs', 'recentLeads']
                if all(field in data for field in expected_fields):
                    if isinstance(data.get('recentLeads'), list):
                        log_result("stats", "GET /api/stats", True, 
                                  f"Stats: {data.get('services')} services, {data.get('leads')} leads, "
                                  f"{data.get('webinars')} webinars, {len(data.get('recentLeads', []))} recent leads")
                    else:
                        log_result("stats", "GET /api/stats", False, 
                                  "recentLeads should be an array", data)
                else:
                    log_result("stats", "GET /api/stats", False, 
                              f"Missing expected fields. Got: {list(data.keys())}")
            else:
                log_result("stats", "GET /api/stats", False, 
                          f"Expected 200, got {response.status_code}", response.json())
        except Exception as e:
            log_result("stats", "GET /api/stats", False, f"Exception: {str(e)}")

def print_summary():
    """Print test summary"""
    print("\n" + "="*60)
    print("TEST SUMMARY")
    print("="*60)
    
    total_passed = 0
    total_failed = 0
    
    for category, result in results.items():
        passed = result["passed"]
        failed = result["failed"]
        total = passed + failed
        total_passed += passed
        total_failed += failed
        
        status = "✅" if failed == 0 else "❌"
        print(f"{status} {category.upper()}: {passed}/{total} passed")
    
    print("\n" + "="*60)
    print(f"TOTAL: {total_passed}/{total_passed + total_failed} tests passed")
    print("="*60)
    
    if total_failed > 0:
        print("\n❌ FAILED TESTS:")
        for category, result in results.items():
            for detail in result["details"]:
                if not detail["passed"]:
                    print(f"  - {category}: {detail['test']}")
                    if detail["message"]:
                        print(f"    {detail['message']}")
    
    return total_failed == 0

def main():
    """Main test runner"""
    print("="*60)
    print("DHANGRO BACKEND API TEST SUITE")
    print("="*60)
    print(f"Base URL: {BASE_URL}")
    print(f"Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    try:
        test_auth()
        test_public_endpoints()
        test_lead_capture()
        test_facebook_webhook()
        test_crud()
        test_settings()
        test_stats()
        
        success = print_summary()
        sys.exit(0 if success else 1)
    except Exception as e:
        print(f"\n❌ FATAL ERROR: {str(e)}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()
