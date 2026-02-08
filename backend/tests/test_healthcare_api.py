"""
Healthcare Finance AI Platform - Backend API Tests
Tests: Auth (login), Role-based dashboards, Documents, Connections, AI Fix features
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials from seed data
PRO_PATIENT = {"email": "pro.patient@example.com", "password": "DemoPass123"}
FREE_PATIENT = {"email": "free.patient@example.com", "password": "DemoPass123"}
PRO_PROVIDER = {"email": "pro.provider@example.com", "password": "DemoPass123"}
PRO_PAYER = {"email": "pro.payer@example.com", "password": "DemoPass123"}


class TestHealthCheck:
    """Test API availability"""
    
    def test_api_root_accessible(self):
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print(f"✓ API root accessible: {data['message']}")


class TestAuthentication:
    """Test authentication flows for all roles"""
    
    def test_login_pro_patient(self):
        """Login as pro patient and verify role-based access"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        assert response.status_code == 200
        data = response.json()
        assert "user" in data
        assert "session_token" in data
        assert data["user"]["email"] == PRO_PATIENT["email"]
        assert data["user"]["role"] == "patient"
        assert data["user"]["tier"] == "pro"
        print(f"✓ Pro patient login successful: {data['user']['email']}")
        return data["session_token"]
    
    def test_login_free_patient(self):
        """Login as free patient"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=FREE_PATIENT)
        assert response.status_code == 200
        data = response.json()
        assert data["user"]["tier"] == "basic"
        print(f"✓ Free patient login successful: {data['user']['email']}")
    
    def test_login_pro_provider(self):
        """Login as provider"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PROVIDER)
        assert response.status_code == 200
        data = response.json()
        assert data["user"]["role"] == "provider"
        print(f"✓ Provider login successful: {data['user']['email']}")
    
    def test_login_pro_payer(self):
        """Login as payer"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PAYER)
        assert response.status_code == 200
        data = response.json()
        assert data["user"]["role"] == "payer"
        print(f"✓ Payer login successful: {data['user']['email']}")
    
    def test_login_invalid_credentials(self):
        """Invalid login should return 401"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "nonexistent@example.com",
            "password": "wrongpass"
        })
        assert response.status_code == 401
        print("✓ Invalid credentials correctly rejected")


class TestSessionPersistence:
    """Test session persistence - /api/auth/me endpoint"""
    
    def test_auth_me_with_token(self):
        """Get current user with session token"""
        # Login first
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        assert login_resp.status_code == 200
        token = login_resp.json()["session_token"]
        
        # Use token to get user
        headers = {"Authorization": f"Bearer {token}"}
        me_resp = requests.get(f"{BASE_URL}/api/auth/me", headers=headers)
        assert me_resp.status_code == 200
        data = me_resp.json()
        assert data["email"] == PRO_PATIENT["email"]
        print(f"✓ Session persistence working: {data['email']}")
    
    def test_auth_me_without_token(self):
        """Auth check without token should return 401"""
        response = requests.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401
        print("✓ Unauthenticated access correctly rejected")


