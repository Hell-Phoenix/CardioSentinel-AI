import { Link, Outlet } from 'react-router-dom';
import { ArrowRight, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { CardioSentinelLogo } from '@/components/brand/CardioSentinelLogo';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/hooks/useTheme';
import { soundEngine } from '@/lib/soundEngine';
import { useAppStore } from '@/stores/useAppStore';

export function MarketingLayout() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:border focus:border-border-strong focus:bg-card-solid focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-foreground focus:shadow-lg"
      >
        Skip to main content
      </a>
      {/* Ambient Depth Field */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute -left-24 -top-24 h-[520px] w-[520px] rounded-full"
          style={{
            background:
              resolvedTheme === 'dark'
                ? 'radial-gradient(circle, rgba(20,184,166,0.22) 0%, rgba(20,184,166,0.04) 50%, transparent 74%)'
                : 'radial-gradient(circle, rgba(15,118,110,0.14) 0%, rgba(15,118,110,0.03) 50%, transparent 74%)',
          }}
        />
        <div
          className="absolute -right-24 top-[22%] h-[540px] w-[540px] rounded-full"
          style={{
            background:
              resolvedTheme === 'dark'
                ? 'radial-gradient(circle, rgba(56,189,248,0.18) 0%, rgba(56,189,248,0.04) 48%, transparent 75%)'
                : 'radial-gradient(circle, rgba(37,99,235,0.11) 0%, rgba(37,99,235,0.02) 50%, transparent 75%)',
          }}
        />
      </div>

      {/* Floating Spatial Glass Header (no full-bleed hard border) */}
      <header className="sticky top-4 z-30 mx-auto w-full max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="glass-chrome flex h-14 items-center justify-between gap-2 rounded-2xl px-2.5 sm:gap-4 sm:px-4">
          <Link
            to="/"
            onClick={() => soundEngine.playSelect()}
            className="cs-press min-w-0 shrink rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <CardioSentinelLogo />
          </Link>

          <nav className="hidden items-center gap-1 text-xs font-medium text-muted-foreground lg:flex">
            {[
              { to: '/personal', label: 'Personal Portal', roleSwitch: 'individual' as const },
              { to: '/overview', label: 'Clinical', roleSwitch: 'researcher' as const },
              { to: '/ecg-studio', label: 'ECG Studio', roleSwitch: 'researcher' as const },
              { to: '/ai-intelligence', label: 'AI Models', roleSwitch: 'researcher' as const },
              { to: '/access', label: 'Roles & Access', roleSwitch: undefined },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => {
                  soundEngine.playSelect();
                  if (item.roleSwitch) {
                    const st = useAppStore.getState();
                    if (
                      (item.roleSwitch === 'individual' && st.session.role !== 'individual') ||
                      (item.roleSwitch !== 'individual' && st.session.role === 'individual')
                    ) {
                      st.switchSimulatedRole(item.roleSwitch);
                    }
                  }
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') soundEngine.playHoverGlass();
                }}
                className="cs-press rounded-xl px-3 py-1.5 vibrancy-label transition-colors hover:bg-glass-pill hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) soundEngine.playToggle(true);
              }}
              aria-label={soundEnabled ? 'Mute interaction sounds' : 'Enable interaction sounds'}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-primary" />
              ) : (
                <VolumeX className="h-4 w-4 text-muted-foreground" />
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                soundEngine.playToggle(resolvedTheme === 'light');
                toggleTheme();
              }}
              aria-label="Toggle color theme"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </Button>

            <Button asChild size="sm" className="shrink-0 whitespace-nowrap px-2.5 sm:px-3">
              <Link to="/overview">
                <span className="sm:hidden">Launch</span>
                <span className="hidden sm:inline">Launch Workspace</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="relative z-10 flex-1 scroll-edge-mask pt-4 outline-none">
        <Outlet />
      </main>

      <footer className="relative z-10 mx-auto mb-6 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="glass-surface flex flex-col items-start justify-between gap-4 rounded-2xl p-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold text-foreground">
              CardioSentinel AI — Liquid Glass Spatial Cardiovascular Platform
            </p>
            <p className="mt-1">
              Academic prototype only. Not FDA-cleared or intended for clinical diagnosis.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/research" className="hover:text-foreground">
              Dataset Governance
            </Link>
            <Link to="/ai-intelligence" className="hover:text-foreground">
              Model Benchmarks
            </Link>
            <Link to="/settings" className="hover:text-foreground">
              Preferences
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
