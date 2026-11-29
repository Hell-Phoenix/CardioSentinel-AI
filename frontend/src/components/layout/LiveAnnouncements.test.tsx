import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { PersonalShell } from '@/components/layout/PersonalShell';
import { useAppStore } from '@/stores/useAppStore';
import { usePersonalHealthStore } from '@/stores/usePersonalHealthStore';

describe('aria-live="polite" status announcements', () => {
  beforeEach(() => {
    useAppStore.getState().resetPreferences();
    usePersonalHealthStore.getState().resetPersonalDemo();
  });

  it('updates the polite live region on role switches, measurement saves, and consent updates', () => {
    render(
      <MemoryRouter initialEntries={['/personal']}>
        <Routes>
          <Route element={<PersonalShell />}>
            <Route path="/personal" element={<div>Personal Home</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const liveRegion = screen.getByRole('status');
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');

    // 1. Role switch announcement
    act(() => {
      useAppStore.getState().switchSimulatedRole('clinician', 'Dr. Sarah Chen');
    });
    expect(liveRegion.textContent).toContain('Clinician');
    expect(liveRegion.textContent).toContain('Dr. Sarah Chen');

    // 2. Measurement save announcement
    act(() => {
      usePersonalHealthStore.getState().addTrackerEntry({
        metric: 'blood_pressure',
        recordedAtIso: new Date().toISOString(),
        systolicBp: 118,
        diastolicBp: 76,
      });
    });
    expect(liveRegion.textContent).toContain('Measurement saved: blood pressure');

    // 3. Consent grant & revoke announcements
    let grantId = '';
    act(() => {
      const grant = usePersonalHealthStore.getState().grantDoctorShare({
        clinicianName: 'Dr. Jordan Patel',
        clinicLabel: 'Preventive Cardiology',
        visitPurpose: 'Check-in',
        includedScopes: ['bp_hr_trends'],
        durationType: '7_days',
      });
      grantId = grant.id;
    });
    expect(liveRegion.textContent).toContain('Consent granted for Dr. Jordan Patel');

    act(() => {
      usePersonalHealthStore.getState().revokeDoctorShare(grantId);
    });
    expect(liveRegion.textContent).toContain('Consent revoked for Dr. Jordan Patel');
  });
});
