# HealthFinance AI - Product Requirements Document

## Original Problem Statement
Build an AI-powered, multi-tenant healthcare finance platform for the USA serving three roles: patients/families, healthcare providers, and insurance payers.

## Core Architecture
- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **AI/OCR**: Google Gemini Vision (via Emergent LLM Key)
- **LLM**: OpenAI GPT-4o (via Emergent LLM Key) for reconciliation, denial prediction, explanations, dispute letters
- **Auth**: JWT session-based + Emergent Google OAuth

## Test Accounts (password: DemoPass123)
| Email | Role | Tier |
|-------|------|------|
| pro.patient@example.com | Patient | Pro |
| free.patient@example.com | Patient | Basic |
| pro.provider@example.com | Provider | Pro |
| pro.payer@example.com | Payer | Pro |

## Implemented Features

### Phase 1 - Core Intelligence (COMPLETE)
- [x] **AI Reconciliation Engine** - GPT-4o matches EOBs to bills, detects overbilling, underpayment, duplicate charges, coding errors, balance billing
- [x] **AI Denial Prediction** - Risk scoring (0-100) with factors, recommendations, appeal success probability
- [x] **AR Aging Dashboard** - Provider view of outstanding receivables by age buckets (0-30, 31-60, 61-90, 90+ days)
- [x] **Predictive Alerts** - Patient alerts for appeal deadlines, payment due, savings opportunities, denial risks

### Phase 2 - Workflows & Collaboration (COMPLETE)
- [x] **Dispute Resolution** - Create, message, resolve/reject disputes between patients/providers/payers
- [x] **Claim Journey Timeline** - Visual timeline showing claim lifecycle stages
- [x] **Payment Processing** - Patient can pay claims via Card/HSA/FSA (simulated)

### Phase 3 - Integrations & Compliance (COMPLETE)
- [x] **FHIR/HL7 Compliance** - R4 resources: Patient, Claim, ExplanationOfBenefit
- [x] **EHR Connections** - Epic MyChart, Cerner, athenahealth (stub connections)
- [x] **Connections & Integrations** - 6 insurance payers + 5 provider portals with connect/disconnect/sync

### Core Platform Features (COMPLETE)
- [x] Email/password + Google OAuth authentication
- [x] Role-based dashboards (Patient, Provider, Payer)
- [x] Document upload with OCR via Gemini Vision
- [x] AI Fix Assistant (Re-upload, Manual Entry, Dispute, Accept, Escalate)
- [x] Claims management with filters and status tracking
- [x] Notifications with mark-as-read
- [x] Auto-sync settings for Pro users

## API Endpoints
### Auth
- POST /api/auth/register, /api/auth/login, /api/auth/logout, /api/auth/session, GET /api/auth/me

### Documents
- GET/POST /api/documents, POST /api/documents/upload
- PUT/DELETE /api/documents/{id}, PUT /api/documents/{id}/manual-data
- POST /api/documents/{id}/retry-ocr, /api/documents/{id}/generate-dispute, /api/documents/{id}/escalate

### Claims & Reconciliation
- GET /api/claims, GET /api/claims/{id}, POST /api/claims/{id}/explain, POST /api/claims/{id}/predict-denial
- GET /api/claims/{id}/timeline
- POST /api/reconciliation/run, GET /api/reconciliation/history

### Disputes
- GET/POST /api/disputes, GET /api/disputes/{id}
- POST /api/disputes/{id}/message, PUT /api/disputes/{id}/resolve

### Dashboards
- GET /api/patient/dashboard, /api/patient/alerts
- GET /api/provider/dashboard, /api/provider/ar-aging, POST /api/provider/predict-denials
- GET /api/payer/dashboard

### Connections & Integrations
- GET /api/connections, POST /api/connections/{id}/connect, DELETE /api/connections/{id}
- POST /api/connections/{id}/sync, PUT /api/connections/sync-settings
- GET /api/ehr/available, POST /api/ehr/{id}/connect

### FHIR
- GET /api/fhir/patient/{id}, /api/fhir/claim/{id}, /api/fhir/eob/{id}

### Payments
- GET /api/payments/summary, POST /api/payments/make

## Simulated/Stub Features
- Payment processing (no real Stripe - simulated)
- EHR connections (stub - don't pull real data from Epic/Cerner)
- Connection sync (simulated data pull)
- FHIR endpoints (read-only, correct format)

## Potential Future Enhancements
- Real Stripe payment integration
- Live EHR data pull via FHIR APIs
- Batch document processing
- Multi-language support
- Mobile app
- SSO/SAML for enterprise