class TestPatientDashboard:
    """Test patient dashboard with expected data"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_patient_dashboard_data(self):
        """Patient dashboard should return correct financial data"""
        response = requests.get(f"{BASE_URL}/api/patient/dashboard", headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify expected fields
        assert "total_out_of_pocket" in data
        assert "total_billed" in data
        assert "total_paid_by_insurance" in data
        assert "deductible_progress" in data
        assert "recent_claims" in data
        assert "notifications" in data
        
        # Verify deductible structure
        deductible = data["deductible_progress"]
        assert "annual_deductible" in deductible
        assert "met" in deductible
        assert "remaining" in deductible
        assert "percentage" in deductible
        
        print(f"✓ Patient dashboard data:")
        print(f"  - Total owed: ${data['total_out_of_pocket']}")
        print(f"  - Total billed: ${data['total_billed']}")
        print(f"  - Insurance paid: ${data['total_paid_by_insurance']}")
        print(f"  - Recent claims: {len(data['recent_claims'])}")
        print(f"  - Notifications: {len(data['notifications'])}")
    
    def test_patient_dashboard_403_for_provider(self):
        """Provider should not access patient dashboard"""
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PROVIDER)
        token = login_resp.json()["session_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(f"{BASE_URL}/api/patient/dashboard", headers=headers)
        assert response.status_code == 403
        print("✓ Patient dashboard correctly blocks provider access")


class TestProviderDashboard:
    """Test provider dashboard"""
    
    def test_provider_dashboard_data(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PROVIDER)
        token = login_resp.json()["session_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(f"{BASE_URL}/api/provider/dashboard", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify expected fields
        assert "outstanding_balance" in data
        assert "total_claims" in data
        assert "denied_claims_count" in data
        assert "pending_claims_count" in data
        
        print(f"✓ Provider dashboard data:")
        print(f"  - Outstanding balance: ${data['outstanding_balance']}")
        print(f"  - Total claims: {data['total_claims']}")
        print(f"  - Denied claims: {data['denied_claims_count']}")
        print(f"  - Pending claims: {data['pending_claims_count']}")


class TestPayerDashboard:
    """Test payer dashboard"""
    
    def test_payer_dashboard_data(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PAYER)
        token = login_resp.json()["session_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(f"{BASE_URL}/api/payer/dashboard", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify expected fields
        assert "total_claims_processed" in data
        assert "total_amount_paid" in data
        assert "total_amount_billed" in data
        assert "denial_rate" in data
        
        print(f"✓ Payer dashboard data:")
        print(f"  - Claims processed: {data['total_claims_processed']}")
        print(f"  - Total paid: ${data['total_amount_paid']}")
        print(f"  - Total billed: ${data['total_amount_billed']}")
        print(f"  - Denial rate: {data['denial_rate']}%")


class TestDocuments:
    """Test document endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_documents_list(self):
        """Get user's documents"""
        response = requests.get(f"{BASE_URL}/api/documents", headers=self.headers)
        assert response.status_code == 200
        docs = response.json()
        assert isinstance(docs, list)
        print(f"✓ Documents fetched: {len(docs)} documents")
        
        # Check document structure
        if docs:
            doc = docs[0]
            assert "doc_id" in doc
            assert "filename" in doc
            assert "doc_type" in doc
            assert "ocr_status" in doc
            
            # Count statuses
            statuses = {}
            for d in docs:
                status = d.get("ocr_status", "unknown")
                statuses[status] = statuses.get(status, 0) + 1
            print(f"  - Statuses: {statuses}")
    
    def test_get_document_by_id(self):
        """Get specific document by ID"""
        # First get list
        list_resp = requests.get(f"{BASE_URL}/api/documents", headers=self.headers)
        docs = list_resp.json()
        
        if docs:
            doc_id = docs[0]["doc_id"]
            response = requests.get(f"{BASE_URL}/api/documents/{doc_id}", headers=self.headers)
            assert response.status_code == 200
            doc = response.json()
            assert doc["doc_id"] == doc_id
            print(f"✓ Get document by ID: {doc_id}")
    
    def test_update_document_accept_adjustment(self):
        """Update document to mark as completed (Accept Adjustment flow)"""
        # Get list
        list_resp = requests.get(f"{BASE_URL}/api/documents", headers=self.headers)
        docs = list_resp.json()
        
        # Find a failed document
        failed_doc = next((d for d in docs if d.get("ocr_status") == "failed"), None)
        if failed_doc:
            doc_id = failed_doc["doc_id"]
            # Accept adjustment
            response = requests.put(
                f"{BASE_URL}/api/documents/{doc_id}",
                json={"ocr_status": "completed", "status": "accepted"},
                headers=self.headers
            )
            assert response.status_code == 200
            print(f"✓ Document updated (Accept Adjustment): {doc_id}")
            
            # Verify update
            verify_resp = requests.get(f"{BASE_URL}/api/documents/{doc_id}", headers=self.headers)
            updated_doc = verify_resp.json()
            assert updated_doc["ocr_status"] == "completed"
            print(f"✓ Document status verified as completed")
        else:
            print("⚠ No failed document to test accept adjustment")


