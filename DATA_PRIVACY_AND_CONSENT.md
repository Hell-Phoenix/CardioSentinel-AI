# CardioSentinel AI — Data Privacy, User Isolation & Explicit Consent Governance

> **Scope:** Cross-portal privacy model, tenant/user isolation boundaries, revocable clinician sharing rules, and clinical safety disclosures  
> **Stage 2 Implementation:** Local browser isolation (`usePersonalHealthStore` vs `useClinicalCohortStore`), `ROLE_PERMISSION_MATRIX.*.autoAccessUnsharedPersonalRecords = false`, and `PersonalDoctorConnectPage.tsx` -> `PatientsPage.tsx` active-share bridge.

---

## 1. Foundational Privacy Principles

1. **Zero Automatic Cross-Portal Exposure:** Clinicians, researchers, and administrators **never** automatically gain read access to an individual's personal health measurements, sleep logs, ECG recordings, or *My Heart* reflections.
2. **Consent-Defaulted Privacy (`OFF` by Default):** During personal onboarding (`PersonalOnboardingPage.tsx`, Step 5), users explicitly confirm *"Keep Doctor Connect sharing OFF until I manually create a share"*.
3. **Granular Scope Selection:** Sharing never exposes an "all-or-nothing" dump. Every permission grant enumerates explicit scopes (`risk_summary`, `bp_hr_trends`, `ecg_checks`, `lifestyle_sleep`, `health_history`).
4. **Time-Limited & Instantly Revocable:** Every grant uses an explicit horizon (`7_days`, `30_days`, or `ongoing`) and supports single-click revocation (`revokeDoctorShare()`), which immediately terminates clinician visibility and writes an immutable entry to `shareAudit`.

---

## 2. Stage 2 Client Storage Isolation vs. Stage 3 Persistence Isolation

| Domain | Stage 2 Local Persistence Key | Intended Owner | Future Stage 3 PostgreSQL / S3 Boundary |
| :--- | :--- | :--- | :--- |
| **Individual Sanctuary Data** | `cardiosentinel-personal-v1` (`usePersonalHealthStore`) | `individual` account only | `personal_profiles`, `personal_measurements`, `personal_ecg_recordings`, `personal_risk_checks` with RLS `owner_user_id = current_user_id` |
| **Doctor Connect Consent Grants** | `doctorShares` + `shareAudit` inside `cardiosentinel-personal-v1` | Granted by `individual`; readable by named grantee only while `status === 'active'` | `doctor_connect_consents` + append-only `consent_audit_events` |
| **Synthetic Clinical Research Cohorts** | `cardiosentinel-cohort-v1` (`useClinicalCohortStore`) | Authorized `clinician` & `researcher` roles | De-identified `patients` (`CS-PT-*` `subject_code`), `clinical_assessments`, `risk_predictions`, `ecg_recordings` (no consumer PII) |
| **Session Preferences & Role Simulation** | `cardiosentinel-settings` (`useAppStore`) | UI client preferences | Encrypted stateless JWT + server session audit |

---

## 3. Explicit Revocable Consent Lifecycle (*Doctor Connect*)

```mermaid
stateDiagram-v2
    [*] --> PrivateDefault : Personal record saved locally
    PrivateDefault --> ActiveGrant : User creates share in /personal/connect\n(chooses clinician + scopes + expiry)
    ActiveGrant --> ClinicianReadable : Clinician role views ONLY\nincludedScopes via consented bridge
    ActiveGrant --> Revoked : User clicks "Revoke Access"
    ActiveGrant --> Expired : Current time > expires_at_iso
    Revoked --> [*] : Immediate access termination + Audit event recorded
    Expired --> [*] : Automatic access expiration
```

### Observed Behavior in Code
- **`PersonalDoctorConnectPage.tsx`:** Builds structured summary previews dynamically excluding unselected scopes (`'Not Shared'`), creates unique simulated pass codes (`CS-XXXX-XX`), displays active permissions cleanly, and moves revoked permissions to a closed list while appending to `shareAudit` and `My Health Journey`.
- **`PatientsPage.tsx` (Clinical Portal):** Queries `doctorShares.filter((g) => g.status === 'active')` in the dedicated **"Individual Health Records Shared With Explicit Consent"** section—proving visually that unshared private personal tracker notes never leak into clinical views, and revoked grants disappear instantaneously.

---

## 4. Medical Data Hygiene & Non-Diagnostic Safeguards

- **Non-Inference in Tracker Logs:** The Health Tracker (`PersonalTrackerPage.tsx`) records blood pressure, pulse, weight, glucose, sleep duration, and physical activity timestamps neutrally without labeling single arbitrary readings as clinical disease.
- **Withholding Unsupported / Incomplete Risk Scores:** In *My Heart* (`PersonalMyHeartPage.tsx`), choosing an unsupported modality or clearing required lab markers suppresses score generation (*"Numerical Score Intentionally Withheld"*) rather than emitting synthetic guesswork.
- **Urgent Symptom Notice:** Clear guidance reminds users that software telemetry never replaces emergency evaluation for chest pressure/pain, radiating arm/jaw discomfort, dyspnea, dizziness, or syncope.
