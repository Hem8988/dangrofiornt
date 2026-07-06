#!/usr/bin/env python3
"""
Backend API Test Suite for Dhangro - New Features Testing
Tests: Partner Registration with GST, Policy Pages, WhatsApp Bulk Send, Regression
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


# ===== 1. PARTNER REGISTRATION WITH GST TESTS =====

def test_partner_registration_gst_distributor():
    """Test POST /api/public/partner-register with distributor tier - GST calculation"""
    try:
        payload = {
            "name": "Test GST",
            "mobile": "9999888877",
            "tier": "distributor"
        }
        response = requests.post(f"{BASE_URL}/public/partner-register", json=payload, timeout=10)
        if response.status_code == 200:
            data = response.json()
            # Verify GST calculation for distributor (baseAmount: 4999)
            expected_base = 4999
            expected_gst_rate = 18
            expected_gst_amount = 900  # 18% of 4999 rounded
            expected_total = 5899  # 4999 + 900
            
            checks = [
                data.get("ok") == True,
                data.get("baseAmount") == expected_base,
                data.get("gstRate") == expected_gst_rate,
                data.get("gstAmount") == expected_gst_amount,
                data.get("totalAmount") == expected_total,
                data.get("amount") == expected_total,  # backward compat
                data.get("registrationId") is not None
            ]
            
            if all(checks):
                log_test("Partner Registration GST - Distributor", True, 
                        f"baseAmount={data.get('baseAmount')}, gstRate={data.get('gstRate')}%, gstAmount={data.get('gstAmount')}, totalAmount={data.get('totalAmount')}")
                return data.get("registrationId")
            else:
                log_test("Partner Registration GST - Distributor", False, 
                        f"GST calculation incorrect: {data}")
                return None
        else:
            log_test("Partner Registration GST - Distributor", False, 
                    f"Status {response.status_code}: {response.text[:200]}")
            return None
    except Exception as e:
        log_test("Partner Registration GST - Distributor", False, f"Exception: {str(e)}")
        return None


def test_partner_registration_gst_whitelabel():
    """Test POST /api/public/partner-register with whitelabel tier"""
    try:
        payload = {
            "name": "Test Whitelabel",
            "mobile": "9999888866",
            "tier": "whitelabel"
        }
        response = requests.post(f"{BASE_URL}/public/partner-register", json=payload, timeout=10)
        if response.status_code == 200:
            data = response.json()
            # Verify GST calculation for whitelabel (baseAmount: 24999)
            expected_base = 24999
            expected_gst_amount = 4500  # 18% of 24999 rounded
            expected_total = 29499  # 24999 + 4500
            
            checks = [
                data.get("baseAmount") == expected_base,
                data.get("gstAmount") == expected_gst_amount,
                data.get("totalAmount") == expected_total
            ]
            
            if all(checks):
                log_test("Partner Registration GST - Whitelabel", True, 
                        f"baseAmount={data.get('baseAmount')}, gstAmount={data.get('gstAmount')}, totalAmount={data.get('totalAmount')}")
                return True
            else:
                log_test("Partner Registration GST - Whitelabel", False, 
                        f"Expected base=24999, gst=4500, total=29499, got base={data.get('baseAmount')}, gst={data.get('gstAmount')}, total={data.get('totalAmount')}")
                return False
        else:
            log_test("Partner Registration GST - Whitelabel", False, 
                    f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("Partner Registration GST - Whitelabel", False, f"Exception: {str(e)}")
        return False


def test_partner_registration_gst_retailer():
    """Test POST /api/public/partner-register with retailer tier"""
    try:
        payload = {
            "name": "Test Retailer",
            "mobile": "9999888855",
            "tier": "retailer"
        }
        response = requests.post(f"{BASE_URL}/public/partner-register", json=payload, timeout=10)
        if response.status_code == 200:
            data = response.json()
            # Verify GST calculation for retailer (baseAmount: 999)
            expected_base = 999
            expected_gst_amount = 180  # 18% of 999 rounded
            expected_total = 1179  # 999 + 180
            
            checks = [
                data.get("baseAmount") == expected_base,
                data.get("gstAmount") == expected_gst_amount,
                data.get("totalAmount") == expected_total
            ]
            
            if all(checks):
                log_test("Partner Registration GST - Retailer", True, 
                        f"baseAmount={data.get('baseAmount')}, gstAmount={data.get('gstAmount')}, totalAmount={data.get('totalAmount')}")
                return True
            else:
                log_test("Partner Registration GST - Retailer", False, 
                        f"Expected base=999, gst=180, total=1179, got base={data.get('baseAmount')}, gst={data.get('gstAmount')}, total={data.get('totalAmount')}")
                return False
        else:
            log_test("Partner Registration GST - Retailer", False, 
                    f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("Partner Registration GST - Retailer", False, f"Exception: {str(e)}")
        return False


def test_partner_registration_in_collection(reg_id):
    """Verify partner registration appears in partnerRegistrations collection"""
    try:
        response = requests.get(f"{BASE_URL}/partner-registrations", headers=get_headers(), timeout=10)
        if response.status_code == 200:
            registrations = response.json()
            found = next((r for r in registrations if r.get("id") == reg_id), None)
            if found:
                # Verify fields
                required_fields = ["baseAmount", "gstRate", "gstAmount", "totalAmount"]
                missing = [f for f in required_fields if f not in found]
                if not missing:
                    log_test("Partner Registration in Collection", True, 
                            f"Found registration with all GST fields: baseAmount={found.get('baseAmount')}, gstRate={found.get('gstRate')}, gstAmount={found.get('gstAmount')}, totalAmount={found.get('totalAmount')}")
                    return True
                else:
                    log_test("Partner Registration in Collection", False, 
                            f"Missing fields: {missing}")
                    return False
            else:
                log_test("Partner Registration in Collection", False, 
                        f"Registration {reg_id} not found")
                return False
        else:
            log_test("Partner Registration in Collection", False, 
                    f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("Partner Registration in Collection", False, f"Exception: {str(e)}")
        return False


# ===== 2. POLICY PAGES TESTS =====

def test_policy_page_disclaimer():
    """Test GET /api/public/pages/disclaimer"""
    try:
        response = requests.get(f"{BASE_URL}/public/pages/disclaimer", timeout=10)
        if response.status_code == 200:
            data = response.json()
            required_fields = ["id", "slug", "title", "icon", "content", "isPolicy"]
            missing = [f for f in required_fields if f not in data]
            
            checks = [
                not missing,
                data.get("slug") == "disclaimer",
                data.get("title") == "Disclaimer",
                data.get("isPolicy") == True,
                len(data.get("content", "")) > 500  # Content should be substantial
            ]
            
            if all(checks):
                log_test("Policy Page - Disclaimer", True, 
                        f"Returns complete page with {len(data.get('content', ''))} chars content")
                return True
            else:
                log_test("Policy Page - Disclaimer", False, 
                        f"Missing fields: {missing}, slug={data.get('slug')}, isPolicy={data.get('isPolicy')}, content_len={len(data.get('content', ''))}")
                return False
        else:
            log_test("Policy Page - Disclaimer", False, 
                    f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("Policy Page - Disclaimer", False, f"Exception: {str(e)}")
        return False


def test_policy_page_refund():
    """Test GET /api/public/pages/refund-policy"""
    try:
        response = requests.get(f"{BASE_URL}/public/pages/refund-policy", timeout=10)
        if response.status_code == 200:
            data = response.json()
            checks = [
                data.get("slug") == "refund-policy",
                data.get("title") == "Refund Policy",
                data.get("isPolicy") == True,
                len(data.get("content", "")) > 500
            ]
            
            if all(checks):
                log_test("Policy Page - Refund Policy", True, "Returns complete page")
                return True
            else:
                log_test("Policy Page - Refund Policy", False, f"Checks failed: {data}")
                return False
        else:
            log_test("Policy Page - Refund Policy", False, 
                    f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("Policy Page - Refund Policy", False, f"Exception: {str(e)}")
        return False


def test_policy_page_privacy():
    """Test GET /api/public/pages/privacy-policy"""
    try:
        response = requests.get(f"{BASE_URL}/public/pages/privacy-policy", timeout=10)
        if response.status_code == 200:
            data = response.json()
            checks = [
                data.get("slug") == "privacy-policy",
                data.get("title") == "Privacy Policy",
                data.get("isPolicy") == True
            ]
            
            if all(checks):
                log_test("Policy Page - Privacy Policy", True, "Returns complete page")
                return True
            else:
                log_test("Policy Page - Privacy Policy", False, f"Checks failed")
                return False
        else:
            log_test("Policy Page - Privacy Policy", False, 
                    f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("Policy Page - Privacy Policy", False, f"Exception: {str(e)}")
        return False


def test_policy_page_terms():
    """Test GET /api/public/pages/terms-conditions"""
    try:
        response = requests.get(f"{BASE_URL}/public/pages/terms-conditions", timeout=10)
        if response.status_code == 200:
            data = response.json()
            checks = [
                data.get("slug") == "terms-conditions",
                data.get("title") == "Terms & Conditions",
                data.get("isPolicy") == True
            ]
            
            if all(checks):
                log_test("Policy Page - Terms & Conditions", True, "Returns complete page")
                return True
            else:
                log_test("Policy Page - Terms & Conditions", False, f"Checks failed")
                return False
        else:
            log_test("Policy Page - Terms & Conditions", False, 
                    f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("Policy Page - Terms & Conditions", False, f"Exception: {str(e)}")
        return False


def test_policy_page_not_found():
    """Test GET /api/public/pages/non-existent - should return 404"""
    try:
        response = requests.get(f"{BASE_URL}/public/pages/non-existent", timeout=10)
        if response.status_code == 404:
            data = response.json()
            if "error" in data:
                log_test("Policy Page - 404 for Non-existent", True, 
                        f"Correctly returns 404 with error message")
                return True
            else:
                log_test("Policy Page - 404 for Non-existent", False, 
                        "404 returned but no error message")
                return False
        else:
            log_test("Policy Page - 404 for Non-existent", False, 
                    f"Expected 404, got {response.status_code}")
            return False
    except Exception as e:
        log_test("Policy Page - 404 for Non-existent", False, f"Exception: {str(e)}")
        return False


def test_policy_pages_list():
    """Test GET /api/public/pages - should return array of all policy pages"""
    try:
        response = requests.get(f"{BASE_URL}/public/pages", timeout=10)
        if response.status_code == 200:
            pages = response.json()
            if isinstance(pages, list):
                # Check for all 4 policy pages
                policy_pages = [p for p in pages if p.get("isPolicy") == True]
                expected_slugs = ["disclaimer", "refund-policy", "privacy-policy", "terms-conditions"]
                found_slugs = [p.get("slug") for p in policy_pages]
                
                all_found = all(slug in found_slugs for slug in expected_slugs)
                
                if all_found and len(policy_pages) >= 4:
                    log_test("Policy Pages List", True, 
                            f"Returns array with all 4 policy pages: {found_slugs}")
                    return True
                else:
                    log_test("Policy Pages List", False, 
                            f"Expected 4 policy pages, found {len(policy_pages)}: {found_slugs}")
                    return False
            else:
                log_test("Policy Pages List", False, f"Expected array, got {type(pages)}")
                return False
        else:
            log_test("Policy Pages List", False, 
                    f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("Policy Pages List", False, f"Exception: {str(e)}")
        return False


# ===== 3. WHATSAPP BULK SEND TESTS =====

def test_whatsapp_bulk_send_manual():
    """Test POST /api/whatsapp/bulk-send with manual mode"""
    try:
        payload = {
            "targets": [
                {"name": "A", "mobile": "9111111111", "refId": "x1"},
                {"name": "B", "mobile": "9222222222", "refId": "x2"}
            ],
            "message": "Hi {name}, reminder from Dhangro",
            "module": "leads",
            "mode": "manual"
        }
        response = requests.post(f"{BASE_URL}/whatsapp/bulk-send", json=payload, headers=get_headers(), timeout=10)
        if response.status_code == 200:
            data = response.json()
            
            checks = [
                data.get("ok") == True,
                data.get("summary", {}).get("total") == 2,
                data.get("summary", {}).get("success") == 2,
                data.get("summary", {}).get("failed") == 0,
                data.get("summary", {}).get("mode") == "manual",
                len(data.get("results", [])) == 2
            ]
            
            if all(checks):
                # Verify variable replacement in links
                results = data.get("results", [])
                result_a = next((r for r in results if r.get("name") == "A"), None)
                result_b = next((r for r in results if r.get("name") == "B"), None)
                
                if result_a and result_b:
                    link_a = result_a.get("link", "")
                    link_b = result_b.get("link", "")
                    
                    # Check if {name} was replaced
                    name_replaced_a = "Hi%20A" in link_a or "Hi+A" in link_a
                    name_replaced_b = "Hi%20B" in link_b or "Hi+B" in link_b
                    
                    if name_replaced_a and name_replaced_b:
                        log_test("WhatsApp Bulk Send - Manual Mode", True, 
                                f"Sent to 2 targets with variable replacement: {result_a.get('ok')}, {result_b.get('ok')}")
                        return True
                    else:
                        log_test("WhatsApp Bulk Send - Manual Mode", False, 
                                f"Variable replacement failed in links")
                        return False
                else:
                    log_test("WhatsApp Bulk Send - Manual Mode", False, 
                            f"Results incomplete")
                    return False
            else:
                log_test("WhatsApp Bulk Send - Manual Mode", False, 
                        f"Response checks failed: {data}")
                return False
        else:
            log_test("WhatsApp Bulk Send - Manual Mode", False, 
                    f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("WhatsApp Bulk Send - Manual Mode", False, f"Exception: {str(e)}")
        return False


def test_whatsapp_bulk_send_invalid_mobile():
    """Test POST /api/whatsapp/bulk-send with empty mobile"""
    try:
        payload = {
            "targets": [
                {"name": "Invalid", "mobile": "", "refId": "x3"}
            ],
            "message": "Test message",
            "module": "leads",
            "mode": "manual"
        }
        response = requests.post(f"{BASE_URL}/whatsapp/bulk-send", json=payload, headers=get_headers(), timeout=10)
        if response.status_code == 200:
            data = response.json()
            results = data.get("results", [])
            
            if len(results) == 1:
                result = results[0]
                if result.get("ok") == False and result.get("error") == "invalid_mobile":
                    log_test("WhatsApp Bulk Send - Invalid Mobile", True, 
                            "Correctly returns ok:false, error:'invalid_mobile' for empty mobile")
                    return True
                else:
                    log_test("WhatsApp Bulk Send - Invalid Mobile", False, 
                            f"Expected ok:false with error:'invalid_mobile', got {result}")
                    return False
            else:
                log_test("WhatsApp Bulk Send - Invalid Mobile", False, 
                        f"Expected 1 result, got {len(results)}")
                return False
        else:
            log_test("WhatsApp Bulk Send - Invalid Mobile", False, 
                    f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("WhatsApp Bulk Send - Invalid Mobile", False, f"Exception: {str(e)}")
        return False


def test_whatsapp_bulk_send_auth():
    """Test POST /api/whatsapp/bulk-send without auth - should return 401"""
    try:
        payload = {
            "targets": [{"name": "Test", "mobile": "9999999999"}],
            "message": "Test"
        }
        response = requests.post(f"{BASE_URL}/whatsapp/bulk-send", json=payload, headers=get_headers(with_auth=False), timeout=10)
        if response.status_code == 401:
            log_test("WhatsApp Bulk Send - Auth Check", True, 
                    "Correctly returns 401 without auth token")
            return True
        else:
            log_test("WhatsApp Bulk Send - Auth Check", False, 
                    f"Expected 401, got {response.status_code}")
            return False
    except Exception as e:
        log_test("WhatsApp Bulk Send - Auth Check", False, f"Exception: {str(e)}")
        return False


def test_whatsapp_logs_collection():
    """Verify WhatsApp logs were created in waLogs collection"""
    try:
        response = requests.get(f"{BASE_URL}/wa-logs", headers=get_headers(), timeout=10)
        if response.status_code == 200:
            logs = response.json()
            if isinstance(logs, list) and len(logs) > 0:
                # Check for recent logs from our tests
                recent_logs = [l for l in logs if l.get("module") == "leads"]
                if len(recent_logs) >= 2:  # At least 2 from our bulk send test
                    log_test("WhatsApp Logs in Collection", True, 
                            f"Found {len(recent_logs)} WhatsApp logs in waLogs collection")
                    return True
                else:
                    log_test("WhatsApp Logs in Collection", False, 
                            f"Expected at least 2 logs, found {len(recent_logs)}")
                    return False
            else:
                log_test("WhatsApp Logs in Collection", False, 
                        f"No logs found or invalid response")
                return False
        else:
            log_test("WhatsApp Logs in Collection", False, 
                    f"Status {response.status_code}: {response.text[:200]}")
            return False
    except Exception as e:
        log_test("WhatsApp Logs in Collection", False, f"Exception: {str(e)}")
        return False


# ===== 4. REGRESSION TESTS =====

def test_regression_endpoints():
    """Test that existing public endpoints still work"""
    endpoints = [
        ("/public/software-items", "Software Items"),
        ("/public/academy-items", "Academy Items"),
        ("/public/partner-plans", "Partner Plans"),
        ("/public/testimonials", "Testimonials"),
        ("/public/contact", "Contact"),
        ("/public/upcoming-webinar", "Upcoming Webinar")
    ]
    
    all_passed = True
    for endpoint, name in endpoints:
        try:
            response = requests.get(f"{BASE_URL}{endpoint}", timeout=10)
            if response.status_code == 200:
                data = response.json()
                log_test(f"Regression: {name}", True, f"Endpoint working, returned {type(data).__name__}")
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
    print("DHANGRO BACKEND API TESTS - New Features Test Suite")
    print("Testing: Partner Registration GST, Policy Pages, WhatsApp Bulk Send, Regression")
    print("=" * 80)
    print()
    
    # Step 1: Admin login
    print("🔐 Step 1: Admin Authentication")
    print("-" * 80)
    if not admin_login():
        print("\n❌ CRITICAL: Admin login failed. Cannot proceed with tests.")
        sys.exit(1)
    print()
    
    # Step 2: Partner Registration with GST
    print("💰 Step 2: Partner Registration with GST Calculation")
    print("-" * 80)
    reg_id = test_partner_registration_gst_distributor()
    test_partner_registration_gst_whitelabel()
    test_partner_registration_gst_retailer()
    if reg_id:
        test_partner_registration_in_collection(reg_id)
    print()
    
    # Step 3: Policy Pages
    print("📄 Step 3: Policy Pages Seed & Public Fetch")
    print("-" * 80)
    test_policy_page_disclaimer()
    test_policy_page_refund()
    test_policy_page_privacy()
    test_policy_page_terms()
    test_policy_page_not_found()
    test_policy_pages_list()
    print()
    
    # Step 4: WhatsApp Bulk Send
    print("📱 Step 4: WhatsApp Bulk Send (Admin Required)")
    print("-" * 80)
    test_whatsapp_bulk_send_manual()
    test_whatsapp_bulk_send_invalid_mobile()
    test_whatsapp_bulk_send_auth()
    test_whatsapp_logs_collection()
    print()
    
    # Step 5: Regression Tests
    print("🔄 Step 5: Regression Tests (Existing Endpoints)")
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
