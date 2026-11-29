# CardioSentinel AI — API Design Specification (Dual-Experience Stage 3 FastAPI Contract)

> **Protocol:** RESTful HTTP+JSON over TLS (`/api/v1`) generated via FastAPI + Pydantic v2 OpenAPI 3.1  
> **Stage 2 Contract Alignment:** TypeScript interfaces in `frontend/src/types/clinical.ts`, `frontend/src/types/personal.ts`, and `frontend/src/types/roles.ts` mirror these planned DTOs 1:1.

---

## 1. Conventions, Authentication & Consent Errors

- **Base Prefix:** `/api/v1`
- **Role-Scoped Auth:** Short-lived JWT carrying `sub` and `role` (`individual | clinician | researcher | administrator`).
- **RFC 7807 `application/problem+json` Error Extensions:**
  - `422 Unprocessable Entity` (`physiological-range-violation`): e.g. `systolic_bp <= diastolic_bp`.
  - `403 Forbidden` (`role-isolation-violation`): Individual attempting `/api/v1/patients` or Clinician attempting `/api/v1/models/{id}/benchmarks`.
  - `403 Forbidden` (`consent-required-or-revoked`): Clinician requesting a Personal Sanctuary resource without an active non-expired, non-revoked consent grant covering that exact scope.

---

## 2. Shared Services & Role-Isolated Endpoint Catalog

### 2.1 Identity, Session & Health
| Method | Endpoint | Allowed Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public / All | Liveness, Postgres/Redis readiness, model artifact checksums |
| `GET` | `/api/v1/auth/session` | Authenticated | Active user role, display profile, UI capability permissions |

### 2.2 Experience 1 — Individual Personal Health Endpoints (`/api/v1/personal/*`)
| Method | Endpoint | Allowed Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` / `PUT` | `/api/v1/personal/profile` | `individual` (owner) | Onboarding profile, lifestyle habits, local privacy preferences |
| `GET` / `POST` | `/api/v1/personal/measurements` | `individual` (owner) | Query or add any of the 6 tracker metrics (`blood_pressure`, `heart_rate`, `weight`, `blood_glucose`, `sleep`, `activity`) |
| `PATCH` / `DELETE` | `/api/v1/personal/measurements/{id}` | `individual` (owner) | Edit timestamp/values or remove measurement |
| `POST` | `/api/v1/personal/assessments/evaluate` | `individual` (owner) | Run guided *My Heart* assessment; returns `estimated_pct = null` when endpoint unsupported or required lipids omitted |
| `GET` / `POST` | `/api/v1/personal/ecg` | `individual` (owner) | Upload personal CSV/wearable trace and view rhythm regularity + contact quality summary (MI diagnosis withheld) |
| `GET` | `/api/v1/personal/journey` | `individual` (owner) | Unified timeline aggregating measurements, ECGs, assessments, milestones & shares |
| `GET` | `/api/v1/personal/insights` | `individual` (owner) | Factual indicator shifts, completeness percentage & non-diagnostic educational guidance |

### 2.3 Shared Consent & Reporting Service (`/api/v1/consents/*`)
| Method | Endpoint | Allowed Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/consents/shares` | `individual` (owner) | Grant scoped permission (`7_days`, `30_days`, `ongoing`) with selected record sections & generate access code |
| `GET` | `/api/v1/consents/shares` | `individual` (owner) | List active & historical permission grants + audit trail |
| `POST` | `/api/v1/consents/shares/{grant_id}/revoke` | `individual` (owner) | Immediately revoke clinician access & append immutable audit log |
| `GET` | `/api/v1/consents/report-preview` | `individual` (owner) | Assemble downloadable JSON/PDF personal visit prep report |
| `GET` | `/api/v1/clinician/shared-records` | `clinician` | Retrieve **ONLY** active, non-revoked personal shares scoped explicitly to the authenticated clinician |

### 2.4 Experience 2 — Clinical Cohorts, Track A Risk & Track B ECG
| Method | Endpoint | Allowed Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` / `POST` | `/api/v1/patients` | `clinician`, `researcher` | Search cohorts / register de-identified clinical subject |
| `GET` | `/api/v1/patients/{patient_id}/timeline` | `clinician`, `researcher` | Longitudinal visits + ECG history |
| `POST` | `/api/v1/assessments` | `clinician`, `researcher` | Persist structured clinical intake (`ClinicalAssessmentCreate`) |
| `POST` | `/api/v1/risk/predict` | `clinician`, `researcher` | Track A calibrated ML prediction + Framingham/PREVENT baselines + TreeSHAP |
| `POST` | `/api/v1/risk/simulate-what-if` | `clinician`, `researcher` | Stateless counterfactual What-If re-scoring |
| `POST` | `/api/v1/ecg/recordings` | `clinician`, `researcher` | Upload multi-lead CSV, JSON, or WFDB (`.hea` + `.dat`) bundle |
| `POST` | `/api/v1/ecg/recordings/{id}/analyze` | `clinician`, `researcher` | Asynchronous DSP + `xresnet1d101` + 1D Grad-CAM inference job (`HTTP 202`) |
| `GET` | `/api/v1/ecg/recordings/{id}/signal` | `clinician`, `researcher` | Filtered/raw waveforms, R-peaks & fiducial intervals (`PR`, `QRS`, `QTc`) |
| `GET` | `/api/v1/ecg/recordings/{id}/saliency` | `clinician`, `researcher` | Fetch 1D Grad-CAM temporal attention tensor (`?target_class=MI`) |

### 2.5 AI Research & System Governance
| Method | Endpoint | Allowed Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/models` | `researcher`, `administrator` | Model registry lifecycle statuses (Demo / Planned / Trained) |
| `GET` | `/api/v1/models/{id}/metrics` | `researcher`, `administrator` | ROC, PR, Calibration (`Brier`, `ECE`), DCA Net Benefit & confusion matrices |
| `GET` | `/api/v1/meta/datasets` | `researcher`, `administrator` | Public cohort licenses, split protocols (`strat_fold`, DS1/DS2) & limitations |

---

## 3. Contract Example: Consented Clinician Share Fetch

`GET /api/v1/clinician/shared-records` (`200 OK`):
```json
{
  "active_shares": [
    {
      "grant_id": "shr-1",
      "access_code": "CS-7842-ML",
      "member_display_name": "Maya Lin",
      "visit_purpose": "Annual Preventive Wellness Checkup",
      "included_scopes": ["risk_summary", "bp_hr_trends", "lifestyle_sleep"],
      "expires_at": "2026-12-20T14:15:00Z",
      "shared_payload": {
        "risk_summary": { "horizon": "10-Year Outlook", "estimated_pct": 3.1, "completeness_pct": 100 },
        "bp_hr_trends": { "readings_count": 4, "avg_systolic_mmhg": 122, "avg_diastolic_mmhg": 79 },
        "ecg_checks": "NOT_CONSENTED",
        "lifestyle_sleep": { "weekly_exercise_mins": 145, "avg_sleep_hours": 7.4 }
      }
    }
  ]
}
```
Notice how unselected scopes explicitly resolve to `"NOT_CONSENTED"` at the serializer level—never accidentally serialized from backing storage.
