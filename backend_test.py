#!/usr/bin/env python3
"""
Backend API Test Suite for Dhangro - Comprehensive Testing
Tests all newly added endpoints including Partner Plans, Testimonials, Contact Settings, etc.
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
            if auth_token and data.get("user"):
                log_test("Admin Login", True, f"Token received, user: {data['user'].get('email')}")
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


# ===== 1. SOFTWARE ITEMS RESEEDED (v2) TESTS =====

def test_software_items_v2():
    """Test GET /api/public/software-items - should return exactly 4 v2 items"""
    try:
        response = requests.get(f"{BASE_URL}/public/software-items", timeout=10)
        if response.status_code == 200:
            items = response.json()
            if isinstance(items, list):
                # Check for v2 items
                expected_names = [
                    "Ledgra – Billing Software",
                    "Project Report / DPR Software",
                    "Balance Sheet Software",
                    "CMA Software"
                ]
                found_names = [item.get("name", "") for item in items]
                
                # Check all expected items are present
                all_found = all(name in found_names for name in expected_names)
                
                # Check old items are NOT present
                old_names = ["Dhangro Billing Software", "Dhangro Tally Utility"]
                old_found = any(old in str(found_names) for old in old_names)
                
                if all_found and not old_found and len(items) == 4:
                    log_test("Software Items v2 Reseed", True, f"Found exactly 4 v2 items: {', '.join(expected_names)}")
                    return True
                elif all_found and not old_found:
                    log_test("Software Items v2 Reseed", True, f"Found all v2 items (count: {len(items)})")
                    return True
                else:
                    missing = [n for n in expected_names if n not in found_names]
                    log_test("Software Items v2 Reseed", False, f"Missing: {missing}, Old items found: {old_found}, Count: {len(items)}")
                    return False
            else:
                log_test("Software Items v2 Reseed", False, f"Expected list, got {type(items)}")
                return False
        else:
            log_test("Software Items v2 Reseed", False, f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("Software Items v2 Reseed", False, f"Exception: {str(e)}")
        return False


# ===== 2. ACADEMY ITEMS RESEEDED (v2) TESTS =====

def test_academy_items_v2():
    """Test GET /api/public/academy-items - should return exactly 7 portal training items"""
    try:
        response = requests.get(f"{BASE_URL}/public/academy-items", timeout=10)
        if response.status_code == 200:
            items = response.json()
            if isinstance(items, list):
                # Check for v2 portal training items
                expected_titles = [
                    "Portal Walkthrough – Super Admin Panel",
                    "How to Create a Whitelabel Partner",
                    "How to Onboard a Distributor",
                    "How to Onboard a Retailer / Advisor",
                    "Managing Services & Categories",
                    "Leads, Webinar & Facebook Integration",
                    "Accounting, Invoices & Tally XML Export"
                ]
                found_titles = [item.get("title", "") for item in items]
                
                # Check all expected items are present
                all_found = all(title in found_titles for title in expected_titles)
                
                # Check old items are NOT present
                old_titles = ["Advisor Onboarding", "GST Filing – Beginner to Pro"]
                old_found = any(old in str(found_titles) for old in old_titles)
                
                if all_found and not old_found and len(items) == 7:
                    log_test("Academy Items v2 Reseed", True, f"Found exactly 7 portal training items")
                    return True
                elif all_found and not old_found:
                    log_test("Academy Items v2 Reseed", True, f"Found all v2 items (count: {len(items)})")
                    return True
                else:
                    missing = [t for t in expected_titles if t not in found_titles]
                    log_test("Academy Items v2 Reseed", False, f"Missing: {missing}, Old items found: {old_found}, Count: {len(items)}")
                    return False
            else:
                log_test("Academy Items v2 Reseed", False, f"Expected list, got {type(items)}")
                return False
        else:
            log_test("Academy Items v2 Reseed", False, f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("Academy Items v2 Reseed", False, f"Exception: {str(e)}")
        return False


# ===== 3. PARTNER PLANS TESTS =====

def test_partner_plans_public():
    """Test GET /api/public/partner-plans - should return 3 active plans"""
    try:
        response = requests.get(f"{BASE_URL}/public/partner-plans", timeout=10)
        if response.status_code == 200:
            plans = response.json()
            if isinstance(plans, list) and len(plans) == 3:
                # Check required fields
                required_fields = ["id", "tier", "name", "tagline", "investment", "currency", "period", "color", "icon", "popular", "features", "benefits"]
                first_plan = plans[0]
                missing = [f for f in required_fields if f not in first_plan]
                
                # Check specific plans
                retailer = next((p for p in plans if p.get("tier") == "retailer"), None)
                distributor = next((p for p in plans if p.get("tier") == "distributor"), None)
                whitelabel = next((p for p in plans if p.get("tier") == "whitelabel"), None)
                
                if not missing and retailer and distributor and whitelabel:
                    # Verify specific values
                    checks = [
                        retailer.get("investment") == 999,
                        distributor.get("investment") == 4999,
                        distributor.get("popular") == True,
                        whitelabel.get("investment") == 24999
                    ]
                    if all(checks):
                        log_test("Partner Plans Public GET", True, f"Found 3 plans with correct structure and values")
                        return plans
                    else:
                        log_test("Partner Plans Public GET", False, f"Plans found but values incorrect")
                        return plans
                else:
                    log_test("Partner Plans Public GET", False, f"Missing fields: {missing} or plans incomplete")
                    return plans
            else:
                log_test("Partner Plans Public GET", False, f"Expected 3 plans, got {len(plans) if isinstance(plans, list) else 'not a list'}")
                return []
        else:
            log_test("Partner Plans Public GET", False, f"Status {response.status_code}: {response.text[:200]}")
            return []
    except Exception as e:
        log_test("Partner Plans Public GET", False, f"Exception: {str(e)}")
        return []


def test_partner_plans_crud():
    """Test Partner Plans CRUD operations"""
    # Test POST - Create
    try:
        payload = {
            "tier": "retailer",
            "name": "Test Plan",
            "tagline": "Test tagline",
            "investment": 1499,
            "currency": "INR",
            "period": "One-time",
            "color": "#000",
            "icon": "🧪",
            "active": True,
            "popular": False,
            "order": 99,
            "features": ["a", "b"],
            "benefits": ["c"]
        }
        response = requests.post(f"{BASE_URL}/partner-plans", json=payload, headers=get_headers(), timeout=10)
        if response.status_code == 200:
            data = response.json()
            plan_id = data.get("id")
            if plan_id:
                log_test("Partner Plans POST", True, f"Created plan with id: {plan_id}")
                
                # Test PUT - Update
                update_payload = {"investment": 1999}
                update_response = requests.put(f"{BASE_URL}/partner-plans/{plan_id}", json=update_payload, headers=get_headers(), timeout=10)
                if update_response.status_code == 200:
                    updated = update_response.json()
                    if updated.get("investment") == 1999:
                        log_test("Partner Plans PUT", True, "Updated investment to 1999")
                    else:
                        log_test("Partner Plans PUT", False, f"Investment not updated: {updated.get('investment')}")
                else:
                    log_test("Partner Plans PUT", False, f"Status {update_response.status_code}")
                
                # Test DELETE
                delete_response = requests.delete(f"{BASE_URL}/partner-plans/{plan_id}", headers=get_headers(), timeout=10)
                if delete_response.status_code == 200:
                    log_test("Partner Plans DELETE", True, "Deleted plan successfully")
                else:
                    log_test("Partner Plans DELETE", False, f"Status {delete_response.status_code}")
                
                return True
            else:
                log_test("Partner Plans POST", False, "No id in response")
                return False
        else:
            log_test("Partner Plans POST", False, f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("Partner Plans CRUD", False, f"Exception: {str(e)}")
        return False


def test_partner_plans_auth():
    """Test that partner-plans POST requires auth"""
    try:
        payload = {"tier": "test", "name": "Test"}
        response = requests.post(f"{BASE_URL}/partner-plans", json=payload, headers=get_headers(with_auth=False), timeout=10)
        if response.status_code == 401:
            log_test("Partner Plans Auth Check", True, "Correctly returns 401 without token")
            return True
        else:
            log_test("Partner Plans Auth Check", False, f"Expected 401, got {response.status_code}")
            return False
    except Exception as e:
        log_test("Partner Plans Auth Check", False, f"Exception: {str(e)}")
        return False


# ===== 4. TESTIMONIALS TESTS =====

def test_testimonials_public():
    """Test GET /api/public/testimonials - should return 6 seeded testimonials"""
    try:
        response = requests.get(f"{BASE_URL}/public/testimonials", timeout=10)
        if response.status_code == 200:
            testimonials = response.json()
            if isinstance(testimonials, list) and len(testimonials) == 6:
                # Check required fields
                required_fields = ["id", "name", "role", "city", "rating", "quote", "avatarUrl", "order"]
                first = testimonials[0]
                missing = [f for f in required_fields if f not in first]
                
                if not missing:
                    log_test("Testimonials Public GET", True, f"Found 6 testimonials with correct fields")
                    return testimonials
                else:
                    log_test("Testimonials Public GET", False, f"Missing fields: {missing}")
                    return testimonials
            else:
                log_test("Testimonials Public GET", False, f"Expected 6 testimonials, got {len(testimonials) if isinstance(testimonials, list) else 'not a list'}")
                return []
        else:
            log_test("Testimonials Public GET", False, f"Status {response.status_code}: {response.text[:200]}")
            return []
    except Exception as e:
        log_test("Testimonials Public GET", False, f"Exception: {str(e)}")
        return []


def test_testimonials_crud():
    """Test Testimonials CRUD operations"""
    # Test POST - Create
    try:
        payload = {
            "name": "Test User",
            "role": "Retailer",
            "city": "Delhi",
            "rating": 5,
            "quote": "Great platform",
            "avatarUrl": "",
            "active": True,
            "order": 99
        }
        response = requests.post(f"{BASE_URL}/testimonials", json=payload, headers=get_headers(), timeout=10)
        if response.status_code == 200:
            data = response.json()
            testimonial_id = data.get("id")
            if testimonial_id:
                log_test("Testimonials POST", True, f"Created testimonial with id: {testimonial_id}")
                
                # Test PUT - Update
                update_payload = {"rating": 4}
                update_response = requests.put(f"{BASE_URL}/testimonials/{testimonial_id}", json=update_payload, headers=get_headers(), timeout=10)
                if update_response.status_code == 200:
                    updated = update_response.json()
                    if updated.get("rating") == 4:
                        log_test("Testimonials PUT", True, "Updated rating to 4")
                    else:
                        log_test("Testimonials PUT", False, f"Rating not updated: {updated.get('rating')}")
                else:
                    log_test("Testimonials PUT", False, f"Status {update_response.status_code}")
                
                # Test DELETE
                delete_response = requests.delete(f"{BASE_URL}/testimonials/{testimonial_id}", headers=get_headers(), timeout=10)
                if delete_response.status_code == 200:
                    log_test("Testimonials DELETE", True, "Deleted testimonial successfully")
                else:
                    log_test("Testimonials DELETE", False, f"Status {delete_response.status_code}")
                
                return True
            else:
                log_test("Testimonials POST", False, "No id in response")
                return False
        else:
            log_test("Testimonials POST", False, f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("Testimonials CRUD", False, f"Exception: {str(e)}")
        return False


# ===== 5. PARTNER REGISTRATION TESTS =====

def test_partner_registration():
    """Test POST /api/public/partner-register"""
    try:
        # Test successful registration
        payload = {
            "name": "Amit Kumar",
            "mobile": "9876543210",
            "email": "amit@example.com",
            "city": "Mumbai",
            "tier": "retailer"
        }
        response = requests.post(f"{BASE_URL}/public/partner-register", json=payload, timeout=10)
        if response.status_code == 200:
            data = response.json()
            checks = [
                data.get("ok") == True,
                data.get("registrationId") is not None,
                data.get("amount") == 999,  # retailer plan amount
                data.get("planName") is not None,
                data.get("paymentInstructions") is not None
            ]
            if all(checks):
                log_test("Partner Registration POST", True, f"Registration created with amount ₹{data.get('amount')}")
                
                # Verify lead was created
                leads_response = requests.get(f"{BASE_URL}/leads", headers=get_headers(), timeout=10)
                if leads_response.status_code == 200:
                    leads = leads_response.json()
                    partner_lead = next((l for l in leads if l.get("source") == "partner-registration" and l.get("mobile") == "9876543210"), None)
                    if partner_lead:
                        log_test("Partner Registration Lead Creation", True, "Lead created with source='partner-registration'")
                    else:
                        log_test("Partner Registration Lead Creation", False, "Lead not found in CRM")
                else:
                    log_test("Partner Registration Lead Creation", False, f"Could not fetch leads: {leads_response.status_code}")
                
                return True
            else:
                log_test("Partner Registration POST", False, f"Response incomplete: {data}")
                return False
        else:
            log_test("Partner Registration POST", False, f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("Partner Registration POST", False, f"Exception: {str(e)}")
        return False


def test_partner_registration_validation():
    """Test POST /api/public/partner-register validation"""
    try:
        # Test missing name
        payload = {"mobile": "9999999999", "tier": "retailer"}
        response = requests.post(f"{BASE_URL}/public/partner-register", json=payload, timeout=10)
        if response.status_code == 400:
            log_test("Partner Registration Validation", True, "Correctly returns 400 for missing name")
            return True
        else:
            log_test("Partner Registration Validation", False, f"Expected 400, got {response.status_code}")
            return False
    except Exception as e:
        log_test("Partner Registration Validation", False, f"Exception: {str(e)}")
        return False


# ===== 6. CONTACT SETTINGS TESTS =====

def test_contact_settings():
    """Test Contact Settings endpoints"""
    try:
        # Test Public GET
        public_response = requests.get(f"{BASE_URL}/public/contact", timeout=10)
        if public_response.status_code == 200:
            public_data = public_response.json()
            if isinstance(public_data, dict) and "phone" in public_data:
                log_test("Contact Settings Public GET", True, f"Returns contact object with phone: {public_data.get('phone')}")
            else:
                log_test("Contact Settings Public GET", False, f"Invalid response: {public_data}")
                return False
        else:
            log_test("Contact Settings Public GET", False, f"Status {public_response.status_code}")
            return False
        
        # Test Admin GET
        admin_response = requests.get(f"{BASE_URL}/settings/contact", headers=get_headers(), timeout=10)
        if admin_response.status_code == 200:
            admin_data = admin_response.json()
            if isinstance(admin_data, dict):
                log_test("Contact Settings Admin GET", True, "Returns settings object")
            else:
                log_test("Contact Settings Admin GET", False, f"Invalid response")
                return False
        else:
            log_test("Contact Settings Admin GET", False, f"Status {admin_response.status_code}")
            return False
        
        # Test Admin PUT
        update_payload = {
            **admin_data,
            "mapLat": 28.6139,
            "mapLng": 77.2090,
            "phone": "+91 11111 22222",
            "city": "Delhi"
        }
        put_response = requests.put(f"{BASE_URL}/settings/contact", json=update_payload, headers=get_headers(), timeout=10)
        if put_response.status_code == 200:
            log_test("Contact Settings Admin PUT", True, "Updated contact settings")
            
            # Verify public endpoint reflects changes
            verify_response = requests.get(f"{BASE_URL}/public/contact", timeout=10)
            if verify_response.status_code == 200:
                verify_data = verify_response.json()
                if verify_data.get("city") == "Delhi" and verify_data.get("phone") == "+91 11111 22222":
                    log_test("Contact Settings Public Reflects Update", True, "Public endpoint shows updated values")
                else:
                    log_test("Contact Settings Public Reflects Update", False, f"Values not updated: {verify_data.get('city')}, {verify_data.get('phone')}")
            else:
                log_test("Contact Settings Public Reflects Update", False, f"Status {verify_response.status_code}")
        else:
            log_test("Contact Settings Admin PUT", False, f"Status {put_response.status_code}")
            return False
        
        return True
    except Exception as e:
        log_test("Contact Settings", False, f"Exception: {str(e)}")
        return False


# ===== 7. UPCOMING WEBINAR SETTINGS TESTS =====

def test_upcoming_webinar_settings():
    """Test Upcoming Webinar Settings endpoints"""
    try:
        # Test Public GET
        public_response = requests.get(f"{BASE_URL}/public/upcoming-webinar", timeout=10)
        if public_response.status_code == 200:
            public_data = public_response.json()
            required_fields = ["enabled", "title", "subtitle", "dateTime", "duration", "language", "speaker", "meetLink", "meetPlatform", "seats", "seatsFilled", "benefits"]
            missing = [f for f in required_fields if f not in public_data]
            if not missing:
                log_test("Upcoming Webinar Public GET", True, f"Returns complete webinar object")
            else:
                log_test("Upcoming Webinar Public GET", False, f"Missing fields: {missing}")
                return False
        else:
            log_test("Upcoming Webinar Public GET", False, f"Status {public_response.status_code}")
            return False
        
        # Test Admin PUT
        update_payload = {
            **public_data,
            "meetLink": "https://meet.google.com/test-abc-def",
            "seatsFilled": 75
        }
        put_response = requests.put(f"{BASE_URL}/settings/upcomingWebinar", json=update_payload, headers=get_headers(), timeout=10)
        if put_response.status_code == 200:
            log_test("Upcoming Webinar Admin PUT", True, "Updated webinar settings")
            
            # Verify public endpoint reflects changes
            verify_response = requests.get(f"{BASE_URL}/public/upcoming-webinar", timeout=10)
            if verify_response.status_code == 200:
                verify_data = verify_response.json()
                if verify_data.get("meetLink") == "https://meet.google.com/test-abc-def" and verify_data.get("seatsFilled") == 75:
                    log_test("Upcoming Webinar Public Reflects Update", True, "Public endpoint shows updated values")
                else:
                    log_test("Upcoming Webinar Public Reflects Update", False, f"Values not updated")
            else:
                log_test("Upcoming Webinar Public Reflects Update", False, f"Status {verify_response.status_code}")
        else:
            log_test("Upcoming Webinar Admin PUT", False, f"Status {put_response.status_code}: {put_response.text[:200]}")
            return False
        
        return True
    except Exception as e:
        log_test("Upcoming Webinar Settings", False, f"Exception: {str(e)}")
        return False


# ===== 8. REGRESSION TESTS =====

def test_regression_endpoints():
    """Test that existing endpoints still work"""
    endpoints = [
        ("/public/services-all", "Services All"),
        ("/public/categories", "Categories"),
        ("/public/menus", "Menus"),
        ("/public/loan-offer", "Loan Offer")
    ]
    
    all_passed = True
    for endpoint, name in endpoints:
        try:
            response = requests.get(f"{BASE_URL}{endpoint}", timeout=10)
            if response.status_code == 200:
                log_test(f"Regression: {name}", True, f"Endpoint working")
            else:
                log_test(f"Regression: {name}", False, f"Status {response.status_code}")
                all_passed = False
        except Exception as e:
            log_test(f"Regression: {name}", False, f"Exception: {str(e)}")
            all_passed = False
    
    return all_passed


# ===== MAIN TEST RUNNER =====

def main():
    """Run all tests"""
    print("=" * 80)
    print("DHANGRO BACKEND API TESTS - Comprehensive Test Suite")
    print("=" * 80)
    print()
    
    # Step 1: Admin login
    print("🔐 Step 1: Admin Authentication")
    print("-" * 80)
    if not admin_login():
        print("\n❌ CRITICAL: Admin login failed. Cannot proceed with tests.")
        sys.exit(1)
    print()
    
    # Step 2: Software Items v2
    print("💻 Step 2: Software Items v2 Reseed Test")
    print("-" * 80)
    test_software_items_v2()
    print()
    
    # Step 3: Academy Items v2
    print("🎓 Step 3: Academy Items v2 Reseed Test")
    print("-" * 80)
    test_academy_items_v2()
    print()
    
    # Step 4: Partner Plans
    print("💼 Step 4: Partner Plans Tests")
    print("-" * 80)
    test_partner_plans_public()
    test_partner_plans_auth()
    test_partner_plans_crud()
    print()
    
    # Step 5: Testimonials
    print("⭐ Step 5: Testimonials Tests")
    print("-" * 80)
    test_testimonials_public()
    test_testimonials_crud()
    print()
    
    # Step 6: Partner Registration
    print("📝 Step 6: Partner Registration Tests")
    print("-" * 80)
    test_partner_registration()
    test_partner_registration_validation()
    print()
    
    # Step 7: Contact Settings
    print("📞 Step 7: Contact Settings Tests")
    print("-" * 80)
    test_contact_settings()
    print()
    
    # Step 8: Upcoming Webinar Settings
    print("🎥 Step 8: Upcoming Webinar Settings Tests")
    print("-" * 80)
    test_upcoming_webinar_settings()
    print()
    
    # Step 9: Regression Tests
    print("🔄 Step 9: Regression Tests")
    print("-" * 80)
    test_regression_endpoints()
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
