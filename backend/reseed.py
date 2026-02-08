"""Reset and reseed database with proper test accounts and sample data."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from pymongo import MongoClient
from datetime import datetime, timezone, timedelta
import uuid
import bcrypt
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), '.env'))

mongo_url = os.environ['MONGO_URL']
db_name = os.environ['DB_NAME']
client = MongoClient(mongo_url)
db = client[db_name]

PASSWORD = "DemoPass123"
pw_hash = bcrypt.hashpw(PASSWORD.encode(), bcrypt.gensalt()).decode()

# Test accounts
ACCOUNTS = [
    {"email": "pro.patient@example.com", "name": "Sarah Mitchell", "role": "patient", "tier": "pro"},
    {"email": "free.patient@example.com", "name": "James Cooper", "role": "patient", "tier": "basic"},
    {"email": "pro.provider@example.com", "name": "Dr. Emily Chen", "role": "provider", "tier": "pro"},
    {"email": "pro.payer@example.com", "name": "BlueCross Admin", "role": "payer", "tier": "pro"},
    {"email": "demo.patient@example.com", "name": "Demo Patient", "role": "patient", "tier": "pro"},
]

def seed():
    print("Reseeding database...")
    
    # Clear old test data but preserve Google auth users
    for acc in ACCOUNTS:
        db.users.delete_many({"email": acc["email"]})
    
    user_ids = {}
    for acc in ACCOUNTS:
        uid = f"user_{uuid.uuid4().hex[:12]}"
        user_ids[acc["email"]] = uid
        doc = {
            "user_id": uid,
            "email": acc["email"],
            "password_hash": pw_hash,
            "name": acc["name"],
            "role": acc["role"],
            "tier": acc["tier"],
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        db.users.insert_one(doc)
        print(f"  Created: {acc['email']} ({acc['role']}/{acc['tier']})")
    
    # Seed data for patient accounts
    for email in ["pro.patient@example.com", "free.patient@example.com", "demo.patient@example.com"]:
        uid = user_ids[email]
        # Clear existing data
        db.claims.delete_many({"patient_id": uid})
        db.documents.delete_many({"user_id": uid})
        db.notifications.delete_many({"user_id": uid})
        
        # Claims
        claims = [
            {
                "claim_id": f"claim_{uuid.uuid4().hex[:8]}",
                "patient_id": uid,
                "provider_id": user_ids.get("pro.provider@example.com", "prov_001"),
                "payer_id": user_ids.get("pro.payer@example.com", "payer_001"),
                "claim_number": f"CLM-2024-{1001 + i}",
                "service_date": sd,
                "status": st,
                "billed_amount": ba,
                "allowed_amount": aa,
                "paid_amount": pa,
                "patient_owed": po,
                "discrepancies": disc,
                "created_at": (datetime.now(timezone.utc) - timedelta(days=30-i*7)).isoformat(),
                "updated_at": (datetime.now(timezone.utc) - timedelta(days=25-i*7)).isoformat()
            }
            for i, (sd, st, ba, aa, pa, po, disc) in enumerate([
                ("2024-01-15", "paid", 450.0, 350.0, 280.0, 70.0, []),
                ("2024-02-01", "in_review", 1250.0, 950.0, 760.0, 190.0, [{"type": "Under Review", "description": "Additional documentation requested", "severity": "medium"}]),
                ("2024-02-10", "denied", 850.0, 0.0, 0.0, 850.0, [{"type": "Denial", "description": "Missing prior authorization", "severity": "high"}]),
                ("2024-02-14", "submitted", 320.0, 280.0, 0.0, 0.0, []),
            ])
        ]
        for c in claims:
            db.claims.insert_one(c)
        
        # Documents - include a 'failed' one for AI Fix Assistant testing
        documents = [
            {"doc_id": f"doc_{uuid.uuid4().hex[:8]}", "user_id": uid, "doc_type": "eob",
             "filename": "BlueCross_EOB_Jan2024.pdf", "file_data": "", 
             "upload_date": (datetime.now(timezone.utc) - timedelta(days=30)).isoformat(),
             "ocr_status": "completed", "ocr_data": {"patient_name": "Sarah Mitchell", "billed_amount": 450.0, "allowed_amount": 350.0, "paid_amount": 280.0}},
            {"doc_id": f"doc_{uuid.uuid4().hex[:8]}", "user_id": uid, "doc_type": "bill",
             "filename": "City_Hospital_Bill_Feb2024.pdf", "file_data": "",
             "upload_date": (datetime.now(timezone.utc) - timedelta(days=15)).isoformat(),
             "ocr_status": "completed", "ocr_data": {"patient_name": "Sarah Mitchell", "billed_amount": 1250.0}},
            {"doc_id": f"doc_{uuid.uuid4().hex[:8]}", "user_id": uid, "doc_type": "eob",
             "filename": "Aetna_EOB_Denied_Feb2024.pdf", "file_data": "",
             "upload_date": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat(),
             "ocr_status": "failed", "ocr_data": None},
            {"doc_id": f"doc_{uuid.uuid4().hex[:8]}", "user_id": uid, "doc_type": "bill",
             "filename": "Lab_Services_Bill_Feb14.pdf", "file_data": "",
             "upload_date": datetime.now(timezone.utc).isoformat(),
             "ocr_status": "processing", "ocr_data": None},
        ]
        for d in documents:
            db.documents.insert_one(d)
        
        # Notifications
        notifications = [
            {"notif_id": f"notif_{uuid.uuid4().hex[:8]}", "user_id": uid, "type": "Claim Denial",
             "message": f"Claim CLM-2024-1003 was denied - missing prior authorization", "read": False,
             "created_at": (datetime.now(timezone.utc) - timedelta(hours=6)).isoformat()},
            {"notif_id": f"notif_{uuid.uuid4().hex[:8]}", "user_id": uid, "type": "Payment Due",
             "message": "Payment of $70.00 due in 5 days for claim CLM-2024-1001", "read": False,
             "created_at": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()},
            {"notif_id": f"notif_{uuid.uuid4().hex[:8]}", "user_id": uid, "type": "Document Processed",
             "message": "BlueCross_EOB_Jan2024.pdf has been processed and reconciled", "read": True,
             "created_at": (datetime.now(timezone.utc) - timedelta(days=3)).isoformat()},
        ]
        for n in notifications:
            db.notifications.insert_one(n)
        
        print(f"  Seeded data for {email}: 4 claims, 4 docs, 3 notifications")
    
    # Seed provider data (use external payer IDs to avoid cascade-delete)
    prov_uid = user_ids["pro.provider@example.com"]
    db.claims.delete_many({"provider_id": prov_uid})
    provider_claims = [
        {"claim_id": f"claim_{uuid.uuid4().hex[:8]}", "patient_id": "ext_patient_001",
         "provider_id": prov_uid, "payer_id": "ext_payer_bluecross",
         "claim_number": "CLM-2024-5001", "service_date": "2024-01-20", "status": "denied",
         "billed_amount": 1200.0, "allowed_amount": 0.0, "paid_amount": 0.0, "patient_owed": 1200.0,
         "discrepancies": [{"type": "Denial", "description": "Missing documentation"}],
         "created_at": (datetime.now(timezone.utc) - timedelta(days=20)).isoformat(),
         "updated_at": (datetime.now(timezone.utc) - timedelta(days=15)).isoformat()},
        {"claim_id": f"claim_{uuid.uuid4().hex[:8]}", "patient_id": "ext_patient_002",
         "provider_id": prov_uid, "payer_id": user_ids["pro.payer@example.com"],
         "claim_number": "CLM-2024-5002", "service_date": "2024-02-05", "status": "in_review",
         "billed_amount": 850.0, "allowed_amount": 720.0, "paid_amount": 0.0, "patient_owed": 0.0,
         "discrepancies": [],
         "created_at": (datetime.now(timezone.utc) - timedelta(days=10)).isoformat(),
         "updated_at": datetime.now(timezone.utc).isoformat()},
        {"claim_id": f"claim_{uuid.uuid4().hex[:8]}", "patient_id": "ext_patient_003",
         "provider_id": prov_uid, "payer_id": user_ids["pro.payer@example.com"],
         "claim_number": "CLM-2024-5003", "service_date": "2024-02-12", "status": "paid",
         "billed_amount": 600.0, "allowed_amount": 480.0, "paid_amount": 384.0, "patient_owed": 96.0,
         "discrepancies": [],
         "created_at": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat(),
         "updated_at": (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()},
    ]
    for c in provider_claims:
        db.claims.insert_one(c)
    print(f"  Seeded 3 claims for provider")
    
    # Seed payer data
    payer_uid = user_ids["pro.payer@example.com"]
    db.claims.delete_many({"payer_id": payer_uid})
    payer_claims = [
        {"claim_id": f"claim_{uuid.uuid4().hex[:8]}", "patient_id": "ext_patient_010",
         "provider_id": "ext_provider_010", "payer_id": payer_uid,
         "claim_number": "CLM-2024-8001", "service_date": "2024-01-25", "status": "paid",
         "billed_amount": 650.0, "allowed_amount": 520.0, "paid_amount": 416.0, "patient_owed": 104.0,
         "discrepancies": [],
         "created_at": (datetime.now(timezone.utc) - timedelta(days=25)).isoformat(),
         "updated_at": (datetime.now(timezone.utc) - timedelta(days=20)).isoformat()},
        {"claim_id": f"claim_{uuid.uuid4().hex[:8]}", "patient_id": "ext_patient_011",
         "provider_id": "ext_provider_011", "payer_id": payer_uid,
         "claim_number": "CLM-2024-8002", "service_date": "2024-02-08", "status": "denied",
         "billed_amount": 920.0, "allowed_amount": 0.0, "paid_amount": 0.0, "patient_owed": 920.0,
         "discrepancies": [{"type": "Denial", "description": "Not medically necessary"}],
         "created_at": (datetime.now(timezone.utc) - timedelta(days=8)).isoformat(),
         "updated_at": (datetime.now(timezone.utc) - timedelta(days=3)).isoformat()},
    ]
    for c in payer_claims:
        db.claims.insert_one(c)
    print(f"  Seeded 2 claims for payer")
    
    print(f"\nAll accounts use password: {PASSWORD}")
    print("Done!")

if __name__ == "__main__":
    seed()
