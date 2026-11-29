import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { TooltipProvider } from '@/components/ui/overlays';
import { EcgStudioPage } from '@/pages/EcgStudioPage';
import { PersonalEcgPage } from '@/pages/personal/PersonalEcgPage';

vi.mock('@/components/charts/LazyPlotlyEcg', () => ({
  LazyPlotlyEcg: ({
    caliperMode,
    gainMmPerMv,
    playbackWindowSec,
  }: {
    caliperMode?: boolean;
    gainMmPerMv?: number;
    playbackWindowSec?: [number, number] | null;
  }) => (
    <div
      data-testid="mock-plotly-ecg"
      data-caliper={String(Boolean(caliperMode))}
      data-gain={String(gainMmPerMv ?? 10)}
      data-window={playbackWindowSec ? playbackWindowSec.join(',') : 'full'}
    />
  ),
}));

describe('ECG Keyboard Navigation & Focus Management', () => {
  it('supports keyboard playback, sweep stepping, caliper toggle, gain cycle, and reset in EcgStudioPage', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <TooltipProvider>
          <EcgStudioPage />
        </TooltipProvider>
      </MemoryRouter>,
    );

    const canvasRegion = screen.getByRole('region', {
      name: /Interactive ECG waveform canvas/i,
    });
    expect(canvasRegion).toHaveAttribute('tabindex', '0');

    canvasRegion.focus();
    expect(canvasRegion).toHaveFocus();

    // Space toggles streaming playback
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: /Pause Sweep/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // ArrowRight advances sweep window
    const beforeWindow = screen.getByTestId('mock-plotly-ecg').getAttribute('data-window');
    await user.keyboard('{ArrowRight}');
    const afterWindow = screen.getByTestId('mock-plotly-ecg').getAttribute('data-window');
    expect(afterWindow).not.toBe(beforeWindow);

    // 'c' toggles calipers and updates live readout
    await user.keyboard('c');
    expect(screen.getByTestId('mock-plotly-ecg')).toHaveAttribute('data-caliper', 'true');
    expect(screen.getByText(/Click two points on trace to measure interval/i)).toBeInTheDocument();

    // 'g' cycles gain 10 -> 20
    await user.keyboard('g');
    expect(screen.getByTestId('mock-plotly-ecg')).toHaveAttribute('data-gain', '20');

    // 'r' resets to full strip
    await user.keyboard('r');
    expect(screen.getByTestId('mock-plotly-ecg')).toHaveAttribute('data-window', 'full');
  });

  it('supports keyboard playback, stepping, and reset in PersonalEcgPage', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <TooltipProvider>
          <PersonalEcgPage />
        </TooltipProvider>
      </MemoryRouter>,
    );

    const viewerRegion = screen.getByRole('region', {
      name: /Personal 1-lead ECG trace viewer/i,
    });
    expect(viewerRegion).toHaveAttribute('tabindex', '0');

    viewerRegion.focus();
    expect(viewerRegion).toHaveFocus();

    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: /Pause Sweep/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.keyboard('{ArrowRight}');
    expect(screen.getByTestId('mock-plotly-ecg')).not.toHaveAttribute('data-window', 'full');

    await user.keyboard('r');
    expect(screen.getByTestId('mock-plotly-ecg')).toHaveAttribute('data-window', 'full');
  });
});
