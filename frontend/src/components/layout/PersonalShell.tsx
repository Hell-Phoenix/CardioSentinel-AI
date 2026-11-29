import { useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  Activity,
  Bell,
  Compass,
  Heart,
  HeartPulse,
  Home,
  LayoutGrid,
  Menu,
  Moon,
  NotebookPen,
  Share2,
  Sparkles,
  Stethoscope,
  Sun,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Drawer } from 'vaul';
import { CardioSentinelIcon } from '@/components/brand/CardioSentinelLogo';
import { ClinicalErrorBoundary } from '@/components/common/ErrorBoundary';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/overlays';
import { useTheme } from '@/hooks/useTheme';
import { soundEngine } from '@/lib/soundEngine';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { usePersonalHealthStore } from '@/stores/usePersonalHealthStore';

const PERSONAL_NAV = [
  { label: 'Home', to: '/personal', icon: Home, end: true },
  { label: 'My Heart', to: '/personal/my-heart', icon: HeartPulse, end: false },
  { label: 'ECG', to: '/personal/ecg', icon: Activity, end: false },
  { label: 'Tracker', to: '/personal/tracker', icon: NotebookPen, end: false },
  { label: 'Journey', to: '/personal/journey', icon: Compass, end: false },
  { label: 'Insights', to: '/personal/insights', icon: Sparkles, end: false },
  { label: 'Doctor Connect', to: '/personal/connect', icon: Share2, end: false },
];

