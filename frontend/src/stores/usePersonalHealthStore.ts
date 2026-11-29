import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useAppStore } from '@/stores/useAppStore';
import {
  DEFAULT_PERSONAL_PROFILE,
  INITIAL_DOCTOR_SHARES,
  INITIAL_MILESTONES,
  INITIAL_PERSONAL_ASSESSMENTS,
  INITIAL_PERSONAL_ECGS,
  INITIAL_PERSONAL_REMINDERS,
  INITIAL_SHARE_AUDIT,
  INITIAL_TRACKER_ENTRIES,
} from '@/data/personalMockData';
import type {
  DoctorShareGrant,
  HealthTrackerEntry,
  PersonalEcgRecording,
  PersonalMilestone,
  PersonalProfile,
  PersonalReminder,
  PersonalRiskAssessmentRecord,
  ShareAuditEvent,
  SharePermissionDuration,
} from '@/types/personal';

interface PersonalHealthStoreState {
  profile: PersonalProfile;
  trackerEntries: HealthTrackerEntry[];
  reminders: PersonalReminder[];
  ecgRecordings: PersonalEcgRecording[];
  assessments: PersonalRiskAssessmentRecord[];
  doctorShares: DoctorShareGrant[];
  shareAudit: ShareAuditEvent[];
  milestones: PersonalMilestone[];

  updateProfile: (patch: Partial<PersonalProfile>) => void;
  completeOnboarding: (finalProfile: PersonalProfile) => void;
  restartOnboarding: () => void;

  addTrackerEntry: (entry: Omit<HealthTrackerEntry, 'id' | 'isSynthetic'>) => HealthTrackerEntry;
  updateTrackerEntry: (id: string, patch: Partial<HealthTrackerEntry>) => void;
  deleteTrackerEntry: (id: string) => void;

  toggleReminder: (id: string) => void;
  addReminder: (title: string, cadenceLabel: string, category: PersonalReminder['category']) => void;

  addEcgRecording: (rec: Omit<PersonalEcgRecording, 'id' | 'isSynthetic'>) => PersonalEcgRecording;
  savePersonalAssessment: (
    rec: Omit<PersonalRiskAssessmentRecord, 'id' | 'createdAtIso'>,
  ) => PersonalRiskAssessmentRecord;

  grantDoctorShare: (input: {
    clinicianName: string;
    clinicLabel: string;
    visitPurpose: string;
    includedScopes: DoctorShareGrant['includedScopes'];
    durationType: SharePermissionDuration;
  }) => DoctorShareGrant;
  revokeDoctorShare: (grantId: string) => void;

  resetPersonalDemo: () => void;
}

