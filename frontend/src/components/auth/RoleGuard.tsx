import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ShieldAlert, UserCheck } from 'lucide-react';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { soundEngine } from '@/lib/soundEngine';
import { useAppStore } from '@/stores/useAppStore';
import { ROLE_PERMISSION_MATRIX, type UserRole } from '@/types/roles';

interface RoleGuardProps {
  allowedRoles: UserRole[];
  moduleTitle: string;
  children: ReactNode;
}

export function RoleGuard({ allowedRoles, moduleTitle, children }: RoleGuardProps) {
  const navigate = useNavigate();
  const session = useAppStore((s) => s.session);
  const switchSimulatedRole = useAppStore((s) => s.switchSimulatedRole);

  if (session.isAuthenticated && allowedRoles.includes(session.role)) {
    return <>{children}</>;
  }

  const currentSpec = ROLE_PERMISSION_MATRIX[session.role];
  const recommendedRole = allowedRoles[0] ?? 'researcher';
  const recommendedSpec = ROLE_PERMISSION_MATRIX[recommendedRole];

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col py-8">
      <SpatialGlassCard specularTone="rose" className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="high" className="font-mono-tabular text-[10px]">
            <Lock className="mr-1 h-3 w-3" />
            ROLE SEPARATION BOUNDARY
          </Badge>
          <Badge variant="outline" className="font-mono-tabular text-[10px]">
            Active Role: {currentSpec.label}
          </Badge>
        </div>

        <h1 className="mt-3 flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-semibold text-foreground">
          <ShieldAlert className="h-5 w-5 text-risk-borderline" />
          Restricted Experience: {moduleTitle}
        </h1>

        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {!session.isAuthenticated
            ? 'Your simulated session is signed out. Select a simulated role to inspect this workspace.'
            : `Your current simulated account (${currentSpec.label}) is intentionally isolated from "${moduleTitle}" under CardioSentinel AI dual-experience privacy and role permissions.`}
        </p>

        <div className="mt-4 rounded-xl border border-border bg-surface-elevated/60 p-3.5 text-xs">
          <p className="font-semibold text-foreground">
            Authorized Role(s): {allowedRoles.map((r) => ROLE_PERMISSION_MATRIX[r].label).join(' • ')}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Clinicians and Researchers never automatically see private Personal Sanctuary entries; access occurs only through explicit Individual Consent in Doctor Connect.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <Button
            onClick={() => {
              soundEngine.playSelect();
              switchSimulatedRole(recommendedRole);
            }}
          >
            <UserCheck className="h-4 w-4" />
            Switch Simulated Role to {recommendedSpec.label}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              soundEngine.playSelect();
              navigate(currentSpec.homeRoute);
            }}
          >
            Return to {currentSpec.shortLabel} Home
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              soundEngine.playSelect();
              navigate('/access');
            }}
          >
            Open Access &amp; Role Hub
          </Button>
        </div>
      </SpatialGlassCard>
    </div>
  );
}
