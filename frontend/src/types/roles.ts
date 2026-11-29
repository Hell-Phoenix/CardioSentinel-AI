export type UserRole = 'individual' | 'clinician' | 'researcher' | 'administrator';

export interface RoleCapabilitySpec {
  role: UserRole;
  label: string;
  shortLabel: string;
  personaName: string;
  personaTitle: string;
  description: string;
  homeRoute: string;
  canAccessPersonalPortal: boolean;
  canAccessClinicalWorkspace: boolean;
  canEditPatientCohort: boolean;
  canInspectResearchBenchmarks: boolean;
  canManageGovernance: boolean;
  autoAccessUnsharedPersonalRecords: false;
}

export const ROLE_PERMISSION_MATRIX: Record<UserRole, RoleCapabilitySpec> = {
  individual: {
    role: 'individual',
    label: 'Individual User',
    shortLabel: 'Individual',
    personaName: 'Maya Lin',
    personaTitle: 'Personal Health Member',
    description:
      'Access to the Personal Health Sanctuary, vital tracking, guided My Heart reflection, personal 1-lead ECG monitor, and explicit revocable Doctor Connect consent controls.',
    homeRoute: '/personal',
    canAccessPersonalPortal: true,
    canAccessClinicalWorkspace: false,
    canEditPatientCohort: false,
    canInspectResearchBenchmarks: false,
    canManageGovernance: false,
    autoAccessUnsharedPersonalRecords: false,
  },
  clinician: {
    role: 'clinician',
    label: 'Clinician',
    shortLabel: 'Clinician',
    personaName: 'Dr. Sarah Chen',
    personaTitle: 'Attending Preventive Cardiologist',
    description:
      'Access to clinical cohorts, patient assessments, Track A risk analysis, Track B ECG Studio, and only those individual records explicitly shared via revocable consent.',
    homeRoute: '/overview',
    canAccessPersonalPortal: false,
    canAccessClinicalWorkspace: true,
    canEditPatientCohort: true,
    canInspectResearchBenchmarks: false,
    canManageGovernance: false,
    autoAccessUnsharedPersonalRecords: false,
  },
  researcher: {
    role: 'researcher',
    label: 'Researcher',
    shortLabel: 'Researcher',
    personaName: 'Dr. E. Vance',
    personaTitle: 'Principal Cardiovascular AI Investigator',
    description:
      'Full access to clinical research cohorts, AI Model Intelligence benchmarks, calibration/DCA evaluation suites, dataset governance, and experiment tracking.',
    homeRoute: '/overview',
    canAccessPersonalPortal: false,
    canAccessClinicalWorkspace: true,
    canEditPatientCohort: true,
    canInspectResearchBenchmarks: true,
    canManageGovernance: false,
    autoAccessUnsharedPersonalRecords: false,
  },
  administrator: {
    role: 'administrator',
    label: 'Administrator',
    shortLabel: 'Admin',
    personaName: 'Alex Morgan',
    personaTitle: 'Platform Governance Administrator',
    description:
      'System governance across role permissions, subsystem health, audit readiness, model registry oversight, and strict privacy boundary enforcement without automatic access to private user logs.',
    homeRoute: '/ai-intelligence',
    canAccessPersonalPortal: false,
    canAccessClinicalWorkspace: true,
    canEditPatientCohort: false,
    canInspectResearchBenchmarks: true,
    canManageGovernance: true,
    autoAccessUnsharedPersonalRecords: false,
  },
};

export interface SimulatedSession {
  role: UserRole;
  displayName: string;
  email: string;
  isAuthenticated: boolean;
  lastSwitchedAtIso: string;
}
