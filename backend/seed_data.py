import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
from datetime import datetime, timezone, timedelta
import uuid

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
db_name = os.environ.get('DB_NAME', 'test_database')

async def seed_sample_data():
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    print("🌱 Seeding sample healthcare data...")
    
    # Find or create a test patient
    test_patient = await db.users.find_one({"email": "demo.patient@example.com"})
    if not test_patient:
        test_patient = {
            "user_id": f"user_{uuid.uuid4().hex[:12]}",
            "email": "demo.patient@example.com",
            "name": "Demo Patient",
            "role": "patient",
            "tier": "pro",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(test_patient)
        print(f"✓ Created demo patient: {test_patient['email']}")
    
    patient_id = test_patient["user_id"]
    
    # Sample Claims Data
    claims_data = [
        {
            "claim_id": f"claim_{uuid.uuid4().hex[:8]}",
            "patient_id": patient_id,
            "claim_number": "CLM-2024-001",
            "service_date": "2024-01-15",
            "status": "paid",
            "billed_amount": 450.00,
            "allowed_amount": 350.00,
            "paid_amount": 280.00,
            "patient_owed": 70.00,
            "discrepancies": [],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "claim_id": f"claim_{uuid.uuid4().hex[:8]}",
            "patient_id": patient_id,
            "claim_number": "CLM-2024-002",
            "service_date": "2024-02-01",
            "status": "in_review",
            "billed_amount": 1250.00,
            "allowed_amount": 950.00,
            "paid_amount": 760.00,
            "patient_owed": 190.00,
            "discrepancies": [
                {"type": "Pending Review", "description": "Waiting for additional documentation"}
            ],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "claim_id": f"claim_{uuid.uuid4().hex[:8]}",
            "patient_id": patient_id,
            "claim_number": "CLM-2024-003",
            "service_date": "2024-02-05",
            "status": "denied",
            "billed_amount": 850.00,
            "allowed_amount": 0.00,
            "paid_amount": 0.00,
            "patient_owed": 850.00,
            "discrepancies": [
                {"type": "Denial", "description": "Service not covered - missing prior authorization"},
                {"type": "Overbilling", "description": "Full patient responsibility due to denial"}
            ],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    # Insert sample claims
    for claim in claims_data:
        existing = await db.claims.find_one({"claim_number": claim["claim_number"]})
        if not existing:
            await db.claims.insert_one(claim)
            print(f"✓ Created claim: {claim['claim_number']} - Status: {claim['status']}")
    
    # Sample Notifications
    notifications = [
        {
            "notif_id": f"notif_{uuid.uuid4().hex[:8]}",
            "user_id": patient_id,
            "type": "New Bill",
            "message": "New medical bill received for office visit on 02/05",
            "read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "notif_id": f"notif_{uuid.uuid4().hex[:8]}",
            "user_id": patient_id,
            "type": "Claim Denial",
            "message": "Claim CLM-2024-003 was denied - prior authorization missing",
            "read": False,
            "created_at": (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()
        },
        {
            "notif_id": f"notif_{uuid.uuid4().hex[:8]}",
            "user_id": patient_id,
            "type": "Payment Due",
            "message": "Payment of $70.00 due in 7 days for claim CLM-2024-001",
            "read": False,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
        }
    ]
    
    for notif in notifications:
        existing = await db.notifications.find_one({"notif_id": notif["notif_id"]})
        if not existing:
            await db.notifications.insert_one(notif)
            print(f"✓ Created notification: {notif['type']}")
    
    # Sample Documents
    documents = [
        {
            "doc_id": f"doc_{uuid.uuid4().hex[:8]}",
            "user_id": patient_id,
            "doc_type": "eob",
            "filename": "BlueCross_EOB_Jan2024.pdf",
            "file_data": "",  # Empty for demo
            "upload_date": (datetime.now(timezone.utc) - timedelta(days=20)).isoformat(),
            "ocr_status": "completed"
        },
        {
            "doc_id": f"doc_{uuid.uuid4().hex[:8]}",
            "user_id": patient_id,
            "doc_type": "bill",
            "filename": "Downtown_Clinic_Bill_Feb2024.pdf",
            "file_data": "",
            "upload_date": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat(),
            "ocr_status": "completed"
        },
        {
            "doc_id": f"doc_{uuid.uuid4().hex[:8]}",
            "user_id": patient_id,
            "doc_type": "eob",
            "filename": "Aetna_EOB_Feb2024.pdf",
            "file_data": "",
            "upload_date": (datetime.now(timezone.utc) - timedelta(days=2)).isoformat(),
            "ocr_status": "processing"
        }
    ]
    
    for doc in documents:
        existing = await db.documents.find_one({"filename": doc["filename"], "user_id": patient_id})
        if not existing:
            await db.documents.insert_one(doc)
            print(f"✓ Created document: {doc['filename']} - Status: {doc['ocr_status']}")
    
    print("\n✅ Sample data seeding complete!")
    print(f"📧 Demo user email: demo.patient@example.com")
    print(f"🔑 Demo user password: DemoPass123\n")
    
    # Create demo user password
    import bcrypt
    hashed = bcrypt.hashpw("DemoPass123".encode(), bcrypt.gensalt())
    await db.users.update_one(
        {"email": "demo.patient@example.com"},
        {"$set": {"password_hash": hashed.decode()}}
    )
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_sample_data())