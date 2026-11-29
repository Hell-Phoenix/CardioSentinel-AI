import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  Activity,
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  Cpu,
  FilePlus2,
  HeartPulse,
  Home,
  LayoutDashboard,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sun,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Drawer } from 'vaul';
import { CardioSentinelLogo } from '@/components/brand/CardioSentinelLogo';
import { ResearchDisclaimerBanner } from '@/components/common/ClinicalStates';
import { ClinicalErrorBoundary } from '@/components/common/ErrorBoundary';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/overlays';
import { useCommandPalette } from '@/hooks/useCommandPalette';
import { useBreakpoints } from '@/hooks/useMediaQuery';
import { useTheme } from '@/hooks/useTheme';
import { soundEngine } from '@/lib/soundEngine';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { useClinicalCohortStore } from '@/stores/useClinicalCohortStore';
import { ROLE_PERMISSION_MATRIX, type UserRole } from '@/types/roles';

interface NavSection {
  heading: string;
  items: Array<{
    label: string;
    to: string;
    icon: typeof LayoutDashboard;
    badge?: string;
    allowedRoles: UserRole[];
  }>;
}

const SIDEBAR_SECTIONS: NavSection[] = [
  {
    heading: 'Clinical Workspace',
    items: [
      { label: 'Overview', to: '/overview', icon: LayoutDashboard, allowedRoles: ['clinician', 'researcher', 'administrator'] },
      { label: 'Patients', to: '/patients', icon: Users, allowedRoles: ['clinician', 'researcher', 'administrator'] },
      { label: 'New Assessment', to: '/assessments/new', icon: FilePlus2, allowedRoles: ['clinician', 'researcher'] },
      { label: 'Risk Analysis', to: '/risk-analysis', icon: HeartPulse, allowedRoles: ['clinician', 'researcher'] },
    ],
  },
  {
    heading: 'Intelligence Modules',
    items: [
      { label: 'ECG Studio', to: '/ecg-studio', icon: Activity, badge: 'WebGL', allowedRoles: ['clinician', 'researcher', 'administrator'] },
      { label: 'AI Intelligence', to: '/ai-intelligence', icon: Cpu, allowedRoles: ['researcher', 'administrator'] },
    ],
  },
  {
    heading: 'Governance & System',
    items: [
      { label: 'Research Center', to: '/research', icon: BookOpen, allowedRoles: ['researcher', 'administrator'] },
      { label: 'Settings', to: '/settings', icon: Settings, allowedRoles: ['clinician', 'researcher', 'administrator'] },
    ],
  },
];

interface PageActionsContextValue {
  actions: ReactNode;
  setActions: (node: ReactNode) => void;
}

const PageActionsContext = createContext<PageActionsContextValue>({
  actions: null,
  setActions: () => {},
});

export function useTopbarActions(node: ReactNode) {
  const { setActions } = useContext(PageActionsContext);
  useEffect(() => {
    setActions(node);
    return () => setActions(null);
  }, [node, setActions]);
}

function getBreadcrumbs(
  pathname: string,
  patients: ReturnType<typeof useClinicalCohortStore.getState>['patients'],
): Array<{ label: string; to?: string }> {
  if (pathname.startsWith('/overview')) return [{ label: 'Overview' }];
  if (pathname === '/patients') return [{ label: 'Patients' }];
  if (pathname === '/patients/new') {
    return [{ label: 'Patients', to: '/patients' }, { label: 'Register Patient' }];
  }
  if (pathname.startsWith('/patients/')) {
    const id = pathname.split('/')[2];
    const patient = patients.find((p) => p.id === id);
    return [
      { label: 'Patients', to: '/patients' },
      { label: patient ? patient.subjectCode : id },
    ];
  }
  if (pathname.startsWith('/assessments/new')) {
    return [{ label: 'Patients', to: '/patients' }, { label: 'New Assessment' }];
  }
  if (pathname.startsWith('/risk-analysis')) {
    return [{ label: 'Overview', to: '/overview' }, { label: 'Cardiovascular Risk Analysis' }];
  }
  if (pathname.startsWith('/ecg-studio')) return [{ label: 'ECG Studio' }];
  if (pathname.startsWith('/ai-intelligence')) return [{ label: 'AI Intelligence' }];
  if (pathname.startsWith('/research')) return [{ label: 'Research Center' }];
  if (pathname.startsWith('/settings')) return [{ label: 'Settings' }];
  return [{ label: 'Overview' }];
}

