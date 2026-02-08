from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Cookie, Response, Header
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import base64
import bcrypt
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Secret
JWT_SECRET = os.environ.get('JWT_SECRET', 'healthcare-finance-secret-key-2026')
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    user_id: str
    email: str
    name: str
    role: str  # patient, provider, payer
    organization_id: Optional[str] = None
    tier: str = "basic"  # basic, pro
    picture: Optional[str] = None
    created_at: datetime

class UserSession(BaseModel):
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class Document(BaseModel):
    doc_id: str
    user_id: str
    organization_id: Optional[str] = None
    doc_type: str  # eob, bill, remittance
    filename: str
    file_data: str  # base64
    upload_date: datetime
    ocr_status: str = "pending"  # pending, processing, completed, failed
    ocr_data: Optional[Dict[str, Any]] = None

class OCRExtraction(BaseModel):
    extraction_id: str
    doc_id: str
    patient_name: Optional[str] = None
    patient_id: Optional[str] = None
    provider_name: Optional[str] = None
    provider_npi: Optional[str] = None
    payer_name: Optional[str] = None
    service_date: Optional[str] = None
    claim_number: Optional[str] = None
    cpt_codes: List[str] = []
    icd_codes: List[str] = []
    billed_amount: float = 0.0
    allowed_amount: float = 0.0
    paid_by_insurance: float = 0.0
    patient_responsibility: float = 0.0
    deductible: float = 0.0
    copay: float = 0.0
    coinsurance: float = 0.0
    raw_text: str = ""
    extracted_at: datetime

class Claim(BaseModel):
    claim_id: str
    patient_id: str
    provider_id: Optional[str] = None
    payer_id: Optional[str] = None
    claim_number: str
    service_date: str
    status: str  # submitted, in_review, paid, denied, appealed
    billed_amount: float
    allowed_amount: float
    paid_amount: float
    patient_owed: float
    discrepancies: List[Dict[str, Any]] = []
    created_at: datetime
    updated_at: datetime

class Notification(BaseModel):
    notif_id: str
    user_id: str
    type: str  # bill_due, denial, discrepancy, payment
    message: str
    read: bool = False
    created_at: datetime

# Auth Helper
def create_session_token() -> str:
    return f"session_{uuid.uuid4().hex}"

def create_jwt_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

def verify_jwt_token(token: str) -> Dict[str, Any]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(
    session_token: Optional[str] = Cookie(None),
    authorization: Optional[str] = Header(None)
) -> Dict[str, Any]:
    token = session_token
    if not token and authorization:
        if authorization.startswith("Bearer "):
            token = authorization[7:]
    
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Check session in DB
    session_doc = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="Session not found")
    
    # Check expiry
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    # Get user
    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user_doc

# Auth Routes
@api_router.get("/")
async def root():
    return {"message": "HealthFinance AI API"}