class TestDocumentEscalation:
    """Test document escalation (creates notification)"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_escalate_document(self):
        """Escalate a document should create notification"""
        # Get documents
        list_resp = requests.get(f"{BASE_URL}/api/documents", headers=self.headers)
        docs = list_resp.json()
        
        if docs:
            doc_id = docs[0]["doc_id"]
            response = requests.post(
                f"{BASE_URL}/api/documents/{doc_id}/escalate",
                json={"escalation_type": "provider", "message": "Test escalation"},
                headers=self.headers
            )
            assert response.status_code == 200
            data = response.json()
            assert "notification_id" in data
            print(f"✓ Document escalated: {doc_id}")
            print(f"  - Notification created: {data['notification_id']}")


class TestConnections:
    """Test connections/integrations endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_connections(self):
        """Get available connections"""
        response = requests.get(f"{BASE_URL}/api/connections", headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "insurance" in data
        assert "providers" in data
        assert "sync_settings" in data
        
        print(f"✓ Connections fetched:")
        print(f"  - Insurance payers: {len(data['insurance'])}")
        print(f"  - Provider portals: {len(data['providers'])}")
        
        # Verify BlueCross exists
        bluecross = next((c for c in data['insurance'] if c['id'] == 'bluecross'), None)
        assert bluecross is not None
        assert bluecross['name'] == "BlueCross BlueShield"
        print(f"✓ BlueCross BlueShield found in insurance list")
    
    def test_connect_to_bluecross(self):
        """Connect to BlueCross BlueShield"""
        response = requests.post(
            f"{BASE_URL}/api/connections/bluecross/connect",
            json={},
            headers=self.headers
        )
        # Could be 200 (new connection) or 400 (already connected)
        assert response.status_code in [200, 400]
        
        if response.status_code == 200:
            data = response.json()
            assert "connection_id" in data
            print(f"✓ Connected to BlueCross")
        else:
            print("✓ BlueCross already connected")
        
        # Verify connection
        verify_resp = requests.get(f"{BASE_URL}/api/connections", headers=self.headers)
        connections = verify_resp.json()
        bluecross = next((c for c in connections['insurance'] if c['id'] == 'bluecross'), None)
        assert bluecross['connected'] == True
        print(f"✓ BlueCross connection verified")
    
    def test_sync_connection(self):
        """Sync a connected service"""
        # First ensure connected
        requests.post(f"{BASE_URL}/api/connections/bluecross/connect", json={}, headers=self.headers)
        
        # Sync
        response = requests.post(
            f"{BASE_URL}/api/connections/bluecross/sync",
            json={},
            headers=self.headers
        )
        assert response.status_code == 200
        data = response.json()
        assert "last_sync" in data
        print(f"✓ Sync completed: {data['last_sync']}")
    
    def test_disconnect_from_bluecross(self):
        """Disconnect from BlueCross"""
        # First ensure connected
        requests.post(f"{BASE_URL}/api/connections/bluecross/connect", json={}, headers=self.headers)
        
        # Disconnect
        response = requests.delete(
            f"{BASE_URL}/api/connections/bluecross",
            headers=self.headers
        )
        assert response.status_code == 200
        print(f"✓ Disconnected from BlueCross")
        
        # Verify disconnection
        verify_resp = requests.get(f"{BASE_URL}/api/connections", headers=self.headers)
        connections = verify_resp.json()
        bluecross = next((c for c in connections['insurance'] if c['id'] == 'bluecross'), None)
        assert bluecross['connected'] == False
        print(f"✓ Disconnection verified")


class TestFreeUserConnectionRestriction:
    """Test that free users cannot connect to integrations"""
    
    def test_free_user_cannot_connect(self):
        """Free patient should get 403 when trying to connect"""
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=FREE_PATIENT)
        token = login_resp.json()["session_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.post(
            f"{BASE_URL}/api/connections/bluecross/connect",
            json={},
            headers=headers
        )
        assert response.status_code == 403
        data = response.json()
        assert "Pro plan required" in data.get("detail", "")
        print(f"✓ Free user correctly blocked from connecting: {data['detail']}")


class TestClaims:
    """Test claims endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_claims_list(self):
        """Get user's claims"""
        response = requests.get(f"{BASE_URL}/api/claims", headers=self.headers)
        assert response.status_code == 200
        claims = response.json()
        assert isinstance(claims, list)
        print(f"✓ Claims fetched: {len(claims)} claims")
        
        if claims:
            # Count statuses
            statuses = {}
            for c in claims:
                status = c.get("status", "unknown")
                statuses[status] = statuses.get(status, 0) + 1
            print(f"  - Statuses: {statuses}")


class TestNotifications:
    """Test notifications endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_notifications(self):
        """Get user's notifications"""
        response = requests.get(f"{BASE_URL}/api/notifications", headers=self.headers)
        assert response.status_code == 200
        notifications = response.json()
        assert isinstance(notifications, list)
        print(f"✓ Notifications fetched: {len(notifications)} notifications")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
