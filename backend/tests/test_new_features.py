"""
Healthcare Finance AI - New Features Tests (Iteration 4)
Tests: AI Reconciliation, Denial Prediction, AR Aging, Disputes, Payments, FHIR/EHR endpoints, Alerts
"""

import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
PRO_PATIENT = {"email": "pro.patient@example.com", "password": "DemoPass123"}
PRO_PROVIDER = {"email": "pro.provider@example.com", "password": "DemoPass123"}
PRO_PAYER = {"email": "pro.payer@example.com", "password": "DemoPass123"}


class TestReconciliationEndpoints:
    """Test AI Reconciliation endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_reconciliation_history(self):
        """GET /api/reconciliation/history - Get reconciliation run history"""
        response = requests.get(f"{BASE_URL}/api/reconciliation/history", headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Reconciliation history: {len(data)} runs")
        
        if data:
            run = data[0]
            assert "run_id" in run
            assert "user_id" in run
            assert "created_at" in run
            print(f"  - Latest run: {run['run_id']}")
    
    def test_reconciliation_run_endpoint(self):
        """POST /api/reconciliation/run - Run AI reconciliation (may timeout, just check endpoint accepts)"""
        response = requests.post(f"{BASE_URL}/api/reconciliation/run", json={}, headers=self.headers, timeout=30)
        # Should return 200 or a structured result
        assert response.status_code == 200
        data = response.json()
        assert "total_documents" in data
        assert "total_claims" in data
        assert "reconciled" in data or "results" in data
        print(f"✓ Reconciliation run successful:")
        print(f"  - Total documents: {data.get('total_documents', 0)}")
        print(f"  - Total claims: {data.get('total_claims', 0)}")
        print(f"  - Results: {len(data.get('results', []))}")


class TestDisputeEndpoints:
    """Test Dispute Resolution endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
        # Get a claim to use for dispute
        claims_resp = requests.get(f"{BASE_URL}/api/claims", headers=self.headers)
        self.claims = claims_resp.json()
    
    def test_get_disputes_list(self):
        """GET /api/disputes - Get user's disputes"""
        response = requests.get(f"{BASE_URL}/api/disputes", headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Disputes fetched: {len(data)} disputes")
        
        # Check structure if disputes exist
        if data:
            dispute = data[0]
            assert "dispute_id" in dispute
            assert "claim_id" in dispute
            assert "status" in dispute
            assert "messages" in dispute
            print(f"  - Dispute ID: {dispute['dispute_id']}, Status: {dispute['status']}")
    
    def test_create_dispute(self):
        """POST /api/disputes - Create a new dispute"""
        if not self.claims:
            pytest.skip("No claims available to create dispute")
        
        claim_id = self.claims[0]["claim_id"]
        dispute_data = {
            "claim_id": claim_id,
            "reason": "TEST_Overbilling - incorrect amount charged",
            "description": "TEST_DISPUTE: The amount charged does not match my EOB",
            "disputed_amount": 100.00
        }
        
        response = requests.post(f"{BASE_URL}/api/disputes", json=dispute_data, headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "dispute_id" in data
        assert "status" in data
        assert data["status"] == "open"
        assert "messages" in data
        assert len(data["messages"]) >= 1  # Initial message
        
        print(f"✓ Dispute created: {data['dispute_id']}")
        print(f"  - Claim: {data.get('claim_number')}")
        print(f"  - Status: {data['status']}")
        
        # Save for subsequent tests
        self.created_dispute_id = data["dispute_id"]
        return data["dispute_id"]
    
    def test_get_dispute_by_id(self):
        """GET /api/disputes/{dispute_id} - Get specific dispute"""
        # Get list first
        list_resp = requests.get(f"{BASE_URL}/api/disputes", headers=self.headers)
        disputes = list_resp.json()
        
        if not disputes:
            pytest.skip("No disputes to test")
        
        dispute_id = disputes[0]["dispute_id"]
        response = requests.get(f"{BASE_URL}/api/disputes/{dispute_id}", headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        
        assert data["dispute_id"] == dispute_id
        assert "messages" in data
        print(f"✓ Dispute fetched: {dispute_id}")
        print(f"  - Messages: {len(data['messages'])}")
    
    def test_add_dispute_message(self):
        """POST /api/disputes/{dispute_id}/message - Add message to dispute"""
        # Get an open dispute
        list_resp = requests.get(f"{BASE_URL}/api/disputes", headers=self.headers)
        disputes = list_resp.json()
        open_dispute = next((d for d in disputes if d["status"] == "open"), None)
        
        if not open_dispute:
            pytest.skip("No open disputes to add message")
        
        dispute_id = open_dispute["dispute_id"]
        message_data = {"message": "TEST_MESSAGE: This is a test message from the testing agent"}
        
        response = requests.post(f"{BASE_URL}/api/disputes/{dispute_id}/message", json=message_data, headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "msg_id" in data
        assert "content" in data
        print(f"✓ Message added to dispute {dispute_id}")
        print(f"  - Message ID: {data['msg_id']}")


class TestDenialPrediction:
    """Test AI Denial Prediction endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
        claims_resp = requests.get(f"{BASE_URL}/api/claims", headers=self.headers)
        self.claims = claims_resp.json()
    
    def test_single_claim_denial_prediction(self):
        """POST /api/claims/{claim_id}/predict-denial - Get denial risk for single claim"""
        if not self.claims:
            pytest.skip("No claims available")
        
        claim_id = self.claims[0]["claim_id"]
        response = requests.post(f"{BASE_URL}/api/claims/{claim_id}/predict-denial", json={}, headers=self.headers, timeout=30)
        assert response.status_code == 200
        data = response.json()
        
        assert "risk_score" in data
        assert "risk_level" in data
        assert "risk_factors" in data
        assert "recommendations" in data
        
        print(f"✓ Denial prediction for claim {claim_id}:")
        print(f"  - Risk Score: {data['risk_score']}%")
        print(f"  - Risk Level: {data['risk_level']}")
        print(f"  - Factors: {len(data['risk_factors'])}")
        print(f"  - Recommendations: {len(data['recommendations'])}")


class TestProviderDenialPrediction:
    """Test batch denial prediction for providers"""
    
    def test_batch_denial_prediction(self):
        """POST /api/provider/predict-denials - Batch predict for all pending claims"""
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PROVIDER)
        token = login_resp.json()["session_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.post(f"{BASE_URL}/api/provider/predict-denials", json={}, headers=headers, timeout=60)
        assert response.status_code == 200
        data = response.json()
        
        assert "predictions" in data
        assert "total_analyzed" in data
        
        print(f"✓ Provider batch denial prediction:")
        print(f"  - Total analyzed: {data['total_analyzed']}")
        print(f"  - Predictions: {len(data['predictions'])}")


class TestARAgingEndpoint:
    """Test AR Aging Dashboard endpoint"""
    
    def test_ar_aging_data(self):
        """GET /api/provider/ar-aging - Get AR aging breakdown"""
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PROVIDER)
        token = login_resp.json()["session_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(f"{BASE_URL}/api/provider/ar-aging", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "total_outstanding" in data
        assert "total_claims" in data
        assert "buckets" in data
        assert "generated_at" in data
        
        buckets = data["buckets"]
        for bucket_name in ["0-30", "31-60", "61-90", "90+"]:
            assert bucket_name in buckets
            bucket = buckets[bucket_name]
            assert "count" in bucket
            assert "amount" in bucket
            assert "claims" in bucket
        
        print(f"✓ AR Aging data:")
        print(f"  - Total outstanding: ${data['total_outstanding']:.2f}")
        print(f"  - Total claims: {data['total_claims']}")
        for bucket_name, bucket in buckets.items():
            print(f"  - {bucket_name} days: {bucket['count']} claims, ${bucket['amount']:.2f}")
    
    def test_ar_aging_403_for_patient(self):
        """AR aging should be forbidden for patients"""
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        token = login_resp.json()["session_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(f"{BASE_URL}/api/provider/ar-aging", headers=headers)
        assert response.status_code == 403
        print("✓ AR aging correctly blocks patient access")


class TestPredictiveAlerts:
    """Test predictive alerts endpoint"""
    
    def test_patient_alerts(self):
        """GET /api/patient/alerts - Get predictive alerts for patient"""
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        token = login_resp.json()["session_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(f"{BASE_URL}/api/patient/alerts", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        assert isinstance(data, list)
        print(f"✓ Patient alerts: {len(data)} alerts")
        
        if data:
            alert = data[0]
            assert "type" in alert
            assert "severity" in alert
            assert "title" in alert
            assert "message" in alert
            
            # Group by type
            types = {}
            for a in data:
                t = a.get("type", "unknown")
                types[t] = types.get(t, 0) + 1
            print(f"  - Alert types: {types}")
    
    def test_alerts_403_for_provider(self):
        """Alerts endpoint should be patient only"""
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PROVIDER)
        token = login_resp.json()["session_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(f"{BASE_URL}/api/patient/alerts", headers=headers)
        assert response.status_code == 403
        print("✓ Patient alerts correctly blocks provider access")


class TestFHIREndpoints:
    """Test FHIR-compliant endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        self.user_id = login_resp.json()["user"]["user_id"]
        
        claims_resp = requests.get(f"{BASE_URL}/api/claims", headers=self.headers)
        self.claims = claims_resp.json()
    
    def test_fhir_patient_resource(self):
        """GET /api/fhir/patient/{id} - FHIR Patient resource"""
        response = requests.get(f"{BASE_URL}/api/fhir/patient/{self.user_id}", headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify FHIR structure
        assert data["resourceType"] == "Patient"
        assert data["id"] == self.user_id
        assert "name" in data
        assert "telecom" in data
        assert "meta" in data
        
        print(f"✓ FHIR Patient resource for {self.user_id}")
        print(f"  - Name: {data['name'][0].get('text')}")
    
    def test_fhir_claim_resource(self):
        """GET /api/fhir/claim/{id} - FHIR Claim resource"""
        if not self.claims:
            pytest.skip("No claims available")
        
        claim_id = self.claims[0]["claim_id"]
        response = requests.get(f"{BASE_URL}/api/fhir/claim/{claim_id}", headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify FHIR Claim structure
        assert data["resourceType"] == "Claim"
        assert data["id"] == claim_id
        assert "status" in data
        assert "type" in data
        assert "patient" in data
        assert "total" in data
        
        print(f"✓ FHIR Claim resource for {claim_id}")
        print(f"  - Status: {data['status']}")
        print(f"  - Total: ${data['total']['value']}")
    
    def test_fhir_eob_resource(self):
        """GET /api/fhir/eob/{claim_id} - FHIR ExplanationOfBenefit resource"""
        if not self.claims:
            pytest.skip("No claims available")
        
        claim_id = self.claims[0]["claim_id"]
        response = requests.get(f"{BASE_URL}/api/fhir/eob/{claim_id}", headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify FHIR EOB structure
        assert data["resourceType"] == "ExplanationOfBenefit"
        assert "id" in data
        assert "status" in data
        assert "outcome" in data
        assert "total" in data
        assert isinstance(data["total"], list)
        
        print(f"✓ FHIR EOB resource for {claim_id}")
        print(f"  - Outcome: {data['outcome']}")
        print(f"  - Totals: {len(data['total'])} categories")


class TestEHREndpoints:
    """Test EHR integration endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
    
    def test_get_available_ehrs(self):
        """GET /api/ehr/available - List available EHR systems"""
        response = requests.get(f"{BASE_URL}/api/ehr/available", headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        
        assert isinstance(data, list)
        print(f"✓ Available EHRs: {len(data)} systems")
        
        # Verify expected EHRs are present
        ehr_ids = [e["id"] for e in data]
        assert "epic" in ehr_ids
        assert "cerner" in ehr_ids
        assert "athena" in ehr_ids
        
        for ehr in data:
            assert "id" in ehr
            assert "name" in ehr
            assert "supported" in ehr
            print(f"  - {ehr['name']}: {'supported' if ehr['supported'] else 'not supported'}")
    
    def test_connect_to_ehr(self):
        """POST /api/ehr/{ehr_id}/connect - Connect to an EHR"""
        # Try to connect to Epic
        response = requests.post(f"{BASE_URL}/api/ehr/epic/connect", json={}, headers=self.headers)
        # Could be 200 (new) or 400 (already connected)
        assert response.status_code in [200, 400]
        
        if response.status_code == 200:
            data = response.json()
            assert "ehr_id" in data
            print(f"✓ Connected to Epic EHR")
        else:
            print("✓ Epic EHR already connected")


class TestPaymentEndpoints:
    """Test payment processing endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
        claims_resp = requests.get(f"{BASE_URL}/api/claims", headers=self.headers)
        self.claims = claims_resp.json()
    
    def test_get_payment_summary(self):
        """GET /api/payments/summary - Get payment summary"""
        response = requests.get(f"{BASE_URL}/api/payments/summary", headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "total_outstanding" in data
        assert "total_paid_by_patient" in data
        assert "recent_payments" in data
        
        print(f"✓ Payment summary:")
        print(f"  - Outstanding: ${data['total_outstanding']:.2f}")
        print(f"  - Paid by patient: ${data['total_paid_by_patient']:.2f}")
        print(f"  - Recent payments: {len(data['recent_payments'])}")
    
    def test_make_payment(self):
        """POST /api/payments/make - Process a payment"""
        # Find a claim with balance
        claim_with_balance = next((c for c in self.claims if c.get("patient_owed", 0) > 0), None)
        
        if not claim_with_balance:
            pytest.skip("No claims with balance to pay")
        
        claim_id = claim_with_balance["claim_id"]
        original_owed = claim_with_balance["patient_owed"]
        payment_amount = min(10.00, original_owed)  # Pay $10 or less
        
        payment_data = {
            "claim_id": claim_id,
            "amount": payment_amount,
            "method": "card"
        }
        
        response = requests.post(f"{BASE_URL}/api/payments/make", json=payment_data, headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "payment_id" in data
        assert "status" in data
        assert data["status"] == "completed"
        assert data["amount"] == payment_amount
        
        print(f"✓ Payment processed:")
        print(f"  - Payment ID: {data['payment_id']}")
        print(f"  - Amount: ${data['amount']:.2f}")
        
        # Verify claim balance updated
        verify_resp = requests.get(f"{BASE_URL}/api/claims/{claim_id}", headers=self.headers)
        updated_claim = verify_resp.json()
        expected_new_balance = max(0, original_owed - payment_amount)
        assert abs(updated_claim["patient_owed"] - expected_new_balance) < 0.01
        print(f"  - New balance: ${updated_claim['patient_owed']:.2f}")


class TestClaimTimeline:
    """Test claim timeline endpoint"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
        claims_resp = requests.get(f"{BASE_URL}/api/claims", headers=self.headers)
        self.claims = claims_resp.json()
    
    def test_get_claim_timeline(self):
        """GET /api/claims/{claim_id}/timeline - Get claim journey timeline"""
        if not self.claims:
            pytest.skip("No claims available")
        
        claim_id = self.claims[0]["claim_id"]
        response = requests.get(f"{BASE_URL}/api/claims/{claim_id}/timeline", headers=self.headers)
        assert response.status_code == 200
        data = response.json()
        
        assert "claim_id" in data
        assert "claim_number" in data
        assert "current_status" in data
        assert "timeline" in data
        
        timeline = data["timeline"]
        assert isinstance(timeline, list)
        assert len(timeline) >= 1  # At least submission step
        
        for step in timeline:
            assert "stage" in step
            assert "title" in step
            assert "status" in step
        
        print(f"✓ Claim timeline for {claim_id}:")
        print(f"  - Current status: {data['current_status']}")
        print(f"  - Timeline steps: {len(timeline)}")
        for step in timeline:
            print(f"    - {step['stage']}: {step['status']}")


class TestClaimExplain:
    """Test AI claim explanation"""
    
    @pytest.fixture(autouse=True)
    def setup_session(self):
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=PRO_PATIENT)
        self.token = login_resp.json()["session_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
        claims_resp = requests.get(f"{BASE_URL}/api/claims", headers=self.headers)
        self.claims = claims_resp.json()
    
    def test_explain_claim(self):
        """POST /api/claims/{claim_id}/explain - AI explanation of claim"""
        if not self.claims:
            pytest.skip("No claims available")
        
        claim_id = self.claims[0]["claim_id"]
        response = requests.post(f"{BASE_URL}/api/claims/{claim_id}/explain", json={}, headers=self.headers, timeout=30)
        assert response.status_code == 200
        data = response.json()
        
        assert "explanation" in data
        assert len(data["explanation"]) > 0
        
        print(f"✓ AI explanation generated for claim {claim_id}")
        print(f"  - Length: {len(data['explanation'])} characters")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
