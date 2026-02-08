# HealthFinance AI - Product Requirements Document

## Original Problem Statement
Build an AI-powered, multi-tenant healthcare finance platform for the USA serving three roles: patients/families, healthcare providers, and insurance payers.

## Core Architecture
- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **AI/OCR**: Google Gemini Vision (via Emergent LLM Key)
- **LLM**: OpenAI GPT-4o (via Emergent LLM Key) for dispute letters & insurance explanations
- **Auth**: JWT session-based + Emergent Google OAuth

## Test Accounts (password: DemoPass123)
| Email | Role | Tier |
|-------|------|------|
| pro.patient@example.com | Patient | Pro |
| free.patient@example.com | Patient | Basic |
| pro.provider@example.com | Provider | Pro |
| pro.payer@example.com | Payer | Pro |

## Implemented Features (as of Feb 2025)

### Authentication
- [x] Email/password registration and login
- [x] JWT session-based auth with 7-day expiry
- [x] Google OAuth via Emergent Auth (button + callback flow)
- [x] Role-based access control (patient, provider, payer)
- [x] Session persistence across page navigation and reloads
- [x] Session persistence after document upload (P0 bug fixed)

### Patient Features
- [x] Dashboard with financial summary (You Owe, Insurance Paid, Total Billed, Documents count)
- [x] Deductible progress tracker
- [x] Recent Documents widget with status badges
- [x] Notifications widget
- [x] Recent Claims with status
- [x] My Documents page with Document Health Score, filters, search
- [x] AI Fix Assistant modal with 6 actions (Re-upload, Manual Entry, Skip, Generate Dispute Letter, Accept Adjustment, Escalate to Provider)
- [x] My Claims page with summary cards and status filter
- [x] Connections page - Connect/Disconnect/Sync with 6 insurance payers and 5 provider portals
- [x] Auto-sync settings (EOB fetch, bill fetch, auto-reconciliation) - Pro only
- [x] Notifications page with mark-as-read
- [x] Document upload with OCR processing via Gemini Vision
- [x] Free tier restrictions (connections disabled, Pro upgrade banner)

### Provider Features
- [x] Dashboard with Outstanding Balance, Total Claims, Denied Claims, Pending Claims
- [x] Work Queue view
- [x] Connections/Integrations page
- [x] Document upload

### Payer Features
- [x] Dashboard with Claims Processed, Total Paid, Total Billed, Denial Rate
- [x] Recent Claims table
- [x] Top Denial Reasons
- [x] Analytics view
- [x] Connections/Integrations page

### API Endpoints
- Auth: /api/auth/register, /api/auth/login, /api/auth/logout, /api/auth/session, /api/auth/me
- Documents: GET/POST /api/documents, POST /api/documents/upload, PUT/DELETE /api/documents/{id}
- Document Actions: PUT /api/documents/{id}/manual-data, POST /api/documents/{id}/retry-ocr, POST /api/documents/{id}/generate-dispute, POST /api/documents/{id}/escalate
- Claims: GET /api/claims, GET /api/claims/{id}, POST /api/claims/{id}/explain
- Connections: GET /api/connections, POST /api/connections/{id}/connect, DELETE /api/connections/{id}, POST /api/connections/{id}/sync, PUT /api/connections/sync-settings
- Dashboards: GET /api/patient/dashboard, GET /api/provider/dashboard, GET /api/payer/dashboard
- Notifications: GET /api/notifications, PUT /api/notifications/{id}/read

## P0/P1 Bugs Fixed
- [x] Session persistence after document upload (ObjectId serialization)
- [x] _id exclusion from all MongoDB responses
- [x] Google Auth endpoint properly excludes _id
- [x] Seed data cascade-delete issue fixed

## Upcoming Tasks (P1-P2)
- [ ] Real reconciliation engine (match EOBs to bills, flag discrepancies)
- [ ] Provider-payer dispute resolution workflow
- [ ] Denial prediction scoring for providers
- [ ] AR aging dashboard for providers
- [ ] Real eligibility verification
- [ ] Payment integration (Apple/Google Pay, HSA/FSA)

## Future/Backlog (P3+)
- [ ] Pre-built EHR integrations (Epic MyChart, Cerner, Athenahealth)
- [ ] FHIR/HL7 compliance
- [ ] Claim journey timeline visualization
- [ ] Predictive alerts for patients
- [ ] SSO for enterprise tier
- [ ] Custom API integrations for enterprise
