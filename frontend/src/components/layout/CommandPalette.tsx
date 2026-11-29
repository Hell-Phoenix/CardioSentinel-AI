import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import {
  Activity,
  BookOpen,
  Cpu,
  FilePlus2,
  HeartPulse,
  LayoutDashboard,
  Search,
  Settings,
  Users,
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ECG_PRESET_FIXTURES } from '@/data/mockData';
import { soundEngine } from '@/lib/soundEngine';
import { useClinicalCohortStore } from '@/stores/useClinicalCohortStore';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ROUTE_COMMANDS = [
  { label: 'Overview Dashboard', path: '/overview', icon: LayoutDashboard },
  { label: 'Role & Access Selector Hub', path: '/access', icon: Users },
  { label: 'Personal Health Portal (Dashboard)', path: '/personal', icon: HeartPulse },
  { label: 'Personal Setup Onboarding', path: '/personal/onboarding', icon: Users },
  { label: 'My Heart — Personal Assessment', path: '/personal/my-heart', icon: HeartPulse },
  { label: 'Personal ECG Monitoring', path: '/personal/ecg', icon: Activity },
  { label: 'Personal Health Tracker', path: '/personal/tracker', icon: Activity },
  { label: 'My Health Journey Timeline', path: '/personal/journey', icon: BookOpen },
  { label: 'Personal Health Insights', path: '/personal/insights', icon: BookOpen },
  { label: 'Doctor Connect Sharing', path: '/personal/connect', icon: Users },
  { label: 'Patients Registry', path: '/patients', icon: Users },
  { label: 'Register New Synthetic Patient', path: '/patients/new', icon: FilePlus2 },
  { label: 'New Cardiovascular Assessment', path: '/assessments/new', icon: FilePlus2 },
  { label: 'Cardiovascular Risk Analysis', path: '/risk-analysis', icon: HeartPulse },
  { label: 'ECG Analysis Studio', path: '/ecg-studio', icon: Activity },
  { label: 'AI Intelligence & Benchmarks', path: '/ai-intelligence', icon: Cpu },
  { label: 'Research Center', path: '/research', icon: BookOpen },
  { label: 'Application Settings', path: '/settings', icon: Settings },
];

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate();
  const patients = useClinicalCohortStore((s) => s.patients);

  useEffect(() => {
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [onOpenChange]);

  const go = (to: string) => {
    soundEngine.playSelect();
    onOpenChange(false);
    navigate(to);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Keyboard shortcut palette opens instantaneously (noAnimation per STANDARDS.md) */}
      <DialogContent noAnimation className="overflow-hidden p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">Global Clinical Command Search</DialogTitle>
        <Command className="flex flex-col text-popover-foreground">
          <div className="flex items-center border-b border-border px-3.5">
            <Search className="mr-2.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <Command.Input
              placeholder="Search patients, ECG presets, models, or pages..."
              className="flex h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <Command.List className="max-h-[340px] overflow-y-auto p-2" style={{ overscrollBehavior: 'contain' }}>
            <Command.Empty className="py-8 text-center text-xs text-muted-foreground">
              No matching clinical records or modules found.
            </Command.Empty>

            <Command.Group
              heading="Workspace Pages"
              className="px-1.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              {ROUTE_COMMANDS.map((item) => {
                const Icon = item.icon;
                return (
                  <Command.Item
                    key={item.path}
                    value={`${item.label} ${item.path}`}
                    onSelect={() => go(item.path)}
                    className="mt-0.5 flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-foreground aria-selected:bg-surface-elevated"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>{item.label}</span>
                  </Command.Item>
                );
              })}
            </Command.Group>

            <Command.Group
              heading="Cohort Patients"
              className="mt-2 px-1.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              {patients.map((pt) => (
                <Command.Item
                  key={pt.id}
                  value={`${pt.subjectCode} ${pt.displayLabel} ${pt.sourceCohort} ${pt.latestEcgStatus}`}
                  onSelect={() => go(`/patients/${pt.id}`)}
                  className="mt-0.5 flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs text-foreground aria-selected:bg-surface-elevated"
                >
                  <span className="truncate font-mono-tabular font-medium">
                    {pt.subjectCode} <span className="font-sans font-normal text-muted-foreground">({pt.displayLabel})</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {pt.ageYears}y {pt.biologicalSex === 'male' ? 'M' : 'F'} • {pt.riskTier.toUpperCase()}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="ECG Studio Presets"
              className="mt-2 px-1.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              {ECG_PRESET_FIXTURES.map((ecg) => (
                <Command.Item
                  key={ecg.id}
                  value={`${ecg.title} ${ecg.datasetOrigin} ${ecg.primaryFlags.join(' ')}`}
                  onSelect={() => go(`/ecg-studio?preset=${ecg.id}`)}
                  className="mt-0.5 flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs text-foreground aria-selected:bg-surface-elevated"
                >
                  <span className="truncate">{ecg.title}</span>
                  <span className="shrink-0 font-mono-tabular text-[11px] text-telemetry-cyan">
                    {ecg.samplingRateHz} Hz
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
