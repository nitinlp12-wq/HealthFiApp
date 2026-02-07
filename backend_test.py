#!/usr/bin/env python3

import requests
import sys
import json
import uuid
from datetime import datetime
import base64
import os

class HealthFinanceAPITester:
    def __init__(self, base_url="https://healthfinance-ai.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.session_token = None
        self.user_data = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.session_token:
            test_headers['Authorization'] = f'Bearer {self.session_token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                self.log_test(name, False, f"Expected {expected_status}, got {response.status_code}: {response.text}")
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Request failed: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration for all three roles"""
        print("\n🔍 Testing User Registration...")
        
        roles = ["patient", "provider", "payer"]
        registered_users = []
        
        for role in roles:
            timestamp = int(datetime.now().timestamp())
            test_data = {
                "email": f"test_{role}_{timestamp}@example.com",
                "password": "TestPass123!",
                "name": f"Test {role.title()}",
                "role": role
            }
            
            success, response = self.run_test(
                f"Register {role}",
                "POST",
                "auth/register",
                200,
                data=test_data
            )
            
            if success and 'user' in response:
                registered_users.append({
                    "role": role,
                    "email": test_data["email"],
                    "password": test_data["password"],
                    "user_data": response['user'],
                    "session_token": response.get('session_token')
                })
        
        return registered_users

    def test_user_login(self, email, password, expected_role):
        """Test user login"""
        login_data = {
            "email": email,
            "password": password
        }
        
        success, response = self.run_test(
            f"Login {expected_role}",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'user' in response:
            self.session_token = response.get('session_token')
            self.user_data = response['user']
            
            # Verify role matches
            if self.user_data.get('role') == expected_role:
                self.log_test(f"Role verification for {expected_role}", True)
            else:
                self.log_test(f"Role verification for {expected_role}", False, 
                            f"Expected {expected_role}, got {self.user_data.get('role')}")
            
            return True
        return False

    def test_auth_me(self):
        """Test /auth/me endpoint"""
        success, response = self.run_test(
            "Get current user",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_role_based_dashboards(self):
        """Test role-based dashboard access"""
        if not self.user_data:
            self.log_test("Dashboard access", False, "No user logged in")
            return False
        
        role = self.user_data.get('role')
        
        # Test correct dashboard access
        success, response = self.run_test(
            f"Access {role} dashboard",
            "GET",
            f"{role}/dashboard",
            200
        )
        
        if success:
            # Verify dashboard contains expected fields
            if role == "patient":
                expected_fields = ["total_out_of_pocket", "deductible_progress", "recent_claims"]
            elif role == "provider":
                expected_fields = ["outstanding_balance", "total_claims", "denied_claims_count"]
            elif role == "payer":
                expected_fields = ["total_claims_processed", "total_amount_paid", "denial_rate"]
            
            for field in expected_fields:
                if field in response:
                    self.log_test(f"{role} dashboard has {field}", True)
                else:
                    self.log_test(f"{role} dashboard has {field}", False, f"Missing field: {field}")
        
        # Test unauthorized dashboard access
        other_roles = ["patient", "provider", "payer"]
        other_roles.remove(role)
        
        for other_role in other_roles:
            success, response = self.run_test(
                f"Unauthorized access to {other_role} dashboard",
                "GET",
                f"{other_role}/dashboard",
                403
            )
        
        return True

    def test_document_upload(self):
        """Test document upload functionality"""
        print("\n🔍 Testing Document Upload...")
        
        # Create a simple test file (base64 encoded)
        test_content = "Test document content for OCR processing"
        test_file_data = base64.b64encode(test_content.encode()).decode()
        
        # Test upload endpoint (simplified - would need actual multipart form data)
        # For now, test the endpoint exists and requires auth
        success, response = self.run_test(
            "Document upload endpoint",
            "POST",
            "documents/upload",
            422  # Expect 422 for missing file data
        )
        
        return success

    def test_documents_list(self):
        """Test getting user's documents"""
        success, response = self.run_test(
            "Get user documents",
            "GET",
            "documents",
            200
        )
        return success

    def test_claims_access(self):
        """Test claims access"""
        success, response = self.run_test(
            "Get user claims",
            "GET",
            "claims",
            200
        )
        return success

    def test_notifications(self):
        """Test notifications endpoint"""
        success, response = self.run_test(
            "Get notifications",
            "GET",
            "notifications",
            200
        )
        return success

    def test_logout(self):
        """Test logout functionality"""
        success, response = self.run_test(
            "Logout",
            "POST",
            "auth/logout",
            200
        )
        
        if success:
            self.session_token = None
            self.user_data = None
        
        return success

    def run_comprehensive_tests(self):
        """Run all tests"""
        print("🚀 Starting Healthcare Finance API Tests")
        print(f"Testing against: {self.base_url}")
        
        # Test 1: User Registration
        registered_users = self.test_user_registration()
        
        if not registered_users:
            print("❌ Registration failed - stopping tests")
            return self.generate_report()
        
        # Test each role's functionality
        for user_info in registered_users:
            print(f"\n🔍 Testing {user_info['role']} role functionality...")
            
            # Test 2: Login
            login_success = self.test_user_login(
                user_info['email'], 
                user_info['password'], 
                user_info['role']
            )
            
            if not login_success:
                continue
            
            # Test 3: Auth verification
            self.test_auth_me()
            
            # Test 4: Role-based dashboard access
            self.test_role_based_dashboards()
            
            # Test 5: Document operations
            self.test_document_upload()
            self.test_documents_list()
            
            # Test 6: Claims access
            self.test_claims_access()
            
            # Test 7: Notifications
            self.test_notifications()
            
            # Test 8: Logout
            self.test_logout()
        
        return self.generate_report()

    def generate_report(self):
        """Generate test report"""
        print(f"\n📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        
        report = {
            "timestamp": datetime.now().isoformat(),
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "success_rate": success_rate,
            "test_details": self.test_results
        }
        
        return report

def main():
    """Main test execution"""
    tester = HealthFinanceAPITester()
    report = tester.run_comprehensive_tests()
    
    # Save report
    with open('/app/backend_test_report.json', 'w') as f:
        json.dump(report, f, indent=2)
    
    print(f"\n📄 Report saved to /app/backend_test_report.json")
    
    # Return appropriate exit code
    if report['success_rate'] >= 80:
        print("✅ Backend tests mostly successful")
        return 0
    else:
        print("❌ Backend tests have significant failures")
        return 1

if __name__ == "__main__":
    sys.exit(main())