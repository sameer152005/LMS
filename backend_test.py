#!/usr/bin/env python3
import requests
import sys
import json
from datetime import datetime

class LibraryAPITester:
    def __init__(self, base_url="https://book-tracker-34.preview.emergentagent.com"):
        self.base_url = f"{base_url}/api"
        self.admin_token = None
        self.user_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_member_id = None
        self.created_issue_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None, params=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_auth(self):
        """Test authentication endpoints"""
        print("\n=== AUTHENTICATION TESTS ===")
        
        # Test admin login
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@library.com", "password": "admin123"}
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            print(f"   Admin token obtained")
        
        # Test user login
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data={"email": "user@library.com", "password": "user123"}
        )
        if success and 'token' in response:
            self.user_token = response['token']
            print(f"   User token obtained")
        
        # Test invalid login
        self.run_test(
            "Invalid Login",
            "POST",
            "auth/login",
            401,
            data={"email": "invalid@email.com", "password": "wrongpass"}
        )
        
        # Test logout
        if self.admin_token:
            self.run_test(
                "Admin Logout",
                "POST",
                "auth/logout",
                200,
                token=self.admin_token
            )

    def test_maintenance_members(self):
        """Test member management (Admin only)"""
        print("\n=== MEMBER MANAGEMENT TESTS ===")
        
        if not self.admin_token:
            print("❌ No admin token available for member tests")
            return

        # Test add member
        member_data = {
            "name": "Test Member",
            "email": f"test_member_{datetime.now().strftime('%H%M%S')}@example.com",
            "phone": "1234567890",
            "address": "123 Test Street",
            "duration": "1year"
        }
        
        success, response = self.run_test(
            "Add Member (Admin)",
            "POST",
            "maintenance/members",
            200,
            data=member_data,
            token=self.admin_token
        )
        if success and 'membership_number' in response:
            self.created_member_id = response['membership_number']
            print(f"   Created member: {self.created_member_id}")

        # Test unauthorized access (User trying to add member)
        if self.user_token:
            self.run_test(
                "Add Member (User - Should Fail)",
                "POST",
                "maintenance/members",
                403,
                data=member_data,
                token=self.user_token
            )

        # Test get members
        self.run_test(
            "Get Members (Admin)",
            "GET",
            "maintenance/members",
            200,
            token=self.admin_token
        )

        # Test get specific member
        if self.created_member_id:
            self.run_test(
                "Get Specific Member",
                "GET",
                f"maintenance/members/{self.created_member_id}",
                200,
                token=self.admin_token
            )

        # Test update member
        if self.created_member_id:
            update_data = {
                "membership_number": self.created_member_id,
                "name": "Updated Test Member",
                "extend_duration": "6months"
            }
            self.run_test(
                "Update Member",
                "PUT",
                "maintenance/members",
                200,
                data=update_data,
                token=self.admin_token
            )

    def test_maintenance_users(self):
        """Test user management (Admin only)"""
        print("\n=== USER MANAGEMENT TESTS ===")
        
        if not self.admin_token:
            print("❌ No admin token available for user tests")
            return

        # Test add user
        user_data = {
            "name": "Test User",
            "email": f"test_user_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "testpass123",
            "role": "user"
        }
        
        self.run_test(
            "Add User (Admin)",
            "POST",
            "maintenance/users",
            200,
            data=user_data,
            token=self.admin_token
        )

        # Test unauthorized access
        if self.user_token:
            self.run_test(
                "Add User (User - Should Fail)",
                "POST",
                "maintenance/users",
                403,
                data=user_data,
                token=self.user_token
            )

        # Test get users
        self.run_test(
            "Get Users (Admin)",
            "GET",
            "maintenance/users",
            200,
            token=self.admin_token
        )

    def test_transactions_books(self):
        """Test book-related transactions"""
        print("\n=== BOOK TRANSACTION TESTS ===")

        # Test get books (both admin and user should work)
        if self.admin_token:
            self.run_test(
                "Get Books (Admin)",
                "GET",
                "transactions/books",
                200,
                token=self.admin_token
            )

        if self.user_token:
            self.run_test(
                "Get Books (User)",
                "GET",
                "transactions/books",
                200,
                token=self.user_token
            )

        # Test issue book (Admin only)
        if self.admin_token and self.created_member_id:
            issue_data = {
                "membership_number": self.created_member_id,
                "book_id": "BK1001"
            }
            success, response = self.run_test(
                "Issue Book (Admin)",
                "POST",
                "transactions/issue",
                200,
                data=issue_data,
                token=self.admin_token
            )
            if success and 'issue_id' in response:
                self.created_issue_id = response['issue_id']
                print(f"   Created issue: {self.created_issue_id}")

        # Test unauthorized issue (User trying to issue)
        if self.user_token:
            issue_data = {
                "membership_number": "MEM001",
                "book_id": "BK1002"
            }
            self.run_test(
                "Issue Book (User - Should Fail)",
                "POST",
                "transactions/issue",
                403,
                data=issue_data,
                token=self.user_token
            )

        # Test book request (User)
        if self.user_token:
            request_data = {
                "book_id": "BK1003"
            }
            self.run_test(
                "Request Book (User)",
                "POST",
                "transactions/request",
                200,
                data=request_data,
                token=self.user_token
            )

        # Test get requests
        if self.admin_token:
            self.run_test(
                "Get Requests (Admin)",
                "GET",
                "transactions/requests",
                200,
                token=self.admin_token
            )

        if self.user_token:
            self.run_test(
                "Get Requests (User)",
                "GET",
                "transactions/requests",
                200,
                token=self.user_token
            )

        # Test return book
        if self.created_issue_id and self.admin_token:
            return_data = {
                "issue_id": self.created_issue_id
            }
            self.run_test(
                "Return Book",
                "POST",
                "transactions/return",
                200,
                data=return_data,
                token=self.admin_token
            )

        # Test get issues
        if self.admin_token:
            self.run_test(
                "Get Issues (Admin)",
                "GET",
                "transactions/issues",
                200,
                token=self.admin_token
            )

        if self.user_token:
            self.run_test(
                "Get Issues (User)",
                "GET",
                "transactions/issues",
                200,
                token=self.user_token
            )

    def test_reports(self):
        """Test report endpoints"""
        print("\n=== REPORTS TESTS ===")

        # Test membership report
        if self.admin_token:
            self.run_test(
                "Membership Report (Admin)",
                "GET",
                "reports/members",
                200,
                token=self.admin_token
            )

        if self.user_token:
            self.run_test(
                "Membership Report (User)",
                "GET",
                "reports/members",
                200,
                token=self.user_token
            )

        # Test book report
        if self.admin_token:
            self.run_test(
                "Book Report (Admin)",
                "GET",
                "reports/books",
                200,
                token=self.admin_token
            )

        if self.user_token:
            self.run_test(
                "Book Report (User)",
                "GET",
                "reports/books",
                200,
                token=self.user_token
            )

    def test_api_root(self):
        """Test API root endpoint"""
        print("\n=== API ROOT TEST ===")
        self.run_test(
            "API Root",
            "GET",
            "",
            200
        )

def main():
    print("🚀 Starting Library Management System API Tests\n")
    
    tester = LibraryAPITester()
    
    # Run all tests
    tester.test_api_root()
    tester.test_auth()
    tester.test_maintenance_members()
    tester.test_maintenance_users()
    tester.test_transactions_books()
    tester.test_reports()
    
    # Print final results
    print(f"\n📊 FINAL RESULTS")
    print(f"Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("❌ Some tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())