export function ClinicalShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isMobile, isTablet } = useBreakpoints();
  const { resolvedTheme, setTheme, toggleTheme } = useTheme();
  const { open: cmdOpen, setOpen: setCmdOpen } = useCommandPalette();
  const shouldReduce = useReducedMotion();

  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);
  const session = useAppStore((s) => s.session);
  const switchSimulatedRole = useAppStore((s) => s.switchSimulatedRole);
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);
  const activePatientId = useAppStore((s) => s.activePatientId);

  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const mobileMenuOpen = mobileMenuPath === location.pathname;
  const [pageActions, setPageActions] = useState<ReactNode>(null);
  const setActions = useCallback((node: ReactNode) => setPageActions(node), []);

  // Multi-plane spatial pointer parallax on ambient background orbs (zero React re-renders)
  const ambientOrbARef = useRef<HTMLDivElement | null>(null);
  const ambientOrbBRef = useRef<HTMLDivElement | null>(null);

  const handleViewportPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (shouldReduce || e.pointerType !== 'mouse') return;
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      if (ambientOrbARef.current) {
        ambientOrbARef.current.style.transform = `translate3d(${(nx * -24).toFixed(1)}px, ${(ny * -20).toFixed(1)}px, 0)`;
      }
      if (ambientOrbBRef.current) {
        ambientOrbBRef.current.style.transform = `translate3d(${(nx * 28).toFixed(1)}px, ${(ny * 22).toFixed(1)}px, 0)`;
      }
    },
    [shouldReduce],
  );

  const liveAnnouncement = useAppStore((s) => s.liveAnnouncement);
  const cohortPatients = useClinicalCohortStore((s) => s.patients);
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );
  const activePatient = useMemo(
    () => cohortPatients.find((p) => p.id === activePatientId) ?? cohortPatients[0],
    [cohortPatients, activePatientId],
  );
  const breadcrumbs = useMemo(
    () => getBreadcrumbs(location.pathname, cohortPatients),
    [location.pathname, cohortPatients],
  );
  const effectiveCollapsed = isTablet ? true : sidebarCollapsed;

  const visibleSections = useMemo(
    () =>
      SIDEBAR_SECTIONS.map((sec) => ({
        ...sec,
        items: sec.items.filter((i) => i.allowedRoles.includes(session.role)),
      })).filter((sec) => sec.items.length > 0),
    [session.role],
  );

  const handleControlledRoleSwitch = useCallback(
    (nextRole: UserRole) => {
      switchSimulatedRole(nextRole);
      soundEngine.playSelect();
      useAppStore.getState().pushToast({
        title: `Demo Role Switched: ${ROLE_PERMISSION_MATRIX[nextRole].label}`,
        description: `Navigation & data views updated (Simulated Auth — not production security).`,
        variant: 'default',
      });
      if (nextRole === 'individual') {
        navigate('/personal');
        return;
      }
      if (nextRole === 'clinician' && (location.pathname.startsWith('/ai-intelligence') || location.pathname.startsWith('/research'))) {
        navigate('/overview');
        return;
      }
      if (nextRole === 'administrator' && (location.pathname.startsWith('/assessments') || location.pathname.startsWith('/patients/new') || location.pathname.startsWith('/risk-analysis'))) {
        navigate('/overview');
      }
    },
    [switchSimulatedRole, navigate, location.pathname],
  );

  const sidebarContent = (compact: boolean) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div
          className={cn(
            'flex h-14 items-center px-3.5',
            compact ? 'justify-center' : 'justify-between',
          )}
        >
          <Link
            to="/"
            onClick={() => soundEngine.playSelect()}
            className="cs-press rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <CardioSentinelLogo compact={compact} showSubtext={!compact} />
          </Link>
        </div>

        <nav
          aria-label="Primary Clinical Navigation"
          className="space-y-5 px-2.5 py-3"
        >
          {visibleSections.map((section) => (
            <div key={section.heading}>
              {!compact && (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                  {section.heading}
                </p>
              )}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const linkNode = (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => {
                        soundEngine.playSelect();
                        setMobileMenuPath(null);
                      }}
                      onPointerEnter={(e) => {
                        if (e.pointerType === 'mouse') soundEngine.playHoverGlass();
                      }}
                      className={({ isActive }) =>
                        cn(
                          'cs-press group flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium transition-[background-color,color,border-color,transform] duration-150',
                          compact && 'justify-center px-2',
                          isActive
                            ? 'glass-pill border border-primary/30 text-foreground'
                            : 'border border-transparent text-muted-foreground hover:bg-glass-pill hover:text-foreground',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={cn(
                                'h-4 w-4 shrink-0 transition-colors',
                                isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
                              )}
                            />
                            {!compact && <span className="truncate vibrancy-label">{item.label}</span>}
                          </div>
                          {!compact && item.badge && (
                            <Badge variant="telemetry" className="shrink-0 px-1.5 py-0 text-[9px]">
                              {item.badge}
                            </Badge>
                          )}
                        </>
                      )}
                    </NavLink>
                  );

                  if (compact) {
                    return (
                      <Tooltip key={item.to}>
                        <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                        <TooltipContent side="right">{item.label}</TooltipContent>
                      </Tooltip>
                    );
                  }
                  return linkNode;
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="p-2.5 space-y-2">
        {!compact && activePatient && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playSelect();
              navigate(`/patients/${activePatient.id}`);
              setMobileMenuPath(null);
            }}
            className="cs-press glass-pill flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-left transition-colors hover:border-border-strong"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Active Cohort Subject
              </p>
              <p className="truncate font-mono-tabular text-xs font-semibold text-foreground">
                {activePatient.subjectCode}
              </p>
            </div>
            <Badge variant={activePatient.riskTier} className="shrink-0 text-[10px]">
              {(activePatient.riskProbability * 100).toFixed(1)}%
            </Badge>
          </button>
        )}

        {!isMobile && !isTablet && (
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleSidebar}
            className={cn('w-full', compact ? 'justify-center px-0' : 'justify-start')}
            aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {compact ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span className="text-xs">Collapse Rail</span>
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <TooltipProvider delayDuration={200}>
      <PageActionsContext.Provider value={{ actions: pageActions, setActions }}>
        <div
          onPointerMove={handleViewportPointerMove}
          className="relative flex min-h-[100dvh] w-full bg-background text-foreground"
        >
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:border focus:border-border-strong focus:bg-card-solid focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-foreground focus:shadow-lg"
          >
            Skip to main content
          </a>
          {/* Ambient Multi-Plane Spatial Backdrop (GPU transform only) */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
            <div
              ref={ambientOrbARef}
              className="absolute -left-28 -top-28 h-[460px] w-[460px] rounded-full transition-transform duration-300 ease-out"
              style={{
                background:
                  resolvedTheme === 'dark'
                    ? 'radial-gradient(circle, rgba(20,184,166,0.18) 0%, rgba(20,184,166,0.04) 50%, transparent 74%)'
                    : 'radial-gradient(circle, rgba(15,118,110,0.12) 0%, rgba(15,118,110,0.02) 52%, transparent 74%)',
              }}
            />
            <div
              ref={ambientOrbBRef}
              className="absolute -right-28 top-[24%] h-[500px] w-[500px] rounded-full transition-transform duration-300 ease-out"
              style={{
                background:
                  resolvedTheme === 'dark'
                    ? 'radial-gradient(circle, rgba(56,189,248,0.14) 0%, rgba(56,189,248,0.03) 50%, transparent 75%)'
                    : 'radial-gradient(circle, rgba(37,99,235,0.09) 0%, rgba(37,99,235,0.02) 52%, transparent 75%)',
              }}
            />
          </div>

          {/* Desktop & Tablet Floating Spatial Glass Sidebar */}
          {!isMobile && (
            <aside
              className={cn(
                'sticky top-3 z-20 ml-3 my-3 h-[calc(100dvh-1.5rem)] shrink-0 rounded-2xl glass-surface transition-[width] duration-200 ease-[var(--ease-out)]',
                effectiveCollapsed ? 'w-[68px]' : 'w-[244px]',
              )}
            >
              {sidebarContent(effectiveCollapsed)}
            </aside>
          )}

          {/* Mobile Vaul Gesture Navigation Drawer */}
          {isMobile && (
            <Drawer.Root
              open={mobileMenuOpen}
              onOpenChange={(open) => setMobileMenuPath(open ? location.pathname : null)}
            >
              <Drawer.Portal>
                <Drawer.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]" />
                <Drawer.Content
                  className="glass-chrome fixed inset-x-0 bottom-0 z-50 max-h-[86dvh] rounded-t-3xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] text-foreground outline-none"
                >
                  <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-border-strong" />
                  <Drawer.Title className="sr-only">Clinical Navigation</Drawer.Title>
                  <Drawer.Description className="sr-only">
                    Navigate CardioSentinel AI clinical intelligence routes
                  </Drawer.Description>
                  <div className="max-h-[74dvh] overflow-y-auto" style={{ overscrollBehavior: 'contain' }}>
                    {sidebarContent(false)}
                  </div>
                </Drawer.Content>
              </Drawer.Portal>
            </Drawer.Root>
          )}

          {/* Main Viewport Column */}
          <div className="relative z-10 flex min-w-0 flex-1 flex-col">
            {/* Floating Liquid Glass Top Chrome (no full-bleed hard border) */}
            <header className="sticky top-3 z-30 mx-3 mt-3 lg:mx-6">
              <div className="glass-chrome flex min-h-14 flex-nowrap items-center justify-between gap-3 rounded-2xl px-4 py-1.5">
                <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden">
                  {isMobile && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setMobileMenuPath(location.pathname)}
                      aria-label="Open navigation menu"
                    >
                      <Menu className="h-4 w-4" />
                    </Button>
                  )}

                  {/* Breadcrumbs */}
                  <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 overflow-hidden text-xs">
                    <Link
                      to="/"
                      onClick={() => soundEngine.playSelect()}
                      className="hidden items-center gap-1 text-muted-foreground hover:text-foreground sm:flex"
                      title="Landing Overview"
                    >
                      <Home className="h-3.5 w-3.5 shrink-0" />
                    </Link>
                    {breadcrumbs.map((crumb, idx) => (
                      <div key={crumb.label} className="flex min-w-0 items-center gap-1.5">
                        <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground sm:block" />
                        {crumb.to && idx < breadcrumbs.length - 1 ? (
                          <Link
                            to={crumb.to}
                            onClick={() => soundEngine.playSelect()}
                            className="truncate whitespace-nowrap text-muted-foreground hover:text-foreground"
                          >
                            {crumb.label}
                          </Link>
                        ) : (
                          <span className="truncate whitespace-nowrap vibrancy-label font-semibold text-foreground">
                            {crumb.label}
                          </span>
                        )}
                      </div>
                    ))}
                  </nav>
                </div>

                {/* Topbar Right Controls */}
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  {pageActions && (
                    <div className="hidden items-center gap-1.5 whitespace-nowrap xl:flex">{pageActions}</div>
                  )}

                  {/* Global Command Search */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCmdOpen(true)}
                    className="h-8 gap-2 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <Search className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden sm:inline">Search...</span>
                    <kbd className="hidden rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono-tabular text-[10px] text-muted-foreground lg:inline">
                      Ctrl+K
                    </kbd>
                  </Button>

                  {/* Acoustic Soundscape Toggle */}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => {
                          const next = !soundEnabled;
                          setSoundEnabled(next);
                          if (next) soundEngine.playToggle(true);
                        }}
                        aria-label={soundEnabled ? 'Mute calming interaction sounds' : 'Enable calming interaction sounds'}
                      >
                        {soundEnabled ? (
                          <Volume2 className="h-4 w-4 text-primary" />
                        ) : (
                          <VolumeX className="h-4 w-4 text-muted-foreground" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {soundEnabled ? 'Acoustic Feedback: On' : 'Acoustic Feedback: Muted'}
                    </TooltipContent>
                  </Tooltip>

                  {/* Notifications Base UI Menu */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="relative"
                        aria-label="Clinical alerts and notifications"
                      >
                        <Bell className="h-4 w-4" />
                        {unreadCount > 0 && (
                          <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-risk-high" />
                        )}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-80 p-2">
                      <div className="flex items-center justify-between px-2 py-1">
                        <span className="text-xs font-semibold">Telemetry &amp; Audit Alerts</span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playSelect();
                              markAllNotificationsRead();
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                          >
                            <Check className="h-3 w-3" />
                            Mark all read
                          </button>
                        )}
                      </div>
                      <DropdownMenuSeparator />
                      <div className="space-y-1">
                        {notifications.map((n) => (
                          <DropdownMenuItem
                            key={n.id}
                            onSelect={() => {
                              markNotificationRead(n.id);
                              if (n.route) navigate(n.route);
                            }}
                            className={cn(
                              'flex flex-col items-start gap-1 rounded-xl p-2.5',
                              !n.read && 'bg-surface-elevated/80',
                            )}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span className="text-xs font-medium text-foreground">{n.title}</span>
                              <span className="shrink-0 font-mono-tabular text-[10px] text-muted-foreground">
                                {n.timestamp}
                              </span>
                            </div>
                            <p className="text-[11px] leading-snug text-muted-foreground">
                              {n.description}
                            </p>
                          </DropdownMenuItem>
                        ))}
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {/* Theme Toggle */}
                  <Tooltip>
                    <TooltipTrigger asChild>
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
                    </TooltipTrigger>
                    <TooltipContent>
                      Switch to {resolvedTheme === 'dark' ? 'Light (Frosted Alabaster)' : 'Dark (Liquid Telemetry)'}
                    </TooltipContent>
                  </Tooltip>

                  {/* User Profile Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        onPointerDown={() => soundEngine.playTap()}
                        className="cs-press glass-pill flex cursor-pointer items-center gap-2 rounded-xl border border-border px-2 py-1 text-left transition-colors hover:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 font-mono-tabular text-[11px] font-semibold text-primary">
                          {session.displayName
                            .split(/\s+/)
                            .map((w) => w[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="hidden leading-tight xl:block">
                          <p className="text-xs font-medium text-foreground">{session.displayName}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {ROLE_PERMISSION_MATRIX[session.role].label}
                          </p>
                        </div>
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-60">
                      <DropdownMenuLabel>
                        <div className="flex items-center gap-2">
                          <UserCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span>{ROLE_PERMISSION_MATRIX[session.role].label}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] font-normal text-muted-foreground">
                          Demo Auth Only • Not Production Security
                        </p>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel className="py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Switch Demo Role
                      </DropdownMenuLabel>
                      {(['individual', 'clinician', 'researcher', 'administrator'] as const).map((r) => (
                        <DropdownMenuItem
                          key={r}
                          onSelect={() => handleControlledRoleSwitch(r)}
                          className="justify-between"
                        >
                          <span className="truncate">
                            {ROLE_PERMISSION_MATRIX[r].label} ({ROLE_PERMISSION_MATRIX[r].personaName.split(' ')[0]})
                          </span>
                          {session.role === r && <Check className="h-3.5 w-3.5 text-primary" />}
                        </DropdownMenuItem>
                      ))}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => setTheme('dark')}>
                        <Moon className="h-3.5 w-3.5 shrink-0" /> Dark (Liquid Telemetry)
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setTheme('light')}>
                        <Sun className="h-3.5 w-3.5 shrink-0" /> Light (Frosted Alabaster)
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => navigate('/access')}>
                        <UserCheck className="h-3.5 w-3.5 shrink-0 text-telemetry-cyan" /> Role &amp; Access Comparison Hub
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => navigate('/settings')}>
                        <Settings className="h-3.5 w-3.5 shrink-0" /> Application Settings
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => navigate('/')}>
                        <Home className="h-3.5 w-3.5 shrink-0" /> Public Landing Page
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </header>

            {/* Mobile & Tablet Page Actions Sub-bar */}
            {pageActions && (
              <div className="mx-3 mt-2 flex flex-wrap items-center justify-start gap-2 rounded-xl glass-surface px-3 py-2 sm:justify-end xl:hidden">
                {pageActions}
              </div>
            )}

            {/* Main Route Viewport */}
            <main
              id="main-content"
              tabIndex={-1}
              className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-3 pb-8 pt-4 outline-none sm:px-4 lg:px-6"
            >
              <ResearchDisclaimerBanner compact />
              <ClinicalErrorBoundary>
                <Outlet />
              </ClinicalErrorBoundary>
            </main>
          </div>
        </div>

        <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {liveAnnouncement}
        </div>
      </PageActionsContext.Provider>
    </TooltipProvider>
  );
}
