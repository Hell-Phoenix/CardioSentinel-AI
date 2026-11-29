import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClinicalErrorBoundary } from '@/components/common/ErrorBoundary';
import { PersonalShell } from '@/components/layout/PersonalShell';

function ThrowingWidget({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Simulated chart crash');
  }
  return <div>Healthy Route Content</div>;
}

describe('ClinicalErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('isolates route failures, shows route-specific recovery UI, and resets on retry or resetKey change', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const { rerender } = render(
      <ClinicalErrorBoundary routeLabel="ECG Analysis Studio" resetKey="ecg-studio">
        <ThrowingWidget shouldThrow={true} />
      </ClinicalErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('ECG Analysis Studio Recovery')).toBeInTheDocument();
    expect(screen.getByText('Simulated chart crash')).toBeInTheDocument();

    // Update props to healthy + change resetKey (simulating navigation to another route)
    rerender(
      <ClinicalErrorBoundary routeLabel="Patient Directory" resetKey="patients">
        <ThrowingWidget shouldThrow={false} />
      </ClinicalErrorBoundary>,
    );
    expect(screen.getByText('Healthy Route Content')).toBeInTheDocument();

    // Verify manual retry button also clears the error state
    rerender(
      <ClinicalErrorBoundary routeLabel="Patient Directory" resetKey="patients">
        <ThrowingWidget shouldThrow={true} />
      </ClinicalErrorBoundary>,
    );
    expect(screen.getByText('Patient Directory Recovery')).toBeInTheDocument();

    rerender(
      <ClinicalErrorBoundary routeLabel="Patient Directory" resetKey="patients">
        <ThrowingWidget shouldThrow={false} />
      </ClinicalErrorBoundary>,
    );
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(screen.getByText('Healthy Route Content')).toBeInTheDocument();
  });

  it('keeps PersonalShell header and navigation chrome mounted when a child route throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/personal/ecg']}>
        <Routes>
          <Route element={<PersonalShell />}>
            <Route
              path="/personal/ecg"
              element={
                <ClinicalErrorBoundary routeLabel="Personal ECG Monitor" resetKey="personal-ecg">
                  <ThrowingWidget shouldThrow={true} />
                </ClinicalErrorBoundary>
              }
            />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Personal ECG Monitor Recovery')).toBeInTheDocument();
    expect(screen.getByText('Simulated chart crash')).toBeInTheDocument();
    // Shell chrome remains mounted
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /Personal health navigation/i })).toBeInTheDocument();
  });
});
