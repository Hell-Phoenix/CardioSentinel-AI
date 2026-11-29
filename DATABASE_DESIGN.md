# CardioSentinel AI — Database Design (Dual-Experience PostgreSQL 16+ Schema — Planned Stage 3+)

> **Target Engine:** PostgreSQL 16+ with Row-Level Security (RLS)  
> **Migration Tool:** Alembic + SQLAlchemy 2.0  
> **Architectural Rule:** Consumer Personal Sanctuary data and Clinical Research Cohort tables reside in **isolated table domains**. Clinicians never query `personal_*` tables directly unless joined through an active non-revoked `doctor_connect_consents` row. High-frequency waveform matrices reside in S3/MinIO referenced by `signal_uri` + `signal_sha256`.

---

## 1. Unified Entity-Relationship Diagram (Individual + Clinical + Consent)

```mermaid
erDiagram
    USERS ||--o| PERSONAL_PROFILES : "owns (individual role)"
    PERSONAL_PROFILES ||--o{ PERSONAL_MEASUREMENTS : "logs"
    PERSONAL_PROFILES ||--o{ PERSONAL_ECG_RECORDINGS : "uploads"
    PERSONAL_PROFILES ||--o{ PERSONAL_RISK_CHECKS : "completes"
    PERSONAL_PROFILES ||--o{ DOCTOR_CONNECT_CONSENTS : "grants"
    DOCTOR_CONNECT_CONSENTS ||--o{ CONSENT_AUDIT_EVENTS : "records"

    USERS ||--o{ CLINICAL_ASSESSMENTS : "authors (clinician/researcher)"
    USERS ||--o{ ECG_RECORDINGS : "analyzes"
    USERS ||--o{ AUDIT_LOGS : "triggers"

    PATIENTS ||--o{ CLINICAL_ASSESSMENTS : "undergoes"
    PATIENTS ||--o{ ECG_RECORDINGS : "has"
    MODEL_VERSIONS ||--o{ RISK_PREDICTIONS : "produces"
    MODEL_VERSIONS ||--o{ ECG_PREDICTIONS : "produces"
    CLINICAL_ASSESSMENTS ||--o{ RISK_PREDICTIONS : "evaluated_by"
    ECG_RECORDINGS ||--o{ ECG_PREDICTIONS : "analyzed_by"

    USERS {
        uuid id PK
        varchar email UK
        varchar full_name
        varchar role "individual | clinician | researcher | administrator"
        boolean is_active
        timestamptz created_at
    }

    PERSONAL_PROFILES {
        uuid id PK
        uuid user_id UK,FK
        varchar display_name
        smallint age_years
        varchar biological_sex
        numeric height_cm
        numeric weight_kg
        varchar goal_focus
        jsonb history_lifestyle_json
        jsonb consent_preferences_json
        boolean onboarding_completed
        timestamptz updated_at
    }

    PERSONAL_MEASUREMENTS {
        uuid id PK
        uuid profile_id FK
        varchar metric_type "blood_pressure | heart_rate | weight | blood_glucose | sleep | activity"
        timestamptz recorded_at
        jsonb payload_json
        text notes
        timestamptz created_at
    }

    PERSONAL_ECG_RECORDINGS {
        uuid id PK
        uuid profile_id FK
        varchar title
        varchar source_device_label
        smallint heart_rate_bpm
        varchar signal_quality
        varchar signal_uri
        varchar signal_sha256
        text educational_summary
        timestamptz recorded_at
    }

    PERSONAL_RISK_CHECKS {
        uuid id PK
        uuid profile_id FK
        varchar model_profile_id
        boolean supported_endpoint
        numeric estimated_pct "nullable when withheld"
        smallint completeness_pct
        jsonb factors_json
        timestamptz created_at
    }

    DOCTOR_CONNECT_CONSENTS {
        uuid id PK
        uuid profile_id FK
        uuid grantee_clinician_id FK "nullable until verified directory match"
        varchar clinician_name
        varchar visit_purpose
        jsonb included_scopes_json
        varchar duration_type "7_days | 30_days | ongoing"
        varchar status "active | revoked | expired"
        varchar access_code UK
        timestamptz created_at
        timestamptz expires_at
        timestamptz revoked_at
    }

    CONSENT_AUDIT_EVENTS {
        bigint id PK
        uuid consent_id FK
        uuid actor_user_id FK
        varchar action "granted | viewed | downloaded | revoked | expired"
        text detail
        timestamptz created_at
    }

    PATIENTS {
        uuid id PK
        varchar subject_code UK
        varchar source_cohort
        smallint birth_year
        varchar biological_sex
        jsonb metadata_json
        timestamptz created_at
        timestamptz deleted_at
    }

    CLINICAL_ASSESSMENTS {
        uuid id PK
        uuid patient_id FK
        uuid created_by FK
        timestamptz assessed_at
        smallint systolic_bp
        smallint diastolic_bp
        numeric total_chol_mg_dl
        numeric hdl_chol_mg_dl
        jsonb stress_test_extras
    }

    RISK_PREDICTIONS {
        uuid id PK
        uuid assessment_id FK
        uuid model_version_id FK
        varchar target_endpoint
        numeric calibrated_probability
        jsonb reference_scores_json
        jsonb shap_values_json
        timestamptz predicted_at
    }

    ECG_RECORDINGS {
        uuid id PK
        uuid patient_id FK
        uuid uploaded_by FK
        integer sampling_rate_hz
        numeric duration_sec
        varchar signal_uri
        varchar signal_sha256
        jsonb quality_flags_json
        varchar processing_status
    }

    ECG_PREDICTIONS {
        uuid id PK
        uuid recording_id FK
        uuid model_version_id FK
        jsonb superclass_probs_json
        jsonb aami_beat_counts_json
        jsonb fiducial_intervals_json
        varchar saliency_uri
    }

    MODEL_VERSIONS {
        uuid id PK
        varchar track
        varchar model_name
        varchar version_tag UK
        jsonb eval_metrics_json
        boolean is_active
    }

    AUDIT_LOGS {
        bigint id PK
        uuid actor_id FK
        varchar action
        varchar resource_type
        uuid resource_id
        timestamptz created_at
    }
```

