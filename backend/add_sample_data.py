import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
from datetime import datetime, timezone, timedelta
import uuid
import random

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
db_name = os.environ.get('DB_NAME', 'test_database')

async def add_comprehensive_data():
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    print("\n" + "="*70)
    print("🌱 ADDING COMPREHENSIVE SAMPLE DATA TO ALL TEST USERS")
    print("="*70 + "\n")
    
    # Get all test users
    test_emails = [
        "patient.free@test.com",
        "patient.pro@test.com",
        "provider.pro@test.com",
        "payer.pro@test.com",
        "admin@healthfinance.ai",
        "demo.patient@example.com",
        "nitinlpatil12@gmail.com"
    ]
    
    for email in test_emails:
        user = await db.users.find_one({"email": email})
        if not user:
            print(f"⚠️  User {email} not found, skipping...")
            continue
        
        user_id = user["user_id"]
        role = user.get("role", "patient")
        
        print(f"\n📝 Adding data for: {email} ({role})")
        
        # Clear existing data for this user
        await db.claims.delete_many({"patient_id": user_id})
        await db.documents.delete_many({"user_id": user_id})
        await db.notifications.delete_many({"user_id": user_id})
        
        if role == "patient":
            # Add Claims
            claims = [
                {
                    "claim_id": f"claim_{uuid.uuid4().hex[:8]}",
                    "patient_id": user_id,
                    "provider_id": "prov_downtown_clinic",
                    "payer_id": "payer_bluecross",
                    "claim_number": f"CLM-2024-{random.randint(1000, 9999)}",
                    "service_date": "2024-01-15",
                    "status": "paid",
                    "billed_amount": 450.00,
                    "allowed_amount": 350.00,
                    "paid_amount": 280.00,
                    "patient_owed": 70.00,
                    "deductible": 50.00,
                    "copay": 20.00,
                    "coinsurance": 0.00,
                    "discrepancies": [],
                    "created_at": (datetime.now(timezone.utc) - timedelta(days=30)).isoformat(),
                    "updated_at": (datetime.now(timezone.utc) - timedelta(days=25)).isoformat()
                },
                {
                    "claim_id": f"claim_{uuid.uuid4().hex[:8]}",
                    "patient_id": user_id,
                    "provider_id": "prov_city_hospital",
                    "payer_id": "payer_bluecross",
                    "claim_number": f"CLM-2024-{random.randint(1000, 9999)}",
                    "service_date": "2024-02-01",
                    "status": "in_review",
                    "billed_amount": 1250.00,
                    "allowed_amount": 950.00,
                    "paid_amount": 760.00,
                    "patient_owed": 190.00,
                    "deductible": 150.00,
                    "copay": 40.00,
                    "coinsurance": 0.00,
                    "discrepancies": [
                        {"type": "Under Review", "description": "Additional documentation requested", "severity": "medium"}
                    ],
                    "created_at": (datetime.now(timezone.utc) - timedelta(days=15)).isoformat(),
                    "updated_at": (datetime.now(timezone.utc) - timedelta(days=10)).isoformat()
                },
                {
                    "claim_id": f"claim_{uuid.uuid4().hex[:8]}",
                    "patient_id": user_id,
                    "provider_id": "prov_specialty_clinic",
                    "payer_id": "payer_aetna",
                    "claim_number": f"CLM-2024-{random.randint(1000, 9999)}",
                    "service_date": "2024-02-10",
                    "status": "denied",
                    "billed_amount": 850.00,
                    "allowed_amount": 0.00,
                    "paid_amount": 0.00,
                    "patient_owed": 850.00,
                    "deductible": 0.00,
                    "copay": 0.00,
                    "coinsurance": 0.00,
                    "discrepancies": [
                        {"type": "Denial", "description": "Service not covered - missing prior authorization", "severity": "high"},
                        {"type": "Appeal Available", "description": "You can appeal this decision within 180 days", "severity": "high"}
                    ],
                    "created_at": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat(),
                    "updated_at": (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()
                },
                {
                    "claim_id": f"claim_{uuid.uuid4().hex[:8]}",
                    "patient_id": user_id,
                    "provider_id": "prov_lab_services",
                    "payer_id": "payer_bluecross",
                    "claim_number": f"CLM-2024-{random.randint(1000, 9999)}",
                    "service_date": "2024-02-14",
                    "status": "submitted",
                    "billed_amount": 320.00,
                    "allowed_amount": 280.00,
                    "paid_amount": 0.00,
                    "patient_owed": 0.00,
                    "deductible": 0.00,
                    "copay": 20.00,
                    "coinsurance": 0.00,
                    "discrepancies": [],
                    "created_at": datetime.now(timezone.utc).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            ]
            
            for claim in claims:
                await db.claims.insert_one(claim)
            print(f"   ✓ Added {len(claims)} claims")
            
            # Add Documents (EOBs and Bills)
            documents = [
                {
                    "doc_id": f"doc_{uuid.uuid4().hex[:8]}",
                    "user_id": user_id,
                    "doc_type": "eob",
                    "filename": "BlueCross_EOB_January_2024.pdf",
                    "file_data": "",
                    "upload_date": (datetime.now(timezone.utc) - timedelta(days=30)).isoformat(),
                    "ocr_status": "completed",
                    "ocr_data": {
                        "patient_name": user.get("name"),
                        "claim_number": claims[0]["claim_number"],
                        "service_date": "2024-01-15",
                        "billed_amount": 450.00,
                        "allowed_amount": 350.00,
                        "paid_amount": 280.00
                    }
                },
                {
                    "doc_id": f"doc_{uuid.uuid4().hex[:8]}",
                    "user_id": user_id,
                    "doc_type": "bill",
                    "filename": "City_Hospital_Bill_February_2024.pdf",
                    "file_data": "",
                    "upload_date": (datetime.now(timezone.utc) - timedelta(days=15)).isoformat(),
                    "ocr_status": "completed",
                    "ocr_data": {
                        "patient_name": user.get("name"),
                        "service_date": "2024-02-01",
                        "billed_amount": 1250.00
                    }
                },
                {
                    "doc_id": f"doc_{uuid.uuid4().hex[:8]}",
                    "user_id": user_id,
                    "doc_type": "eob",
                    "filename": "Aetna_EOB_February_2024.pdf",
                    "file_data": "",
                    "upload_date": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat(),
                    "ocr_status": "completed",
                    "ocr_data": {
                        "patient_name": user.get("name"),
                        "claim_number": claims[2]["claim_number"],
                        "service_date": "2024-02-10",
                        "status": "denied"
                    }
                },
                {
                    "doc_id": f"doc_{uuid.uuid4().hex[:8]}",
                    "user_id": user_id,
                    "doc_type": "bill",
                    "filename": "Lab_Services_Bill_Feb_14.pdf",
                    "file_data": "",
                    "upload_date": datetime.now(timezone.utc).isoformat(),
                    "ocr_status": "processing",
                    "ocr_data": None
                }
            ]
            
            for doc in documents:
                await db.documents.insert_one(doc)
            print(f"   ✓ Added {len(documents)} documents")
            
            # Add Notifications
            notifications = [
                {
                    "notif_id": f"notif_{uuid.uuid4().hex[:8]}",
                    "user_id": user_id,
                    "type": "New Document",
                    "message": "New lab bill received - processing with AI OCR",
                    "read": False,
                    "created_at": datetime.now(timezone.utc).isoformat()
                },
                {
                    "notif_id": f"notif_{uuid.uuid4().hex[:8]}",
                    "user_id": user_id,
                    "type": "Claim Denial",
                    "message": f"Claim {claims[2]['claim_number']} was denied - missing prior authorization. Appeal deadline: 180 days.",
                    "read": False,
                    "created_at": (datetime.now(timezone.utc) - timedelta(hours=12)).isoformat()
                },
                {
                    "notif_id": f"notif_{uuid.uuid4().hex[:8]}",
                    "user_id": user_id,
                    "type": "Payment Due",
                    "message": f"Payment of $70.00 due in 5 days for claim {claims[0]['claim_number']}",
                    "read": False,
                    "created_at": (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()
                },
                {
                    "notif_id": f"notif_{uuid.uuid4().hex[:8]}",
                    "user_id": user_id,
                    "type": "Claim Update",
                    "message": f"Claim {claims[1]['claim_number']} is under review - additional documentation requested",
                    "read": False,
                    "created_at": (datetime.now(timezone.utc) - timedelta(days=10)).isoformat()
                }
            ]
            
            for notif in notifications:
                await db.notifications.insert_one(notif)
            print(f"   ✓ Added {len(notifications)} notifications")
        
        elif role == "provider":
            # Add provider-specific claims
            provider_claims = [
                {
                    "claim_id": f"claim_{uuid.uuid4().hex[:8]}",
                    "patient_id": "patient_12345",
                    "provider_id": user_id,
                    "payer_id": "payer_bluecross",
                    "claim_number": f"CLM-2024-{random.randint(1000, 9999)}",
                    "service_date": "2024-01-20",
                    "status": "denied",
                    "billed_amount": 1200.00,
                    "allowed_amount": 0.00,
                    "paid_amount": 0.00,
                    "patient_owed": 1200.00,
                    "discrepancies": [{"type": "Denial", "description": "Missing documentation"}],
                    "created_at": (datetime.now(timezone.utc) - timedelta(days=20)).isoformat(),
                    "updated_at": (datetime.now(timezone.utc) - timedelta(days=15)).isoformat()
                },
                {
                    "claim_id": f"claim_{uuid.uuid4().hex[:8]}",
                    "patient_id": "patient_67890",
                    "provider_id": user_id,
                    "payer_id": "payer_aetna",
                    "claim_number": f"CLM-2024-{random.randint(1000, 9999)}",
                    "service_date": "2024-02-05",
                    "status": "in_review",
                    "billed_amount": 850.00,
                    "allowed_amount": 720.00,
                    "paid_amount": 0.00,
                    "patient_owed": 0.00,
                    "discrepancies": [],
                    "created_at": (datetime.now(timezone.utc) - timedelta(days=10)).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            ]
            for claim in provider_claims:
                await db.claims.insert_one(claim)
            print(f"   ✓ Added {len(provider_claims)} provider claims")
        
        elif role == "payer":
            # Add payer-specific claims
            payer_claims = [
                {
                    "claim_id": f"claim_{uuid.uuid4().hex[:8]}",
                    "patient_id": "patient_11111",
                    "provider_id": "provider_22222",
                    "payer_id": user_id,
                    "claim_number": f"CLM-2024-{random.randint(1000, 9999)}",
                    "service_date": "2024-01-25",
                    "status": "paid",
                    "billed_amount": 650.00,
                    "allowed_amount": 520.00,
                    "paid_amount": 416.00,
                    "patient_owed": 104.00,
                    "discrepancies": [],
                    "created_at": (datetime.now(timezone.utc) - timedelta(days=25)).isoformat(),
                    "updated_at": (datetime.now(timezone.utc) - timedelta(days=20)).isoformat()
                },
                {
                    "claim_id": f"claim_{uuid.uuid4().hex[:8]}",
                    "patient_id": "patient_33333",
                    "provider_id": "provider_44444",
                    "payer_id": user_id,
                    "claim_number": f"CLM-2024-{random.randint(1000, 9999)}",
                    "service_date": "2024-02-08",
                    "status": "denied",
                    "billed_amount": 920.00,
                    "allowed_amount": 0.00,
                    "paid_amount": 0.00,
                    "patient_owed": 920.00,
                    "discrepancies": [{"type": "Denial", "description": "Not medically necessary"}],
                    "created_at": (datetime.now(timezone.utc) - timedelta(days=8)).isoformat(),
                    "updated_at": (datetime.now(timezone.utc) - timedelta(days=3)).isoformat()
                }
            ]
            for claim in payer_claims:
                await db.claims.insert_one(claim)
            print(f"   ✓ Added {len(payer_claims)} payer claims")
    
    print("\n" + "="*70)
    print("✅ COMPREHENSIVE DATA ADDED TO ALL TEST USERS")
    print("="*70 + "\n")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(add_comprehensive_data())