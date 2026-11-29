import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Heart,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
  UserCheck,
  X,
} from 'lucide-react';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { soundEngine } from '@/lib/soundEngine';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { ROLE_PERMISSION_MATRIX, type UserRole } from '@/types/roles';

const ROLE_ORDER: UserRole[] = ['individual', 'clinician', 'researcher', 'administrator'];

export function AccessPortalPage() {
  const navigate = useNavigate();
  const session = useAppStore((s) => s.session);
  const switchSimulatedRole = useAppStore((s) => s.switchSimulatedRole);
  const pushToast = useAppStore((s) => s.pushToast);

  const [selectedRole, setSelectedRole] = useState<UserRole>(session.role);
  const [customDisplayName, setCustomDisplayName] = useState(
    ROLE_PERMISSION_MATRIX[session.role].personaName,
  );

  const selectedSpec = ROLE_PERMISSION_MATRIX[selectedRole];

  const handleSelectCard = (role: UserRole) => {
    soundEngine.playSelect();
    setSelectedRole(role);
    setCustomDisplayName(ROLE_PERMISSION_MATRIX[role].personaName);
  };

  const handleLaunchRole = (targetRoute?: string) => {
    const cleanName = customDisplayName.trim() || selectedSpec.personaName;
    switchSimulatedRole(selectedRole, cleanName);
    soundEngine.playSuccess();
    pushToast({
      title: `Simulated Role Active: ${selectedSpec.label}`,
      description: `Signed in locally as ${cleanName}. RBAC isolation & navigation updated.`,
      variant: 'success',
    });
    navigate(targetRoute ?? selectedSpec.homeRoute);
  };

  const iconForRole = (r: UserRole) => {
    switch (r) {
      case 'individual':
        return Heart;
      case 'clinician':
        return Stethoscope;
      case 'researcher':
        return SlidersHorizontal;
      case 'administrator':
        return ShieldCheck;
    }
  };

  const liveAnnouncement = useAppStore((s) => s.liveAnnouncement);

  return (
    <PageTransition className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="telemetry" className="font-mono-tabular text-[10px]">
              <Lock className="mr-1 h-3 w-3" />
              STAGE 2 SIMULATED RBAC &amp; PORTAL ACCESS
            </Badge>
            <Badge variant="outline" className="font-mono-tabular text-[10px]">
              Current: {ROLE_PERMISSION_MATRIX[session.role].label} ({session.displayName})
            </Badge>
          </div>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight sm:text-3xl">
            Choose Your CardioSentinel Experience &amp; Simulated Role
          </h1>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Evaluate how one unified platform separates Personal Health Sanctuary workflows from Clinical &amp; Research workspaces using strict role isolation and explicit revocable patient consent.
          </p>
        </div>
      </div>

      {/* Role Persona Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {ROLE_ORDER.map((r) => {
          const spec = ROLE_PERMISSION_MATRIX[r];
          const Icon = iconForRole(r);
          const active = selectedRole === r;
          const isCurrentSession = session.role === r && session.isAuthenticated;

          return (
            <button
              key={r}
              type="button"
              onClick={() => handleSelectCard(r)}
              className={cn(
                'cs-press flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition-colors',
                active
                  ? 'border-primary bg-primary/10 shadow-sm'
                  : 'glass-surface border-border hover:border-border-strong',
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="glass-pill flex h-8 w-8 items-center justify-center rounded-xl border border-border text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  {isCurrentSession && (
                    <Badge variant="low" className="text-[10px]">
                      Active
                    </Badge>
                  )}
                </div>
                <h2 className="mt-3 text-sm font-semibold text-foreground">{spec.label}</h2>
                <p className="text-[11px] font-medium text-primary">{spec.personaTitle}</p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {spec.description}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-border pt-2.5 text-[11px] font-mono-tabular text-muted-foreground">
                <span>Home: {spec.homeRoute}</span>
                {active && <Check className="h-3.5 w-3.5 text-primary" />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Launch Form + Explicit Permission Comparison Matrix */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <SpatialGlassCard specularTone="teal" className="p-5 lg:col-span-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <UserCheck className="h-4 w-4 text-primary" />
            Simulated Local Sign-In ({selectedSpec.label})
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Front-end prototype role switcher only (no backend password/JWT auth active in Stage 2).
          </p>

          <div className="mt-4 space-y-3">
            <div className="space-y-1">
              <Label htmlFor="sim-name">Simulated Display Name</Label>
              <Input
                id="sim-name"
                value={customDisplayName}
                onChange={(e) => setCustomDisplayName(e.target.value)}
              />
            </div>

            <div className="rounded-xl border border-border bg-surface-elevated/55 p-3 text-xs">
              <p className="font-semibold text-foreground">Assigned Portal &amp; Data Scope</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                {selectedRole === 'individual'
                  ? 'Enters the Personal Sanctuary Portal. Blocked from clinical cohort tables and ML research internals.'
                  : 'Enters the Clinical/Research Workspace. Unshared Personal Sanctuary logs remain strictly inaccessible unless shared via Doctor Connect.'}
              </p>
            </div>

            <Button onClick={() => handleLaunchRole()} className="w-full">
              Enter as {selectedSpec.label} ({selectedSpec.homeRoute})
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </SpatialGlassCard>

        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Role Capabilities &amp; Isolation Matrix</CardTitle>
            <CardDescription>
              Anticipates Stage 3 FastAPI RBAC + Consent Policy Enforcement (`USER_ROLES_AND_PERMISSIONS.md`).
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                  <th className="py-2 pr-3">Capability / Boundary</th>
                  {ROLE_ORDER.map((r) => (
                    <th key={r} className="py-2 px-2 text-center">
                      {ROLE_PERMISSION_MATRIX[r].shortLabel}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {[
                  {
                    label: 'Personal Sanctuary Portal (/personal/*)',
                    fn: (r: UserRole) => ROLE_PERMISSION_MATRIX[r].canAccessPersonalPortal,
                  },
                  {
                    label: 'Clinical Dashboard & Risk / ECG Studio',
                    fn: (r: UserRole) => ROLE_PERMISSION_MATRIX[r].canAccessClinicalWorkspace,
                  },
                  {
                    label: 'Register / Edit Clinical Patients',
                    fn: (r: UserRole) => ROLE_PERMISSION_MATRIX[r].canEditPatientCohort,
                  },
                  {
                    label: 'AI Model Benchmarks & Dataset Governance',
                    fn: (r: UserRole) => ROLE_PERMISSION_MATRIX[r].canInspectResearchBenchmarks,
                  },
                  {
                    label: 'Automatic Access to Unshared Personal Data',
                    fn: (r: UserRole) => ROLE_PERMISSION_MATRIX[r].autoAccessUnsharedPersonalRecords,
                  },
                ].map((row) => (
                  <tr key={row.label}>
                    <td className="py-2.5 pr-3 font-medium text-foreground">{row.label}</td>
                    {ROLE_ORDER.map((r) => {
                      const ok = row.fn(r);
                      return (
                        <td key={r} className="py-2.5 px-2 text-center">
                          {ok ? (
                            <Check className="mx-auto h-4 w-4 text-risk-low" />
                          ) : (
                            <X className="mx-auto h-4 w-4 text-muted-foreground/60" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