@api_router.post("/auth/register")
async def register(req: RegisterRequest):
    # Check if user exists
    existing = await db.users.find_one({"email": req.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Hash password
    hashed = bcrypt.hashpw(req.password.encode(), bcrypt.gensalt())
    
    # Create user
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user_doc = {
        "user_id": user_id,
        "email": req.email,
        "password_hash": hashed.decode(),
        "name": req.name,
        "role": req.role,
        "tier": "basic",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    # Create session
    session_token = create_session_token()
    session_doc = {
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.user_sessions.insert_one(session_doc)
    
    response = JSONResponse(content={
        "user": {"user_id": user_id, "email": req.email, "name": req.name, "role": req.role, "tier": "basic"},
        "session_token": session_token
    })
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7*24*60*60,
        path="/"
    )
    return response

@api_router.post("/auth/login")
async def login(req: LoginRequest):
    user_doc = await db.users.find_one({"email": req.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password
    if not bcrypt.checkpw(req.password.encode(), user_doc["password_hash"].encode()):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create session
    session_token = create_session_token()
    session_doc = {
        "user_id": user_doc["user_id"],
        "session_token": session_token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.user_sessions.insert_one(session_doc)
    
    response = JSONResponse(content={
        "user": {
            "user_id": user_doc["user_id"],
            "email": user_doc["email"],
            "name": user_doc["name"],
            "role": user_doc["role"],
            "tier": user_doc.get("tier", "basic")
        },
        "session_token": session_token
    })
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7*24*60*60,
        path="/"
    )
    return response

@api_router.get("/auth/session")
async def get_session(session_id: str = Header(alias="X-Session-ID"), response: Response = None):
    # Emergent auth integration
    import httpx
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session")
        
        data = resp.json()
        
        # Find or create user
        user_doc = await db.users.find_one({"email": data["email"]}, {"_id": 0})
        if not user_doc:
            # Create new user from Google auth
            user_id = f"user_{uuid.uuid4().hex[:12]}"
            user_doc = {
                "user_id": user_id,
                "email": data["email"],
                "name": data["name"],
                "picture": data.get("picture"),
                "role": "patient",  # Default role for Google auth
                "tier": "basic",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.users.insert_one(user_doc)
        
        # Create session
        session_token = data["session_token"]
        session_doc = {
            "user_id": user_doc["user_id"],
            "session_token": session_token,
            "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.user_sessions.insert_one(session_doc)
        
        # Return response with cookie set
        json_response = JSONResponse(content={
            "user": {
                "user_id": user_doc["user_id"],
                "email": user_doc["email"],
                "name": user_doc["name"],
                "role": user_doc["role"],
                "tier": user_doc.get("tier", "basic"),
                "picture": user_doc.get("picture")
            },
            "session_token": session_token
        })
        json_response.set_cookie(
            key="session_token",
            value=session_token,
            httponly=True,
            secure=True,
            samesite="none",
            max_age=7*24*60*60,
            path="/"
        )
        return json_response

@api_router.get("/auth/me")
async def get_me(user: Dict = Depends(get_current_user)):
    return user

@api_router.post("/auth/logout")
async def logout(response: Response, user: Dict = Depends(get_current_user), session_token: Optional[str] = Cookie(None)):
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/")
    return {"message": "Logged out"}

# Document Upload & OCR
@api_router.post("/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    doc_type: str = "eob",
    user: Dict = Depends(get_current_user)
):
    # Read file
    file_data = await file.read()
    file_base64 = base64.b64encode(file_data).decode()
    
    # Create document
    doc_id = f"doc_{uuid.uuid4().hex[:12]}"
    doc = {
        "doc_id": doc_id,
        "user_id": user["user_id"],
        "organization_id": user.get("organization_id"),
        "doc_type": doc_type,
        "filename": file.filename,
        "file_data": file_base64,
        "upload_date": datetime.now(timezone.utc).isoformat(),
        "ocr_status": "pending"
    }
    await db.documents.insert_one(doc)
    
    # Process OCR asynchronously (simplified for MVP)
    try:
        # Use Gemini Vision for OCR
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"ocr_{doc_id}",
            system_message="You are an expert at extracting healthcare billing information from EOBs, medical bills, and remittance advice documents."
        ).with_model("gemini", "gemini-2.5-flash")
        
        image_content = ImageContent(image_base64=file_base64)
        prompt = """Extract all key healthcare billing information from this document:
        - Patient name and ID
        - Provider name and NPI
        - Payer/Insurance name
        - Service date(s)
        - Claim number
        - CPT codes (procedure codes)
        - ICD codes (diagnosis codes)
        - Billed amount
        - Allowed amount
        - Paid by insurance
        - Patient responsibility
        - Deductible, copay, coinsurance amounts
        
        Return as JSON with these fields. If a field is not found, use null or empty array."""
        
        user_message = UserMessage(text=prompt, file_contents=[image_content])
        ocr_result = await chat.send_message(user_message)
        
        # Parse OCR result (simplified - would need better parsing)
        extraction_id = f"ext_{uuid.uuid4().hex[:12]}"
        extraction = {
            "extraction_id": extraction_id,
            "doc_id": doc_id,
            "raw_text": ocr_result,
            "extracted_at": datetime.now(timezone.utc).isoformat()
        }
        await db.ocr_extractions.insert_one(extraction)
        
        # Remove _id added by MongoDB insert before storing in document
        extraction.pop("_id", None)
        
        # Update document status
        await db.documents.update_one(
            {"doc_id": doc_id},
            {"$set": {"ocr_status": "completed", "ocr_data": extraction}}
        )
    except Exception as e:
        await db.documents.update_one(
            {"doc_id": doc_id},
            {"$set": {"ocr_status": "failed"}}
        )
        logging.error(f"OCR failed: {e}")
    
    return {"doc_id": doc_id, "status": "uploaded", "ocr_status": "processing"}

@api_router.get("/documents")
async def get_documents(user: Dict = Depends(get_current_user)):
    try:
        docs = await db.documents.find(
            {"user_id": user["user_id"]}, 
            {"_id": 0, "file_data": 0}
        ).to_list(100)
        for doc in docs:
            if isinstance(doc.get("upload_date"), datetime):
                doc["upload_date"] = doc["upload_date"].isoformat()
            if doc.get("ocr_data") and isinstance(doc["ocr_data"], dict):
                doc["ocr_data"].pop("_id", None)
                for k, v in list(doc["ocr_data"].items()):
                    if hasattr(v, '__str__') and 'ObjectId' in str(type(v)):
                        doc["ocr_data"][k] = str(v)
        return docs
    except Exception as e:
        logging.error(f"Get documents error: {e}")
        return []

@api_router.get("/documents/{doc_id}")
async def get_document(doc_id: str, user: Dict = Depends(get_current_user)):
    doc = await db.documents.find_one({"doc_id": doc_id, "user_id": user["user_id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc

# Claims
@api_router.get("/claims")
async def get_claims(user: Dict = Depends(get_current_user)):
    try:
        if user["role"] == "patient":
            claims = await db.claims.find({"patient_id": user["user_id"]}, {"_id": 0}).to_list(100)
        elif user["role"] == "provider":
            claims = await db.claims.find({"provider_id": user["user_id"]}, {"_id": 0}).to_list(100)
        else:  # payer
            claims = await db.claims.find({"payer_id": user["user_id"]}, {"_id": 0}).to_list(100)
        
        # Ensure all datetime objects are strings
        for claim in claims:
            if isinstance(claim.get("created_at"), datetime):
                claim["created_at"] = claim["created_at"].isoformat()
            if isinstance(claim.get("updated_at"), datetime):
                claim["updated_at"] = claim["updated_at"].isoformat()
        
        return claims
    except Exception as e:
        logging.error(f"Get claims error: {e}")
        return []

@api_router.get("/claims/{claim_id}")
async def get_claim(claim_id: str, user: Dict = Depends(get_current_user)):
    claim = await db.claims.find_one({"claim_id": claim_id}, {"_id": 0})
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    return claim

@api_router.post("/claims/{claim_id}/explain")
async def explain_claim(claim_id: str, user: Dict = Depends(get_current_user)):
    claim = await db.claims.find_one({"claim_id": claim_id}, {"_id": 0})
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    
    # Use LLM to explain in patient-friendly language
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"explain_{claim_id}",
        system_message="You are a compassionate healthcare billing advisor who explains complex insurance and billing details in simple, empathetic language."
    ).with_model("openai", "gpt-4o")
    
    prompt = f"""Please explain this medical claim to a patient in simple, empathetic language:
    
    Claim Number: {claim.get('claim_number')}
    Service Date: {claim.get('service_date')}
    Status: {claim.get('status')}
    Billed Amount: ${claim.get('billed_amount', 0)}
    Allowed Amount: ${claim.get('allowed_amount', 0)}
    Insurance Paid: ${claim.get('paid_amount', 0)}
    You Owe: ${claim.get('patient_owed', 0)}
    
    Explain what this means, why there's a difference between billed and allowed amounts, what the patient needs to do next, and provide reassurance."""
    
    user_message = UserMessage(text=prompt)
    explanation = await chat.send_message(user_message)
    
    return {"explanation": explanation}

# Patient Dashboard
@api_router.get("/patient/dashboard")
async def patient_dashboard(user: Dict = Depends(get_current_user)):
    if user["role"] != "patient":
        raise HTTPException(status_code=403, detail="Patient access only")
    
    # Get claims
    claims = await db.claims.find({"patient_id": user["user_id"]}, {"_id": 0}).to_list(100)
    
    # Calculate totals
    total_billed = sum(c.get("billed_amount", 0) for c in claims)
    total_paid = sum(c.get("paid_amount", 0) for c in claims)
    total_owed = sum(c.get("patient_owed", 0) for c in claims)
    
    # Calculate deductible progress (simplified)
    annual_deductible = 2000.0  # Would be from insurance plan
    deductible_met = min(total_paid, annual_deductible)
    
    # Get notifications
    notifications = await db.notifications.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).limit(10).to_list(10)
    
    return {
        "total_out_of_pocket": total_owed,
        "total_billed": total_billed,
        "total_paid_by_insurance": total_paid,
        "deductible_progress": {
            "annual_deductible": annual_deductible,
            "met": deductible_met,
            "remaining": max(0, annual_deductible - deductible_met),
            "percentage": (deductible_met / annual_deductible) * 100
        },
        "recent_claims": claims[:5],
        "notifications": notifications
    }

# Provider Dashboard
@api_router.get("/provider/dashboard")
async def provider_dashboard(user: Dict = Depends(get_current_user)):
    if user["role"] != "provider":
        raise HTTPException(status_code=403, detail="Provider access only")
    
    claims = await db.claims.find({"provider_id": user["user_id"]}, {"_id": 0}).to_list(1000)
    
    outstanding_balance = sum(c.get("patient_owed", 0) for c in claims if c.get("status") != "paid")
    denied_claims = [c for c in claims if c.get("status") == "denied"]
    pending_claims = [c for c in claims if c.get("status") in ["submitted", "in_review"]]
    
    return {
        "outstanding_balance": outstanding_balance,
        "total_claims": len(claims),
        "denied_claims_count": len(denied_claims),
        "pending_claims_count": len(pending_claims),
        "denied_claims": denied_claims[:10],
        "pending_claims": pending_claims[:10]
    }

# Payer Dashboard
@api_router.get("/payer/dashboard")
async def payer_dashboard(user: Dict = Depends(get_current_user)):
    if user["role"] != "payer":
        raise HTTPException(status_code=403, detail="Payer access only")
    
    claims = await db.claims.find({"payer_id": user["user_id"]}, {"_id": 0}).to_list(1000)
    
    total_paid = sum(c.get("paid_amount", 0) for c in claims)
    total_billed = sum(c.get("billed_amount", 0) for c in claims)
    denied_count = len([c for c in claims if c.get("status") == "denied"])
    
    return {
        "total_claims_processed": len(claims),
        "total_amount_paid": total_paid,
        "total_amount_billed": total_billed,
        "denial_rate": (denied_count / len(claims) * 100) if claims else 0,
        "recent_claims": claims[:20]
    }

# Notifications
@api_router.get("/notifications")
async def get_notifications(user: Dict = Depends(get_current_user)):
    try:
        notifications = await db.notifications.find(
            {"user_id": user["user_id"]}, 
            {"_id": 0}
        ).sort("created_at", -1).limit(50).to_list(50)
        
        # Ensure datetime objects are strings
        for notif in notifications:
            if isinstance(notif.get("created_at"), datetime):
                notif["created_at"] = notif["created_at"].isoformat()
        
        return notifications
    except Exception as e:
        logging.error(f"Get notifications error: {e}")
        return []

@api_router.put("/notifications/{notif_id}/read")
async def mark_notification_read(notif_id: str, user: Dict = Depends(get_current_user)):
    await db.notifications.update_one(
        {"notif_id": notif_id, "user_id": user["user_id"]},
        {"$set": {"read": True}}
    )
    return {"status": "marked_read"}

# Document Actions
@api_router.delete("/documents/{doc_id}")
async def delete_document(doc_id: str, user: Dict = Depends(get_current_user)):
    """Delete a document"""
    result = await db.documents.delete_one({"doc_id": doc_id, "user_id": user["user_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"message": "Document deleted"}

@api_router.put("/documents/{doc_id}")
async def update_document(doc_id: str, data: Dict, user: Dict = Depends(get_current_user)):
    """Update document status/data"""
    doc = await db.documents.find_one({"doc_id": doc_id, "user_id": user["user_id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    update_fields = {}
    if "ocr_status" in data:
        update_fields["ocr_status"] = data["ocr_status"]
    if "status" in data:
        update_fields["status"] = data["status"]
    if update_fields:
        await db.documents.update_one(
            {"doc_id": doc_id, "user_id": user["user_id"]},
            {"$set": update_fields}
        )
    return {"message": "Document updated"}

@api_router.put("/documents/{doc_id}/manual-data")
async def update_manual_data(doc_id: str, data: Dict, user: Dict = Depends(get_current_user)):
    """Update document with manual data entry"""
    await db.documents.update_one(
        {"doc_id": doc_id, "user_id": user["user_id"]},
        {"$set": {
            "ocr_status": "completed",
            "ocr_data": {
                "billed_amount": data.get("billed_amount"),
                "allowed_amount": data.get("allowed_amount"),
                "paid_amount": data.get("paid_amount"),
                "manually_entered": True
            }
        }}
    )
    return {"message": "Manual data saved"}

@api_router.post("/documents/{doc_id}/retry-ocr")
async def retry_ocr(doc_id: str, user: Dict = Depends(get_current_user)):
    """Retry OCR processing on a document"""
    doc = await db.documents.find_one({"doc_id": doc_id, "user_id": user["user_id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    await db.documents.update_one(
        {"doc_id": doc_id},
        {"$set": {"ocr_status": "processing"}}
    )
    # Re-run OCR if file data exists
    if doc.get("file_data"):
        try:
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"ocr_retry_{doc_id}",
                system_message="You are an expert at extracting healthcare billing information from EOBs, medical bills, and remittance advice documents."
            ).with_model("gemini", "gemini-2.5-flash")
            image_content = ImageContent(image_base64=doc["file_data"])
            prompt = """Extract all key healthcare billing information from this document. Return as JSON with these fields: patient_name, patient_id, provider_name, provider_npi, payer_name, service_date, claim_number, cpt_codes, icd_codes, billed_amount, allowed_amount, paid_by_insurance, patient_responsibility, deductible, copay, coinsurance. Use null for missing fields."""
            user_message = UserMessage(text=prompt, file_contents=[image_content])
            ocr_result = await chat.send_message(user_message)
            extraction = {
                "extraction_id": f"ext_{uuid.uuid4().hex[:12]}",
                "doc_id": doc_id,
                "raw_text": ocr_result,
                "extracted_at": datetime.now(timezone.utc).isoformat()
            }
            await db.ocr_extractions.insert_one(extraction)
            extraction.pop("_id", None)
            await db.documents.update_one(
                {"doc_id": doc_id},
                {"$set": {"ocr_status": "completed", "ocr_data": extraction}}
            )
            return {"message": "OCR re-processed successfully", "status": "completed"}
        except Exception as e:
            await db.documents.update_one(
                {"doc_id": doc_id},
                {"$set": {"ocr_status": "failed"}}
            )
            return {"message": f"OCR retry failed: {str(e)}", "status": "failed"}
    else:
        await db.documents.update_one(
            {"doc_id": doc_id},
            {"$set": {"ocr_status": "failed"}}
        )
        return {"message": "No file data available for OCR retry", "status": "failed"}

@api_router.post("/documents/{doc_id}/generate-dispute")
async def generate_dispute_letter(doc_id: str, user: Dict = Depends(get_current_user)):
    """Generate dispute letter using LLM"""
    doc = await db.documents.find_one({"doc_id": doc_id, "user_id": user["user_id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"dispute_{doc_id}",
        system_message="You are a professional medical billing advocate who writes clear, professional dispute letters."
    ).with_model("openai", "gpt-4o")
    
    ocr_data = doc.get('ocr_data', {}) or {}
    prompt = f"""Generate a professional dispute letter for this medical billing discrepancy:
    
    Document: {doc.get('filename')}
    Document Type: {doc.get('doc_type', 'medical document')}
    Billed Amount: ${ocr_data.get('billed_amount', 'Unknown')}
    Allowed Amount: ${ocr_data.get('allowed_amount', 'Unknown')}
    Paid Amount: ${ocr_data.get('paid_amount', 'Unknown')}
    
    Include:
    1. Professional greeting
    2. Clear statement of the billing discrepancy
    3. Reference to specific amounts and dates
    4. Request for itemized review and correction
    5. Professional closing with contact information placeholder
    
    Keep it concise, professional, and ready to send."""
    
    user_message = UserMessage(text=prompt)
    dispute_letter = await chat.send_message(user_message)
    
    return {"dispute_letter": dispute_letter}

@api_router.post("/documents/{doc_id}/escalate")
async def escalate_document(doc_id: str, data: Dict, user: Dict = Depends(get_current_user)):
    """Escalate document issue to provider"""
    doc = await db.documents.find_one({"doc_id": doc_id, "user_id": user["user_id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Update document status
    await db.documents.update_one(
        {"doc_id": doc_id},
        {"$set": {"status": "escalated"}}
    )
    
    notif = {
        "notif_id": f"notif_{uuid.uuid4().hex[:8]}",
        "user_id": user["user_id"],
        "type": "Escalation Created",
        "message": f"Escalation created for {doc['filename']}. Provider will be notified to review the discrepancy.",
        "read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notif)
    
    return {"message": "Escalation created", "notification_id": notif["notif_id"]}

# Reconciliation Engine
@api_router.post("/reconciliation/run")
async def run_reconciliation(user: Dict = Depends(get_current_user)):
    """AI-powered reconciliation engine - matches EOBs to bills and flags discrepancies"""
    try:
        documents = await db.documents.find({"user_id": user["user_id"], "ocr_status": "completed"}, {"_id": 0, "file_data": 0}).to_list(100)
        
        # Get claims based on role
        if user["role"] == "patient":
            claims = await db.claims.find({"patient_id": user["user_id"]}, {"_id": 0}).to_list(100)
        elif user["role"] == "provider":
            claims = await db.claims.find({"provider_id": user["user_id"]}, {"_id": 0}).to_list(100)
        else:
            claims = await db.claims.find({"payer_id": user["user_id"]}, {"_id": 0}).to_list(100)
        
        if not documents and not claims:
            return {"total_documents": 0, "total_claims": 0, "reconciled": 0, "needs_review": 0, "results": []}
        
        # Prepare data summary for AI
        docs_summary = []
        for d in documents:
            ocr = d.get("ocr_data") or {}
            docs_summary.append({
                "doc_id": d["doc_id"],
                "filename": d["filename"],
                "doc_type": d.get("doc_type", "unknown"),
                "billed": ocr.get("billed_amount"),
                "allowed": ocr.get("allowed_amount"),
                "paid": ocr.get("paid_amount"),
                "patient_name": ocr.get("patient_name"),
                "provider_name": ocr.get("provider_name"),
                "service_date": ocr.get("service_date"),
            })
        
        claims_summary = []
        for c in claims:
            claims_summary.append({
                "claim_id": c["claim_id"],
                "claim_number": c.get("claim_number"),
                "service_date": c.get("service_date"),
                "status": c.get("status"),
                "billed_amount": c.get("billed_amount"),
                "allowed_amount": c.get("allowed_amount"),
                "paid_amount": c.get("paid_amount"),
                "patient_owed": c.get("patient_owed"),
            })
        
        import json
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"recon_{user['user_id']}_{uuid.uuid4().hex[:6]}",
            system_message="You are a healthcare billing reconciliation expert. Analyze documents and claims to find matches and discrepancies. Return ONLY valid JSON."
        ).with_model("openai", "gpt-4o")
        
        prompt = f"""Analyze these healthcare documents and claims. Match documents to claims and find discrepancies.

DOCUMENTS:
{json.dumps(docs_summary, default=str)}

CLAIMS:
{json.dumps(claims_summary, default=str)}

For each match or issue found, return a JSON array of objects with:
- "claim_id": matched claim ID (or null)
- "doc_id": matched document ID (or null)  
- "match_confidence": 0-100
- "discrepancies": array of {{"type": string, "description": string, "severity": "low"|"medium"|"high", "amount_difference": number or null}}
- "recommendation": brief action item

Types of discrepancies to check:
1. Overbilling (billed > allowed by >20%)
2. Underpayment (paid < allowed - expected copay)
3. Duplicate charges
4. Coding errors (mismatched service dates)
5. Balance billing violations
6. Missing documentation

Return ONLY a JSON array, no markdown or explanation."""

        user_message = UserMessage(text=prompt)
        ai_result = await chat.send_message(user_message)
        
        # Parse AI response
        try:
            clean = ai_result.strip()
            if clean.startswith("```"):
                clean = clean.split("\n", 1)[1].rsplit("```", 1)[0]
            ai_matches = json.loads(clean)
        except (json.JSONDecodeError, IndexError):
            ai_matches = []
        
        # Process results
        reconciliation_results = []
        for match in ai_matches:
            if not isinstance(match, dict):
                continue
            result = {
                "result_id": f"recon_{uuid.uuid4().hex[:8]}",
                "claim_id": match.get("claim_id"),
                "doc_id": match.get("doc_id"),
                "match_confidence": match.get("match_confidence", 0),
                "discrepancies": match.get("discrepancies", []),
                "recommendation": match.get("recommendation", ""),
                "status": "needs_review" if match.get("discrepancies") else "matched",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            reconciliation_results.append(result)
            
            # Update claim with discrepancies
            if result["claim_id"] and result["discrepancies"]:
                await db.claims.update_one(
                    {"claim_id": result["claim_id"]},
                    {"$set": {"discrepancies": result["discrepancies"], "reconciled_at": datetime.now(timezone.utc).isoformat()}}
                )
        
        # Store reconciliation run
        recon_run = {
            "run_id": f"run_{uuid.uuid4().hex[:8]}",
            "user_id": user["user_id"],
            "total_documents": len(documents),
            "total_claims": len(claims),
            "results": reconciliation_results,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.reconciliation_runs.insert_one(recon_run)
        
        needs_review = len([r for r in reconciliation_results if r["status"] == "needs_review"])
        
        return {
            "run_id": recon_run["run_id"],
            "total_documents": len(documents),
            "total_claims": len(claims),
            "reconciled": len(reconciliation_results),
            "needs_review": needs_review,
            "results": reconciliation_results
        }
    except Exception as e:
        logging.error(f"Reconciliation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/reconciliation/history")
async def get_reconciliation_history(user: Dict = Depends(get_current_user)):
    """Get past reconciliation runs"""
    runs = await db.reconciliation_runs.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(20)
    return runs

# Denial Prediction
@api_router.post("/claims/{claim_id}/predict-denial")
async def predict_denial(claim_id: str, user: Dict = Depends(get_current_user)):
    """Predict likelihood of claim denial using rule-based heuristics"""
    claim = await db.claims.find_one({"claim_id": claim_id}, {"_id": 0})
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    
    # Simple rule-based denial prediction
    risk_score = 0
    risk_factors = []
    
    # Check if billed amount is much higher than typical
    if claim.get("billed_amount", 0) > 5000:
        risk_score += 30
        risk_factors.append("High billed amount (>$5000) often requires additional review")
    
    # Check if service is recent (less likely to have all documentation)
    from datetime import datetime
    try:
        service_date = datetime.fromisoformat(claim.get("service_date", ""))
        days_since_service = (datetime.now(timezone.utc) - service_date.replace(tzinfo=timezone.utc)).days
        if days_since_service < 7:
            risk_score += 20
            risk_factors.append("Recent service - documentation may be incomplete")
    except (ValueError, TypeError):
        pass
    
    # Check if patient responsibility is very high
    if claim.get("patient_owed", 0) > claim.get("billed_amount", 0) * 0.4:
        risk_score += 25
        risk_factors.append("High patient responsibility suggests potential coverage issues")
    
    # Check existing discrepancies
    if claim.get("discrepancies"):
        risk_score += 25
        risk_factors.append(f"{len(claim['discrepancies'])} existing discrepancies found")
    
    risk_level = "low" if risk_score < 30 else "medium" if risk_score < 60 else "high"
    
    # Generate proactive recommendations
    recommendations = []
    if risk_score >= 20:
        recommendations.append("Verify all required documentation is attached")
    if risk_score >= 40:
        recommendations.append("Contact provider to confirm prior authorization")
    if risk_score >= 60:
        recommendations.append("Consider appealing proactively with additional documentation")
    
    # Send predictive alert if high risk
    if risk_score >= 60 and user["role"] == "patient":
        notif = {
            "notif_id": f"notif_{uuid.uuid4().hex[:8]}",
            "user_id": user["user_id"],
            "type": "Denial Risk Alert",
            "message": f"Claim {claim['claim_number']} has {risk_level} denial risk ({risk_score}%). Take action now to prevent denial.",
            "read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notif)
    
    return {
        "claim_id": claim_id,
        "claim_number": claim["claim_number"],
        "risk_score": risk_score,
        "risk_level": risk_level,
        "risk_factors": risk_factors,
        "recommendations": recommendations,
        "alert_sent": risk_score >= 60
    }

# Claim Timeline
@api_router.get("/claims/{claim_id}/timeline")
async def get_claim_timeline(claim_id: str, user: Dict = Depends(get_current_user)):
    """Get claim journey timeline with status updates"""
    claim = await db.claims.find_one({"claim_id": claim_id}, {"_id": 0})
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    
    # Build timeline based on claim status
    timeline = []
    
    # Submission
    timeline.append({
        "stage": "submitted",
        "date": claim.get("created_at"),
        "title": "Claim Submitted",
        "description": f"Claim {claim['claim_number']} submitted to insurance",
        "status": "completed",
        "icon": "check"
    })
    
    # Review
    if claim["status"] in ["in_review", "paid", "denied", "appealed"]:
        timeline.append({
            "stage": "in_review",
            "date": claim.get("created_at"),  # Would be separate timestamp
            "title": "Under Review",
            "description": "Insurance is reviewing your claim",
            "status": "completed" if claim["status"] != "in_review" else "current",
            "icon": "clock"
        })
    
    # Payment/Denial
    if claim["status"] == "paid":
        timeline.append({
            "stage": "paid",
            "date": claim.get("updated_at"),
            "title": "Claim Paid",
            "description": f"Insurance paid ${claim['paid_amount']}. You owe ${claim['patient_owed']}",
            "status": "completed",
            "icon": "check"
        })
        # Estimated payment due
        timeline.append({
            "stage": "payment_due",
            "date": (datetime.fromisoformat(claim.get("updated_at")) + timedelta(days=30)).isoformat(),
            "title": "Payment Due",
            "description": f"Pay your balance of ${claim['patient_owed']}",
            "status": "pending",
            "icon": "dollar"
        })
    elif claim["status"] == "denied":
        timeline.append({
            "stage": "denied",
            "date": claim.get("updated_at"),
            "title": "Claim Denied",
            "description": "Your claim was denied. You can appeal this decision.",
            "status": "current",
            "icon": "alert"
        })
        timeline.append({
            "stage": "appeal",
            "date": None,
            "title": "Appeal Deadline",
            "description": "You have 180 days to appeal this denial",
            "status": "pending",
            "icon": "flag"
        })
    elif claim["status"] == "in_review":
        # Estimated completion
        estimated_completion = (datetime.now(timezone.utc) + timedelta(days=14)).isoformat()
        timeline.append({
            "stage": "decision",
            "date": estimated_completion,
            "title": "Decision Expected",
            "description": "Estimated processing time: 10-14 days",
            "status": "pending",
            "icon": "calendar"
        })
    
    return {
        "claim_id": claim_id,
        "claim_number": claim["claim_number"],
        "current_status": claim["status"],
        "timeline": timeline
    }

# Connections & Integrations
AVAILABLE_CONNECTIONS = {
    "insurance": [
        {"id": "bluecross", "name": "BlueCross BlueShield", "type": "Insurance", "description": "Auto-fetch EOBs and eligibility"},
        {"id": "aetna", "name": "Aetna", "type": "Insurance", "description": "Auto-fetch EOBs and claims"},
        {"id": "cigna", "name": "Cigna", "type": "Insurance", "description": "Auto-fetch EOBs and benefits"},
        {"id": "united", "name": "UnitedHealthcare", "type": "Insurance", "description": "Auto-fetch EOBs and eligibility"},
        {"id": "humana", "name": "Humana", "type": "Insurance", "description": "Auto-fetch EOBs and claims"},
        {"id": "kaiser", "name": "Kaiser Permanente", "type": "Insurance", "description": "Auto-fetch EOBs and benefits"},
    ],
    "providers": [
        {"id": "mychart", "name": "MyChart (Epic)", "type": "Provider Portal", "description": "Access medical records and bills"},
        {"id": "followmyhealth", "name": "FollowMyHealth", "type": "Provider Portal", "description": "View bills and statements"},
        {"id": "patient_fusion", "name": "Patient Fusion", "type": "Provider Portal", "description": "Access billing information"},
        {"id": "cerner", "name": "Cerner Health", "type": "Provider Portal", "description": "View medical records and bills"},
        {"id": "athena", "name": "athenahealth", "type": "Provider Portal", "description": "Access patient portal"},
    ]
}

@api_router.get("/connections")
async def get_connections(user: Dict = Depends(get_current_user)):
    """Get user's connections and available integrations"""
    user_connections = await db.connections.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).to_list(100)
    connected_ids = {c["connection_id"] for c in user_connections}
    
    insurance = []
    for conn in AVAILABLE_CONNECTIONS["insurance"]:
        insurance.append({
            **conn,
            "connected": conn["id"] in connected_ids,
            "connected_at": next((c.get("connected_at") for c in user_connections if c["connection_id"] == conn["id"]), None),
            "auto_sync": next((c.get("auto_sync", False) for c in user_connections if c["connection_id"] == conn["id"]), False),
        })
    
    providers = []
    for conn in AVAILABLE_CONNECTIONS["providers"]:
        providers.append({
            **conn,
            "connected": conn["id"] in connected_ids,
            "connected_at": next((c.get("connected_at") for c in user_connections if c["connection_id"] == conn["id"]), None),
            "auto_sync": next((c.get("auto_sync", False) for c in user_connections if c["connection_id"] == conn["id"]), False),
        })
    
    # Get sync settings
    sync_settings = await db.sync_settings.find_one(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ) or {"auto_eob_fetch": False, "auto_bill_fetch": False, "auto_reconciliation": False}
    
    return {
        "insurance": insurance,
        "providers": providers,
        "sync_settings": sync_settings,
        "total_connected": len(connected_ids)
    }

@api_router.post("/connections/{connection_id}/connect")
async def connect_integration(connection_id: str, user: Dict = Depends(get_current_user)):
    """Connect to an insurance payer or provider portal"""
    if user.get("tier") not in ["pro", "enterprise"]:
        raise HTTPException(status_code=403, detail="Pro plan required for connections")
    
    # Verify connection_id is valid
    all_connections = AVAILABLE_CONNECTIONS["insurance"] + AVAILABLE_CONNECTIONS["providers"]
    valid_conn = next((c for c in all_connections if c["id"] == connection_id), None)
    if not valid_conn:
        raise HTTPException(status_code=404, detail="Connection not found")
    
    # Check if already connected
    existing = await db.connections.find_one({
        "user_id": user["user_id"],
        "connection_id": connection_id
    })
    if existing:
        raise HTTPException(status_code=400, detail="Already connected")
    
    conn_doc = {
        "user_id": user["user_id"],
        "connection_id": connection_id,
        "connection_name": valid_conn["name"],
        "connection_type": valid_conn["type"],
        "status": "active",
        "auto_sync": True,
        "connected_at": datetime.now(timezone.utc).isoformat(),
        "last_sync": None
    }
    await db.connections.insert_one(conn_doc)
    
    # Create notification
    notif = {
        "notif_id": f"notif_{uuid.uuid4().hex[:8]}",
        "user_id": user["user_id"],
        "type": "Connection Established",
        "message": f"Successfully connected to {valid_conn['name']}. Auto-sync is enabled.",
        "read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notif)
    
    return {"message": f"Connected to {valid_conn['name']}", "connection_id": connection_id}

@api_router.delete("/connections/{connection_id}")
async def disconnect_integration(connection_id: str, user: Dict = Depends(get_current_user)):
    """Disconnect from an integration"""
    result = await db.connections.delete_one({
        "user_id": user["user_id"],
        "connection_id": connection_id
    })
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Connection not found")
    
    return {"message": "Disconnected successfully"}

@api_router.post("/connections/{connection_id}/sync")
async def sync_connection(connection_id: str, user: Dict = Depends(get_current_user)):
    """Manually trigger a sync for a connection"""
    conn = await db.connections.find_one({
        "user_id": user["user_id"],
        "connection_id": connection_id
    }, {"_id": 0})
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found")
    
    # Simulate sync - in production this would call the actual API
    await db.connections.update_one(
        {"user_id": user["user_id"], "connection_id": connection_id},
        {"$set": {"last_sync": datetime.now(timezone.utc).isoformat()}}
    )
    
    notif = {
        "notif_id": f"notif_{uuid.uuid4().hex[:8]}",
        "user_id": user["user_id"],
        "type": "Sync Complete",
        "message": f"Sync completed for {conn['connection_name']}. No new documents found.",
        "read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notif)
    
    return {"message": f"Sync completed for {conn['connection_name']}", "last_sync": datetime.now(timezone.utc).isoformat()}

@api_router.put("/connections/sync-settings")
async def update_sync_settings(data: Dict, user: Dict = Depends(get_current_user)):
    """Update auto-sync settings"""
    if user.get("tier") not in ["pro", "enterprise"]:
        raise HTTPException(status_code=403, detail="Pro plan required")
    
    settings = {
        "user_id": user["user_id"],
        "auto_eob_fetch": data.get("auto_eob_fetch", False),
        "auto_bill_fetch": data.get("auto_bill_fetch", False),
        "auto_reconciliation": data.get("auto_reconciliation", False),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    await db.sync_settings.update_one(
        {"user_id": user["user_id"]},
        {"$set": settings},
        upsert=True
    )
    return {"message": "Sync settings updated"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()