export const usePersonalHealthStore = create<PersonalHealthStoreState>()(
  persist(
    (set, get) => ({
      profile: DEFAULT_PERSONAL_PROFILE,
      trackerEntries: INITIAL_TRACKER_ENTRIES,
      reminders: INITIAL_PERSONAL_REMINDERS,
      ecgRecordings: INITIAL_PERSONAL_ECGS,
      assessments: INITIAL_PERSONAL_ASSESSMENTS,
      doctorShares: INITIAL_DOCTOR_SHARES,
      shareAudit: INITIAL_SHARE_AUDIT,
      milestones: INITIAL_MILESTONES,

      updateProfile: (patch) =>
        set((s) => ({
          profile: { ...s.profile, ...patch },
        })),

      completeOnboarding: (finalProfile) =>
        set((s) => ({
          profile: {
            ...finalProfile,
            onboardingCompleted: true,
            onboardedAtIso: new Date().toISOString(),
          },
          milestones: [
            {
              id: `mls-${Date.now()}`,
              title: 'Personal Heart Profile Setup Complete',
              description: `Customized dashboard configured for ${finalProfile.displayName} with explicit local privacy consent.`,
              achievedAtIso: new Date().toISOString(),
              badgeLabel: 'Onboarding',
            },
            ...s.milestones.filter((m) => m.id !== 'mls-onboarding-new'),
          ],
        })),

      restartOnboarding: () =>
        set((s) => ({
          profile: { ...s.profile, onboardingCompleted: false, onboardingStep: 0 },
        })),

      addTrackerEntry: (entry) => {
        const created: HealthTrackerEntry = {
          ...entry,
          id: `trk-${Date.now()}`,
          isSynthetic: true,
        };
        set((s) => ({
          trackerEntries: [created, ...s.trackerEntries].sort(
            (a, b) => new Date(b.recordedAtIso).getTime() - new Date(a.recordedAtIso).getTime(),
          ),
          profile:
            entry.metric === 'weight' && entry.weightKg
              ? { ...s.profile, weightKg: entry.weightKg }
              : s.profile,
        }));
        useAppStore.getState().announceLive(`Measurement saved: ${entry.metric.replace('_', ' ')}.`);
        return created;
      },

      updateTrackerEntry: (id, patch) =>
        set((s) => ({
          trackerEntries: s.trackerEntries
            .map((e) => (e.id === id ? { ...e, ...patch } : e))
            .sort(
              (a, b) => new Date(b.recordedAtIso).getTime() - new Date(a.recordedAtIso).getTime(),
            ),
        })),

      deleteTrackerEntry: (id) =>
        set((s) => ({
          trackerEntries: s.trackerEntries.filter((e) => e.id !== id),
        })),

      toggleReminder: (id) =>
        set((s) => ({
          reminders: s.reminders.map((r) =>
            r.id === id ? { ...r, completedToday: !r.completedToday } : r,
          ),
        })),

      addReminder: (title, cadenceLabel, category) =>
        set((s) => ({
          reminders: [
            {
              id: `rem-${Date.now()}`,
              title,
              cadenceLabel,
              category,
              completedToday: false,
            },
            ...s.reminders,
          ],
        })),

      addEcgRecording: (rec) => {
        const created: PersonalEcgRecording = {
          ...rec,
          id: `pecg-${Date.now()}`,
          isSynthetic: true,
        };
        set((s) => ({
          ecgRecordings: [created, ...s.ecgRecordings],
        }));
        return created;
      },

      savePersonalAssessment: (rec) => {
        const created: PersonalRiskAssessmentRecord = {
          ...rec,
          id: `prisk-${Date.now()}`,
          createdAtIso: new Date().toISOString(),
        };
        set((s) => ({
          assessments: [created, ...s.assessments],
          milestones: [
            {
              id: `mls-risk-${Date.now()}`,
              title: 'Completed Guided My Heart Check',
              description: created.supportedEndpoint && created.estimatedPct !== null
                ? `Reviewed ${created.horizonLabel} educational profile (${created.estimatedPct.toFixed(1)}% demo reference) at ${created.completenessPct}% data completeness.`
                : `Reviewed ${created.modelLabel} (${created.completenessPct}% completeness; numeric score responsibly withheld).`,
              achievedAtIso: created.createdAtIso,
              badgeLabel: 'Assessment',
            },
            ...s.milestones,
          ],
        }));
        return created;
      },

      grantDoctorShare: (input) => {
        const now = new Date();
        const expiresAt =
          input.durationType === '7_days'
            ? new Date(now.getTime() + 7 * 86400000).toISOString()
            : input.durationType === '30_days'
              ? new Date(now.getTime() + 30 * 86400000).toISOString()
              : null;
        const codeSuffix = String(Math.floor(1000 + Math.random() * 9000));
        const grant: DoctorShareGrant = {
          id: `shr-${Date.now()}`,
          clinicianName: input.clinicianName,
          clinicLabel: input.clinicLabel,
          visitPurpose: input.visitPurpose,
          includedScopes: input.includedScopes,
          durationType: input.durationType,
          createdAtIso: now.toISOString(),
          expiresAtIso: expiresAt,
          status: 'active',
          accessCode: `CS-${codeSuffix}-${get().profile.displayName.slice(0, 2).toUpperCase()}`,
        };
        const audit: ShareAuditEvent = {
          id: `aud-${Date.now()}`,
          grantId: grant.id,
          clinicianName: input.clinicianName,
          action: 'granted',
          timestampIso: now.toISOString(),
          detail: `Shared ${input.includedScopes.length} record group(s) (${input.durationType.replace('_', ' ')}) • Local Simulation`,
        };
        set((s) => ({
          doctorShares: [grant, ...s.doctorShares],
          shareAudit: [audit, ...s.shareAudit],
          milestones: [
            {
              id: `mls-shr-${Date.now()}`,
              title: `Prepared Doctor Connect Summary (${input.clinicianName})`,
              description: `Selected ${input.includedScopes.length} health section(s) for visit check-in (simulated locally).`,
              achievedAtIso: now.toISOString(),
              badgeLabel: 'Doctor Connect',
            },
            ...s.milestones,
          ],
        }));
        useAppStore
          .getState()
          .announceLive(`Consent granted for ${input.clinicianName} (${grant.accessCode}).`);
        return grant;
      },

      revokeDoctorShare: (grantId) => {
        const target = get().doctorShares.find((g) => g.id === grantId);
        const now = new Date().toISOString();
        set((s) => ({
          doctorShares: s.doctorShares.map((g) =>
            g.id === grantId ? { ...g, status: 'revoked' } : g,
          ),
          shareAudit: target
            ? [
                {
                  id: `aud-rev-${Date.now()}`,
                  grantId,
                  clinicianName: target.clinicianName,
                  action: 'revoked',
                  timestampIso: now,
                  detail: `Revoked share permission ${target.accessCode} immediately.`,
                },
                ...s.shareAudit,
              ]
            : s.shareAudit,
        }));
        if (target) {
          useAppStore
            .getState()
            .announceLive(`Consent revoked for ${target.clinicianName} (${target.accessCode}).`);
        }
      },

      resetPersonalDemo: () =>
        set({
          profile: DEFAULT_PERSONAL_PROFILE,
          trackerEntries: INITIAL_TRACKER_ENTRIES,
          reminders: INITIAL_PERSONAL_REMINDERS,
          ecgRecordings: INITIAL_PERSONAL_ECGS,
          assessments: INITIAL_PERSONAL_ASSESSMENTS,
          doctorShares: INITIAL_DOCTOR_SHARES,
          shareAudit: INITIAL_SHARE_AUDIT,
          milestones: INITIAL_MILESTONES,
        }),
    }),
    {
      name: 'cardiosentinel-personal-v1',
      version: 1,
    },
  ),
);
