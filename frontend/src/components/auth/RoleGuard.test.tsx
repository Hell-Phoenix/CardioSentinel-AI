import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { useAppStore } from '@/stores/useAppStore';
import { ROLE_PERMISSION_MATRIX, type UserRole } from '@/types/roles';

describe('Role permission matrix & RoleGuard', () => {
  beforeEach(() => {
    useAppStore.getState().resetPreferences();
  });

  it('enforces dual-experience isolation invariants across all 4 roles', () => {
    const roles: UserRole[] = ['individual', 'clinician', 'researcher', 'administrator'];
    for (const role of roles) {
      expect(ROLE_PERMISSION_MATRIX[role].autoAccessUnsharedPersonalRecords).toBe(false);
    }

    expect(ROLE_PERMISSION_MATRIX.individual.canAccessPersonalPortal).toBe(true);
    expect(ROLE_PERMISSION_MATRIX.individual.canAccessClinicalWorkspace).toBe(false);

    expect(ROLE_PERMISSION_MATRIX.clinician.canAccessPersonalPortal).toBe(false);
    expect(ROLE_PERMISSION_MATRIX.clinician.canEditPatientCohort).toBe(true);
    expect(ROLE_PERMISSION_MATRIX.clinician.canInspectResearchBenchmarks).toBe(false);

    expect(ROLE_PERMISSION_MATRIX.researcher.canInspectResearchBenchmarks).toBe(true);
    expect(ROLE_PERMISSION_MATRIX.administrator.canManageGovernance).toBe(true);
    expect(ROLE_PERMISSION_MATRIX.administrator.canEditPatientCohort).toBe(false);
  });

  it('renders protected content when role is authorized', () => {
    useAppStore.getState().switchSimulatedRole('individual');

    render(
      <MemoryRouter>
        <RoleGuard allowedRoles={['individual']} moduleTitle="Personal Health Sanctuary">
          <div>Protected Sanctuary Content</div>
        </RoleGuard>
      </MemoryRouter>,
    );

    expect(screen.getByText('Protected Sanctuary Content')).toBeInTheDocument();
  });

  it('blocks unauthorized roles and allows controlled role switch with aria-live announcement', async () => {
    const user = userEvent.setup();
    useAppStore.getState().switchSimulatedRole('individual');

    render(
      <MemoryRouter>
        <RoleGuard allowedRoles={['clinician', 'researcher']} moduleTitle="Clinical Intake">
          <div>Clinical Intake Form</div>
        </RoleGuard>
      </MemoryRouter>,
    );

    expect(screen.queryByText('Clinical Intake Form')).not.toBeInTheDocument();
    expect(screen.getByText(/Restricted Experience: Clinical Intake/i)).toBeInTheDocument();

    const switchButton = screen.getByRole('button', {
      name: /Switch Simulated Role to Clinician/i,
    });
    await user.click(switchButton);

    expect(useAppStore.getState().session.role).toBe('clinician');
    expect(useAppStore.getState().liveAnnouncement).toContain('Clinician');
    expect(screen.getByText('Clinical Intake Form')).toBeInTheDocument();
  });
});
