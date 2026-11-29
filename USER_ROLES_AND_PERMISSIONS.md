# CardioSentinel AI — User Roles, Permissions & Experience Isolation Specification

> **Document Purpose:** Formalize Role-Based Access Control (RBAC), workspace boundaries, data isolation, and simulated frontend authentication across both user experiences.  
> **Stage 2 Scope:** Implemented locally via `frontend/src/types/roles.ts`, `RoleGuard.tsx`, `useAppStore.ts`, and `AccessPortalPage.tsx` (`/access`). Production JWT enforcement begins in Stage 3.

---

## 1. Anticipated Platform Roles

CardioSentinel AI models **four distinct operational roles**:

1. **`individual` (Individual User / Member):** Everyday person tracking their personal heart health metrics, learning from guided explanations, and controlling consent over which summaries healthcare professionals may view.
2. **`clinician` (Attending Clinician / Care Reviewer):** Healthcare professional inspecting registered clinical cohorts, logging structured clinical assessments, analyzing multi-lead ECG recordings in ECG Studio, and reviewing *only* individual records shared explicitly via active *Doctor Connect* consent.
3. **`researcher` (Biomedical AI Researcher / Data Scientist):** Technical evaluator authorized to inspect cohort distributions, calibrated risk engines, ECG Grad-CAM explainability, Model Intelligence benchmarks (ROC/PR/calibration/DCA), and public dataset split protocols (`strat_fold`, DS1/DS2).
4. **`administrator` (Platform & Governance Administrator):** Governance overseer verifying system health, dataset licensing guardrails, model lifecycle badges, audit readiness, and strict privacy compliance across roles.

---

## 2. Capability & Route Permission Matrix

| Capability / Surface | Individual (`individual`) | Clinician (`clinician`) | Researcher (`researcher`) | Administrator (`administrator`) |
| :--- | :---: | :---: | :---: | :---: |
| **Public Overview & Role Hub (`/`, `/access`)** | Allowed | Allowed | Allowed | Allowed |
| **Personal Health Sanctuary (`/personal/*`)** | **Full Ownership** | Blocked (`RoleGuard`) | Blocked (`RoleGuard`) | Blocked (`RoleGuard`) |
| **Clinical Overview Dashboard (`/overview`)** | Blocked (`RoleGuard`) | Allowed | Allowed | Allowed (Governance View) |
| **Patient Cohort Registry (`/patients`, `/patients/:id`)** | Blocked (`RoleGuard`) | Allowed (Full Edit) | Allowed (Read/Research) | Read-Only Audit Scope |
| **New Patient & Clinical Assessment (`/patients/new`, `/assessments/new`)** | Blocked | **Allowed** | Allowed (Sim Entry) | Blocked from Direct Intake |
| **AI Risk Analysis Workbench (`/risk-analysis`)** | Blocked (`My Heart` used instead) | **Allowed** | **Allowed** | Allowed |
| **12-Lead ECG Analysis Studio (`/ecg-studio`)** | Blocked (`Personal ECG` used instead) | **Allowed** | **Allowed** | Allowed |
| **AI Model Intelligence (`/ai-intelligence`)** | Blocked | Blocked (Restricted to Research/Admin) | **Full Evaluation Access** | **Registry Oversight** |
| **Dataset Explorer & Research Center (`/research`)** | Blocked | Blocked (Restricted to Research/Admin) | **Full Evaluation Access** | **Compliance & Licensing** |
| **Application Preferences (`/settings`)** | N/A (`Onboarding`/Prefs) | Allowed | Allowed | Allowed |
| **Unshared Individual Sanctuary Data** | Private Owner Only | **ZERO Automatic Access** | **ZERO Automatic Access** | **ZERO Automatic Access** |
| **Consented Doctor Connect Shares (`status === 'active'`)** | Revokes Anytime | **Readable Within Granted Scope** | Hidden unless Explicitly Clinician-Scoped | Metadata Audit Counts Only |

---

## 3. Experience Separation Rules

CardioSentinel AI never presents identical interfaces behind a role flag:

- **Dedicated Individual Portal (`/personal/*`):**
  - Rendered inside `PersonalShell.tsx` with warm Sanctuary visual accents (`--personal-rose`, `.personal-sanctuary-card`), plain-English educational copy, mobile-first bottom navigation dock, and simplified single-lead consumer ECG charts.
  - Excludes medical jargon (`Brier Score`, `Decision Curve Analysis`, `AAMI EC57`, `strat_fold`), multi-lead 12-lead STEMI calipers, and research ablation tables.
- **Dedicated Clinical & Research Portal (`/overview`..`/research`):**
  - Rendered inside `ClinicalShell.tsx` with dynamic role-filtered sidebar navigation (`visibleSections` excludes `AI Intelligence` & `Research Center` for clinicians and hides `New Assessment` / `Risk Analysis` for administrators), command palette (`Ctrl+K`), WebGL 12-lead ECG paper grid, TreeSHAP waterfall + counterfactual sliders, and calibrated validation metrics.
  - Enforces route authorization via `<RoleGuard>` across intake (`/patients/new`, `/assessments/new`, `/risk-analysis`) and research suites (`/ai-intelligence`, `/research`), and enforces consent isolation in `PatientsPage.tsx` (attending `clinician` sees active non-revoked shares; `researcher`/`administrator` see de-identified share counts only).

---

## 4. Stage 2 Simulated Auth Implementation vs. Stage 3 Production Security

### Stage 2 Client Simulation (`frontend/src/`)
- **Session Store (`useAppStore.ts`):** Persists `session: { role, displayName, email, isAuthenticated, lastSwitchedAtIso }` in `localStorage` under `cardiosentinel-settings`.
- **Interactive Role & Portal Switcher (`AccessPortalPage.tsx` at `/access` + Header Profile Switcher + Landing Two-Portal Entry Cards):** Explicitly labeled *"Demonstration Authentication Only — Not Production Security"*. Allows evaluators to switch cleanly across all 4 roles (`individual`, `clinician`, `researcher`, `administrator`), dynamically updating navigation, dashboard views (`OverviewPage` greeting & mode banner), cohort consent visibility (`PatientsPage`), and `RoleGuard` boundaries.
- **Zero Production Credentials:** No passwords, OAuth secrets, session cookies, or unencrypted PHI exist in Stage 2.

### Stage 3 Backend Target Architecture (Planned)
1. **OIDC / JWT Verification Middleware:** FastAPI validates short-lived signed JWT tokens carrying `sub` (UUID) and verified `role` claim issued by an external identity provider.
2. **PostgreSQL Row-Level Security (RLS):**
   - `personal_*` tables enforce `WHERE owner_user_id = current_user_id`.
   - `clinician/shared-records` queries join `doctor_connect_consents` enforcing `grantee_clinician_id = current_user_id AND status = 'active' AND (expires_at IS NULL OR expires_at > NOW())`.
3. **Audit Logging:** Every role switch, failed authorization check (`403 Forbidden`), consent grant, consent revocation, and clinician read of shared records appends an immutable `audit_logs` record.
