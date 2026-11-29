import { toast as sonnerToast } from 'sonner';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ThemePreference } from '@/config/theme';
import { soundEngine } from '@/lib/soundEngine';
import type { AppNotification, ToastMessage } from '@/types/clinical';
import { ROLE_PERMISSION_MATRIX, type SimulatedSession, type UserRole } from '@/types/roles';

export interface EcgDisplaySettings {
  paperSpeedMmPerSec: 25 | 50;
  gainMmPerMv: 5 | 10 | 20;
  notchHz: 50 | 60;
  gridStyle: 'clinical-slate' | 'classic-pink';
}

export type DataFixtureMode = 'demo' | 'worst' | 'empty';

interface AppStoreState {
  theme: ThemePreference;
  sidebarCollapsed: boolean;
  compactTables: boolean;
  units: 'conventional' | 'si';
  ecgDefaults: EcgDisplaySettings;
  mockLatencyMs: number;
  apiBaseUrlPreview: string;
  activePatientId: string;
  soundEnabled: boolean;
  soundVolume: number;
  session: SimulatedSession;
  notifications: AppNotification[];
  toasts: ToastMessage[];
  liveAnnouncement: string;

  announceLive: (message: string) => void;
  switchSimulatedRole: (role: UserRole, displayName?: string) => void;
  signOutSimulated: () => void;
  setTheme: (theme: ThemePreference) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setCompactTables: (compact: boolean) => void;
  setUnits: (units: 'conventional' | 'si') => void;
  updateEcgDefaults: (patch: Partial<EcgDisplaySettings>) => void;
  setMockLatencyMs: (ms: number) => void;
  setApiBaseUrlPreview: (url: string) => void;
  setActivePatientId: (id: string) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setSoundVolume: (volume: number) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  resetPreferences: () => void;
}

const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    title: 'Acute Anterior STEMI Pattern Flagged',
    description: 'Subject CS-PT-1043 simulated 12-lead ECG flagged MI (0.91) across V1–V4.',
    severity: 'critical',
    timestamp: '4m ago',
    read: false,
    route: '/ecg-studio?preset=ecg-ant-stemi',
  },
  {
    id: 'notif-2',
    title: 'Calibration Audit Passed (Stage 2 Fixture)',
    description: 'Track A XGBoost Risk benchmark ECE verified at 0.024 on holdout curve.',
    severity: 'success',
    timestamp: '28m ago',
    read: false,
    route: '/ai-intelligence',
  },
  {
    id: 'notif-3',
    title: 'BioLINCC Teaching Dataset Guardrail',
    description: 'Reminder: BioLINCC FHS teaching extracts prohibit formal research publication.',
    severity: 'warning',
    timestamp: '2h ago',
    read: true,
    route: '/research',
  },
];

const DEFAULT_PREFERENCES = {
  theme: 'dark' as ThemePreference,
  sidebarCollapsed: false,
  compactTables: false,
  units: 'conventional' as const,
  ecgDefaults: {
    paperSpeedMmPerSec: 25 as const,
    gainMmPerMv: 10 as const,
    notchHz: 60 as const,
    gridStyle: 'clinical-slate' as const,
  },
  mockLatencyMs: 180,
  apiBaseUrlPreview: 'http://localhost:8000/api/v1',
  activePatientId: 'pt-1042',
  soundEnabled: true,
  soundVolume: 0.65,
  session: {
    role: 'researcher' as UserRole,
    displayName: 'Dr. E. Vance',
    email: 'evance.demo@cardiosentinel.local',
    isAuthenticated: true,
    lastSwitchedAtIso: '2026-11-26T09:00:00Z',
  } satisfies SimulatedSession,
};

export const useAppStore = create<AppStoreState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_PREFERENCES,
      notifications: INITIAL_NOTIFICATIONS,
      toasts: [],
      liveAnnouncement: '',

      announceLive: (message) => set({ liveAnnouncement: message }),

      switchSimulatedRole: (role, displayName) => {
        const spec = ROLE_PERMISSION_MATRIX[role];
        const resolvedName = displayName?.trim() || spec.personaName;
        set({
          session: {
            role,
            displayName: resolvedName,
            email: `${role}.demo@cardiosentinel.local`,
            isAuthenticated: true,
            lastSwitchedAtIso: new Date().toISOString(),
          },
          liveAnnouncement: `Switched simulated role to ${spec.label} (${resolvedName}).`,
        });
      },
      signOutSimulated: () =>
        set((s) => ({
          session: { ...s.session, isAuthenticated: false },
        })),

      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setCompactTables: (compactTables) => set({ compactTables }),
      setUnits: (units) => set({ units }),
      updateEcgDefaults: (patch) =>
        set((s) => ({ ecgDefaults: { ...s.ecgDefaults, ...patch } })),
      setMockLatencyMs: (mockLatencyMs) => set({ mockLatencyMs }),
      setApiBaseUrlPreview: (apiBaseUrlPreview) => set({ apiBaseUrlPreview }),
      setActivePatientId: (activePatientId) => set({ activePatientId }),

      setSoundEnabled: (soundEnabled) => {
        soundEngine.setConfig(soundEnabled, get().soundVolume);
        set({ soundEnabled });
      },
      setSoundVolume: (soundVolume) => {
        soundEngine.setConfig(get().soundEnabled, soundVolume);
        set({ soundVolume });
      },

      markNotificationRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),
      markAllNotificationsRead: () =>
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
        })),

      pushToast: (toast) => {
        set({
          liveAnnouncement: toast.description
            ? `${toast.title}: ${toast.description}`
            : toast.title,
        });
        if (toast.variant === 'success') {
          soundEngine.playSuccess();
          sonnerToast.success(toast.title, { description: toast.description });
        } else if (toast.variant === 'destructive') {
          soundEngine.playAlert();
          sonnerToast.error(toast.title, { description: toast.description });
        } else if (toast.variant === 'warning') {
          soundEngine.playAlert();
          sonnerToast.warning(toast.title, { description: toast.description });
        } else {
          soundEngine.playSelect();
          sonnerToast(toast.title, { description: toast.description });
        }
      },
      dismissToast: (id) => {
        sonnerToast.dismiss(id);
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      },

      resetPreferences: () => {
        soundEngine.setConfig(DEFAULT_PREFERENCES.soundEnabled, DEFAULT_PREFERENCES.soundVolume);
        set({ ...DEFAULT_PREFERENCES });
      },
    }),
    {
      name: 'cardiosentinel-settings',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        compactTables: state.compactTables,
        units: state.units,
        ecgDefaults: state.ecgDefaults,
        mockLatencyMs: state.mockLatencyMs,
        apiBaseUrlPreview: state.apiBaseUrlPreview,
        activePatientId: state.activePatientId,
        soundEnabled: state.soundEnabled,
        soundVolume: state.soundVolume,
        session: state.session,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          soundEngine.setConfig(state.soundEnabled, state.soundVolume);
        }
      },
    },
  ),
);