export function PersonalShell() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);
  const liveAnnouncement = useAppStore((s) => s.liveAnnouncement);
  const profile = usePersonalHealthStore((s) => s.profile);
  const reminders = usePersonalHealthStore((s) => s.reminders);

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const orbWarmRef = useRef<HTMLDivElement | null>(null);
  const orbMintRef = useRef<HTMLDivElement | null>(null);

  const openReminders = useMemo(
    () => reminders.filter((r) => !r.completedToday),
    [reminders],
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType !== 'mouse') return;
    const xRatio = e.clientX / window.innerWidth - 0.5;
    const yRatio = e.clientY / window.innerHeight - 0.5;
    if (orbWarmRef.current) {
      orbWarmRef.current.style.transform = `translate3d(${(xRatio * 18).toFixed(1)}px, ${(yRatio * 14).toFixed(1)}px, 0)`;
    }
    if (orbMintRef.current) {
      orbMintRef.current.style.transform = `translate3d(${(-xRatio * 20).toFixed(1)}px, ${(-yRatio * 16).toFixed(1)}px, 0)`;
    }
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-background text-foreground"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:border focus:border-border-strong focus:bg-card-solid focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-foreground focus:shadow-lg"
      >
        Skip to main content
      </a>

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>

      {/* Personal Sanctuary Warm Atmospheric Gradient Field (consumer wellness identity) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          ref={orbWarmRef}
          className="absolute -left-24 -top-24 h-[480px] w-[480px] rounded-full transition-transform duration-300 ease-out"
          style={{
            background:
              resolvedTheme === 'dark'
                ? 'radial-gradient(circle, rgba(251,113,133,0.16) 0%, rgba(251,113,133,0.03) 50%, transparent 74%)'
                : 'radial-gradient(circle, rgba(225,29,72,0.10) 0%, rgba(225,29,72,0.02) 50%, transparent 74%)',
          }}
        />
        <div
          ref={orbMintRef}
          className="absolute -right-24 top-[18%] h-[500px] w-[500px] rounded-full transition-transform duration-300 ease-out"
          style={{
            background:
              resolvedTheme === 'dark'
                ? 'radial-gradient(circle, rgba(45,212,191,0.16) 0%, rgba(45,212,191,0.03) 50%, transparent 75%)'
                : 'radial-gradient(circle, rgba(13,148,136,0.11) 0%, rgba(13,148,136,0.02) 50%, transparent 75%)',
          }}
        />
      </div>

      {/* Floating Personal Portal Top Header */}
      <header className="sticky top-3 z-30 mx-auto w-full max-w-[1320px] px-3 sm:px-5 lg:px-6">
        <div className="glass-chrome flex min-h-14 items-center justify-between gap-1.5 rounded-2xl px-2.5 py-1.5 sm:gap-2 sm:px-4">
          {/* Left: Brand + Personal Portal Pill */}
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <Link
              to="/personal"
              onClick={() => soundEngine.playSelect()}
              className="cs-press flex min-w-0 items-center gap-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-ring sm:gap-2"
            >
              <CardioSentinelIcon className="h-7 w-7 sm:h-8 sm:w-8" />
              <div className="flex min-w-0 flex-col leading-none">
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <span className="truncate font-[family-name:var(--font-display)] text-[13px] font-bold tracking-tight text-foreground sm:text-[15px]">
                    CardioSentinel
                  </span>
                  <span className="personal-heart-pill hidden min-[420px]:inline-flex shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold">
                    Personal
                  </span>
                </div>
                <span className="mt-0.5 hidden text-[10px] text-muted-foreground sm:block">
                  My Heart Sanctuary
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Desktop Horizontal Pill Navigation */}
          <nav
            aria-label="Personal health navigation"
            className="hidden items-center gap-0.5 lg:flex xl:gap-1"
          >
            {PERSONAL_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => soundEngine.playSelect()}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') soundEngine.playHoverGlass();
                  }}
                  className={({ isActive }) =>
                    cn(
                      'cs-press inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors lg:px-3',
                      isActive
                        ? 'bg-primary/15 text-primary shadow-xs'
                        : 'text-muted-foreground hover:bg-glass-pill hover:text-foreground',
                    )
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Utilities & Portal Switch */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
            <Button
              variant="outline"
              size="sm"
              asChild
              className="hidden h-8 gap-1.5 rounded-xl px-2.5 text-xs lg:inline-flex"
            >
              <Link
                to="/overview"
                onClick={() => {
                  soundEngine.playSelect();
                  useAppStore.getState().switchSimulatedRole('clinician');
                }}
              >
                <Stethoscope className="h-3.5 w-3.5 text-telemetry-cyan" />
                <span>Clinical View</span>
              </Link>
            </Button>

            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) soundEngine.playToggle(true);
              }}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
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

            {/* Personal Profile & Reminders Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  onPointerDown={() => soundEngine.playTap()}
                  aria-label="Open personal profile menu"
                  className="cs-press glass-pill relative flex cursor-pointer items-center gap-1.5 rounded-xl border border-border px-2 py-1 text-left transition-colors hover:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--personal-rose-soft)] text-[11px] font-semibold text-[var(--personal-rose)]">
                    {profile.displayName.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="hidden max-w-[90px] truncate text-xs font-medium text-foreground xl:inline">
                    {profile.displayName.split(' ')[0]}
                  </span>
                  {openReminders.length > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono-tabular text-[10px] font-semibold text-primary-foreground">
                      {openReminders.length}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel>
                  <div className="flex items-center gap-2">
                    <Heart className="h-3.5 w-3.5 text-[var(--personal-rose)]" />
                    <span>{profile.displayName}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-normal text-muted-foreground">
                    Demo Individual Auth • Not Production Security
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate('/personal/onboarding')}>
                  <UserCheck className="h-3.5 w-3.5 shrink-0" />
                  Health Setup &amp; Preferences
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/personal/connect')}>
                  <Share2 className="h-3.5 w-3.5 shrink-0" />
                  Doctor Connect Permissions
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/personal')}>
                  <Bell className="h-3.5 w-3.5 shrink-0" />
                  Reminders ({openReminders.length} remaining today)
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    useAppStore.getState().switchSimulatedRole('clinician');
                    navigate('/overview');
                  }}
                >
                  <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-telemetry-cyan" />
                  Switch Role: Clinician
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    useAppStore.getState().switchSimulatedRole('researcher');
                    navigate('/overview');
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
                  Switch Role: Researcher
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    useAppStore.getState().switchSimulatedRole('administrator');
                    navigate('/ai-intelligence');
                  }}
                >
                  <UserCheck className="h-3.5 w-3.5 shrink-0 text-risk-borderline" />
                  Switch Role: Administrator
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/access')}>
                  <UserCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
                  Role &amp; Access Comparison Hub
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/')}>
                  <Home className="h-3.5 w-3.5 shrink-0" />
                  Public Overview Page
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open personal portal menu"
            >
              <Menu className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-5 px-3 pb-24 pt-4 outline-none sm:px-5 lg:pb-10 lg:px-6"
      >
        {/* Consumer-Friendly Transparency Pill Strip */}
        <div
          role="note"
          className="glass-surface flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-xs text-muted-foreground"
        >
          <div className="flex items-center gap-2">
            <Heart className="h-3.5 w-3.5 shrink-0 text-[var(--personal-rose)]" />
            <span>
              <strong className="text-foreground">Personal Wellness Simulation:</strong> Educational insights using local synthetic data. Not medical advice, diagnosis, or emergency monitoring.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px]">
              SYNTHETIC DEMO DATA
            </Badge>
            {!profile.onboardingCompleted && location.pathname !== '/personal/onboarding' && (
              <Link
                to="/personal/onboarding"
                className="font-semibold text-primary hover:underline"
              >
                Finish Guided Setup &rarr;
              </Link>
            )}
          </div>
        </div>

        <ClinicalErrorBoundary>
          <Outlet />
        </ClinicalErrorBoundary>
      </main>

      {/* Mobile & Compact Tablet Bottom Dock (Mobile-First Consumer Pattern) */}
      <nav
        aria-label="Mobile personal quick navigation"
        className="glass-chrome fixed inset-x-3 bottom-3 z-30 flex items-center justify-around rounded-2xl border border-border-strong px-1 py-1.5 lg:hidden"
        style={{ paddingBottom: 'calc(0.375rem + env(safe-area-inset-bottom, 0px))' }}
      >
        {[
          { label: 'Home', to: '/personal', icon: Home, end: true },
          { label: 'Heart', to: '/personal/my-heart', icon: HeartPulse, end: false },
          { label: 'ECG', to: '/personal/ecg', icon: Activity, end: false },
          { label: 'Track', to: '/personal/tracker', icon: NotebookPen, end: false },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              onClick={() => soundEngine.playSelect()}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-medium transition-colors',
                  isActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground',
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={() => {
            soundEngine.playSelect();
            setMobileDrawerOpen(true);
          }}
          className="flex cursor-pointer flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-medium text-muted-foreground"
        >
          <LayoutGrid className="h-4 w-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Vaul Sheet for Extended Sections */}
      <Drawer.Root open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]" />
          <Drawer.Content className="glass-chrome fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] rounded-t-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] text-foreground outline-none">
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-border-strong" />
            <Drawer.Title className="font-[family-name:var(--font-display)] text-base font-semibold">
              Personal Sanctuary Menu
            </Drawer.Title>
            <Drawer.Description className="text-xs text-muted-foreground">
              Explore your timeline, insights, doctor connect sharing, or onboarding preferences.
            </Drawer.Description>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {[...PERSONAL_NAV, { label: 'Setup Wizard', to: '/personal/onboarding', icon: UserCheck, end: false }].map(
                (item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => {
                        soundEngine.playSelect();
                        setMobileDrawerOpen(false);
                      }}
                      className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface-elevated/60 p-3 text-xs font-medium text-foreground hover:border-primary/40"
                    >
                      <Icon className="h-4 w-4 text-primary" />
                      <span>{item.label}</span>
                    </Link>
                  );
                },
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  useAppStore.getState().switchSimulatedRole('clinician');
                  navigate('/overview');
                }}
              >
                <Stethoscope className="h-3.5 w-3.5 text-telemetry-cyan" />
                Clinical Workspace
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  navigate('/');
                }}
              >
                Landing Page
              </Button>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}