---

## 2. Dual-Portal Isolation & Integrity Constraints

### 2.1 User Role & Schema Isolation Rules
- **`users.role` Enumerated Constraint:** `CHECK (role IN ('individual', 'clinician', 'researcher', 'administrator'))`.
- **PostgreSQL Row-Level Security (Personal Domain):**
  ```sql
  ALTER TABLE personal_measurements ENABLE ROW LEVEL SECURITY;
  CREATE POLICY personal_owner_only ON personal_measurements
    USING (profile_id IN (SELECT id FROM personal_profiles WHERE user_id = current_setting('app.current_user_id')::uuid));
  ```
- **Zero Direct Clinician Table Access:** Clinicians and Researchers hold **NO** SQL privilege on `personal_profiles`, `personal_measurements`, or `personal_ecg_recordings` directly. Clinician read views execute exclusively through a `SECURITY DEFINER` view/function that validates:
  ```sql
  status = 'active' AND (expires_at IS NULL OR expires_at > NOW()) AND requested_scope = ANY(included_scopes_json)
  ```

### 2.2 Physiological Hygiene & Consent Invariants
- **`clinical_assessments` Checks:** `systolic_bp BETWEEN 50 AND 300`, `diastolic_bp BETWEEN 30 AND 200`, `systolic_bp > diastolic_bp`, `age_years BETWEEN 18 AND 120`.
- **Immutability:** Clinical `risk_predictions`, personal `personal_risk_checks`, `consent_audit_events`, and `audit_logs` are append-only records—never mutated in place—to preserve verifiable audit trails.
- **Consent Revocation Speed:** Updating `doctor_connect_consents.status = 'revoked'` + setting `revoked_at = NOW()` takes effect immediately across all shared endpoints (`HTTP 403 Consent Revoked`).
- **Waveform Deduplication:** Both `ecg_recordings` and `personal_ecg_recordings` store compressed array URIs (`s3://...`) and SHA-256 digests without bloating Postgres heap tables.
