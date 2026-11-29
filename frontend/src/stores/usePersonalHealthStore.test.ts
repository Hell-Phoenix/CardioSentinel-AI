import { beforeEach, describe, expect, it } from 'vitest';
import { usePersonalHealthStore } from '@/stores/usePersonalHealthStore';

describe('usePersonalHealthStore consent & tracker logic', () => {
  beforeEach(() => {
    usePersonalHealthStore.getState().resetPersonalDemo();
  });

  it('grants scoped doctor share with expiry and records audit + milestone', () => {
    const initialShares = usePersonalHealthStore.getState().doctorShares.length;
    const initialAudit = usePersonalHealthStore.getState().shareAudit.length;

    const grant = usePersonalHealthStore.getState().grantDoctorShare({
      clinicianName: 'Dr. Jordan Patel',
      clinicLabel: 'Metro Preventive Cardiology',
      visitPurpose: 'Annual BP check',
      includedScopes: ['bp_hr_trends', 'ecg_checks'],
      durationType: '7_days',
    });

    expect(grant.status).toBe('active');
    expect(grant.accessCode).toMatch(/^CS-\d{4}-/);
    expect(grant.expiresAtIso).not.toBeNull();
    expect(grant.includedScopes).toEqual(['bp_hr_trends', 'ecg_checks']);

    const state = usePersonalHealthStore.getState();
    expect(state.doctorShares.length).toBe(initialShares + 1);
    expect(state.shareAudit.length).toBe(initialAudit + 1);
    expect(state.shareAudit[0].action).toBe('granted');
    expect(state.shareAudit[0].grantId).toBe(grant.id);
  });

  it('supports ongoing grants with null expiration and immediate revocation', () => {
    const grant = usePersonalHealthStore.getState().grantDoctorShare({
      clinicianName: 'Dr. Sarah Chen',
      clinicLabel: 'Heart Clinic',
      visitPurpose: 'Ongoing follow-up',
      includedScopes: ['health_history'],
      durationType: 'ongoing',
    });

    expect(grant.expiresAtIso).toBeNull();
    expect(grant.status).toBe('active');

    usePersonalHealthStore.getState().revokeDoctorShare(grant.id);

    const state = usePersonalHealthStore.getState();
    const updated = state.doctorShares.find((g) => g.id === grant.id);
    expect(updated?.status).toBe('revoked');
    expect(state.shareAudit[0].action).toBe('revoked');
    expect(state.shareAudit[0].grantId).toBe(grant.id);
  });

  it('adds, updates, and deletes tracker entries and syncs weight to profile', () => {
    const created = usePersonalHealthStore.getState().addTrackerEntry({
      metric: 'weight',
      recordedAtIso: new Date().toISOString(),
      weightKg: 68.4,
      notes: 'Morning weigh-in',
    });

    expect(usePersonalHealthStore.getState().profile.weightKg).toBe(68.4);
    expect(usePersonalHealthStore.getState().trackerEntries.some((e) => e.id === created.id)).toBe(
      true,
    );

    usePersonalHealthStore.getState().updateTrackerEntry(created.id, { weightKg: 67.9 });
    expect(
      usePersonalHealthStore.getState().trackerEntries.find((e) => e.id === created.id)?.weightKg,
    ).toBe(67.9);

    usePersonalHealthStore.getState().deleteTrackerEntry(created.id);
    expect(usePersonalHealthStore.getState().trackerEntries.some((e) => e.id === created.id)).toBe(
      false,
    );
  });
});
