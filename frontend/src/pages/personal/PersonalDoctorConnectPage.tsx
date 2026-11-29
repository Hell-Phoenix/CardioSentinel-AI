import { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  Eye,
  History,
  ShieldCheck,
  ShieldOff,
  Share2,
  Stethoscope,
} from 'lucide-react';
import { PageTransition } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { soundEngine } from '@/lib/soundEngine';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { usePersonalHealthStore } from '@/stores/usePersonalHealthStore';
import type { DoctorShareGrant, SharePermissionDuration } from '@/types/personal';

type ScopeKey = DoctorShareGrant['includedScopes'][number];

const SCOPE_OPTIONS: Array<{ id: ScopeKey; label: string; description: string }> = [
  {
    id: 'risk_summary',
    label: 'My Heart Guided Risk Summary',
    description: 'Latest educational reflection, contributing factors & completeness score.',
  },
  {
    id: 'bp_hr_trends',
    label: 'Blood Pressure & Pulse Trends',
    description: 'Timestamped home readings logged in Health Tracker.',
  },
  {
    id: 'ecg_checks',
    label: 'Personal ECG Recording Summaries',
    description: 'Wearable strip heart rates, rhythm labels & signal quality notes.',
  },
  {
    id: 'lifestyle_sleep',
    label: 'Sleep & Physical Activity Logs',
    description: 'Weekly exercise minutes and sleep consistency summaries.',
  },
  {
    id: 'health_history',
    label: 'Onboarding Background & Factors',
    description: 'Age, medications, smoking history, and optional family context.',
  },
];

export function PersonalDoctorConnectPage() {
  const pushToast = useAppStore((s) => s.pushToast);

  const profile = usePersonalHealthStore((s) => s.profile);
  const trackerEntries = usePersonalHealthStore((s) => s.trackerEntries);
  const assessments = usePersonalHealthStore((s) => s.assessments);
  const ecgRecordings = usePersonalHealthStore((s) => s.ecgRecordings);
  const doctorShares = usePersonalHealthStore((s) => s.doctorShares);
  const shareAudit = usePersonalHealthStore((s) => s.shareAudit);
  const grantDoctorShare = usePersonalHealthStore((s) => s.grantDoctorShare);
  const revokeDoctorShare = usePersonalHealthStore((s) => s.revokeDoctorShare);

  const [clinicianName, setClinicianName] = useState('Dr. David Patel, MD');
  const [clinicLabel, setClinicLabel] = useState('Bayfront Preventive Cardiology (Demo)');
  const [visitPurpose, setVisitPurpose] = useState('Routine Preventive Wellness Review');
  const [durationType, setDurationType] = useState<SharePermissionDuration>('30_days');
  const [selectedScopes, setSelectedScopes] = useState<ScopeKey[]>([
    'risk_summary',
    'bp_hr_trends',
    'ecg_checks',
  ]);
  const [previewOpen, setPreviewOpen] = useState(false);

  const toggleScope = (id: ScopeKey) => {
    soundEngine.playSelect();
    setSelectedScopes((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  const assembledReport = useMemo(() => {
    const bpLogs = trackerEntries.filter((e) => e.metric === 'blood_pressure');
    const avgSbp =
      bpLogs.length > 0
        ? Math.round(bpLogs.reduce((acc, e) => acc + (e.systolicBp ?? 0), 0) / bpLogs.length)
        : null;
    const avgDbp =
      bpLogs.length > 0
        ? Math.round(bpLogs.reduce((acc, e) => acc + (e.diastolicBp ?? 0), 0) / bpLogs.length)
        : null;

    return {
      generatedAtIso: new Date().toISOString(),
      simulationNotice:
        'LOCAL BROWSER VISIT PREPARATION REPORT — SYNTHETIC DEMO DATA (NO SERVER TRANSMISSION)',
      memberDisplayName: profile.displayName,
      intendedClinician: clinicianName,
      clinic: clinicLabel,
      visitPurpose,
      selectedSections: {
        riskSummary: selectedScopes.includes('risk_summary') ? assessments[0] ?? null : 'Not Shared',
        bloodPressureSummary: selectedScopes.includes('bp_hr_trends')
          ? { readingsCount: bpLogs.length, averageSbpMmHg: avgSbp, averageDbpMmHg: avgDbp }
          : 'Not Shared',
        recentEcgSummary: selectedScopes.includes('ecg_checks')
          ? ecgRecordings.slice(0, 2).map((r) => ({
              title: r.title,
              hrBpm: r.heartRateBpm,
              quality: r.signalQuality,
              summary: r.summaryClassification,
            }))
          : 'Not Shared',
        lifestyle: selectedScopes.includes('lifestyle_sleep')
          ? { weeklyExerciseMins: profile.weeklyExerciseMins, avgSleepHours: profile.avgSleepHours }
          : 'Not Shared',
        history: selectedScopes.includes('health_history')
          ? {
              ageYears: profile.ageYears,
              onBpMeds: profile.onBpMeds,
              hasDiabetes: profile.hasDiabetes,
              smokingStatus: profile.smokingStatus,
            }
          : 'Not Shared',
      },
    };
  }, [profile, clinicianName, clinicLabel, visitPurpose, selectedScopes, trackerEntries, assessments, ecgRecordings]);

  const handleDownloadReport = () => {
    const blob = new Blob([JSON.stringify(assembledReport, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CardioSentinel-Personal-Visit-Summary.json`;
    a.click();
    URL.revokeObjectURL(url);
    soundEngine.playSuccess();
    pushToast({
      title: 'Visit Prep Report Downloaded',
      description: 'Saved structured JSON health summary locally.',
      variant: 'success',
    });
  };

  const handleGrantShare = (e: React.FormEvent) => {
    e.preventDefault();
    if (clinicianName.trim().length < 2) {
      soundEngine.playAlert();
      return;
    }
    if (selectedScopes.length === 0) {
      soundEngine.playAlert();
      pushToast({
        title: 'Select at Least One Record Section',
        description: 'Choose which specific records you consent to include.',
        variant: 'destructive',
      });
      return;
    }
    const created = grantDoctorShare({
      clinicianName: clinicianName.trim(),
      clinicLabel: clinicLabel.trim() || 'Independent Clinic (Demo)',
      visitPurpose: visitPurpose.trim() || 'Health Checkup',
      includedScopes: selectedScopes,
      durationType,
    });
    soundEngine.playSuccess();
    pushToast({
      title: 'Doctor Connect Access Granted (Local Demo)',
      description: `Created temporary pass ${created.accessCode} for ${created.clinicianName}.`,
      variant: 'success',
    });
  };

  const activeGrants = doctorShares.filter((g) => g.status === 'active');
  const pastGrants = doctorShares.filter((g) => g.status !== 'active');

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
              Doctor Connect &amp; Visit Prep
            </h1>
            <Badge className="personal-heart-pill text-[10px]">
              LOCAL PERMISSION SIMULATOR
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Choose exactly which health records to bundle for an appointment, set time-limited or ongoing access, and revoke permissions anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              soundEngine.playSelect();
              setPreviewOpen(true);
            }}
          >
            <Eye className="h-3.5 w-3.5" />
            Preview Summary
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownloadReport}>
            <Download className="h-3.5 w-3.5" />
            Download Report
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Prepare & Grant Access Form */}
        <Card className="personal-sanctuary-card lg:col-span-6">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Share2 className="h-4 w-4 text-primary" />
              Prepare a Shared Health Report
            </CardTitle>
            <CardDescription>
              Simulated locally on this device—nothing is transmitted over a network.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGrantShare} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="dc-doc">Clinician Name (Synthetic)</Label>
                  <Input
                    id="dc-doc"
                    value={clinicianName}
                    onChange={(e) => setClinicianName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="dc-clinic">Practice / Clinic</Label>
                  <Input
                    id="dc-clinic"
                    value={clinicLabel}
                    onChange={(e) => setClinicLabel(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="dc-purpose">Visit Reason</Label>
                  <Input
                    id="dc-purpose"
                    value={visitPurpose}
                    onChange={(e) => setVisitPurpose(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Permission Duration</Label>
                  <Select
                    value={durationType}
                    onValueChange={(v) => {
                      soundEngine.playSelect();
                      setDurationType(v as SharePermissionDuration);
                    }}
                  >
                    <SelectTrigger aria-label="Share access duration">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7_days">Temporary — 7 Days</SelectItem>
                      <SelectItem value="30_days">Temporary — 30 Days</SelectItem>
                      <SelectItem value="ongoing">Ongoing Until Revoked</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Select Records You Consent to Include</Label>
                <div className="space-y-2">
                  {SCOPE_OPTIONS.map((scope) => {
                    const checked = selectedScopes.includes(scope.id);
                    return (
                      <button
                        key={scope.id}
                        type="button"
                        onClick={() => toggleScope(scope.id)}
                        className={cn(
                          'cs-press flex w-full cursor-pointer items-start justify-between gap-3 rounded-2xl border p-3 text-left transition-colors',
                          checked
                            ? 'border-primary bg-primary/10'
                            : 'border-border bg-surface-elevated/45 hover:border-border-strong',
                        )}
                      >
                        <div>
                          <p className="text-xs font-semibold text-foreground">{scope.label}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">{scope.description}</p>
                        </div>
                        <span
                          className={cn(
                            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                            checked
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-border-strong bg-background',
                          )}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button type="submit" className="w-full">
                <ShieldCheck className="h-4 w-4" />
                Grant Simulated Clinician Access ({selectedScopes.length} Selected)
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right: Active Permissions & Audit Log */}
        <div className="space-y-4 lg:col-span-6">
          <SpatialGlassCard specularTone="teal" className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Stethoscope className="h-4 w-4 text-primary" />
                Active Access Permissions ({activeGrants.length})
              </h2>
              <Badge variant="outline" className="text-[10px]">
                Revoke Anytime
              </Badge>
            </div>

            <div className="mt-3 space-y-2.5">
              {activeGrants.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  No active clinician permissions right now. Your personal records remain private on this browser.
                </p>
              ) : (
                activeGrants.map((grant) => (
                  <div
                    key={grant.id}
                    className="rounded-2xl border border-border bg-surface-elevated/55 p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-foreground">{grant.clinicianName}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {grant.clinicLabel} • {grant.visitPurpose}
                        </p>
                      </div>
                      <Badge variant="low" className="font-mono-tabular text-[10px]">
                        Code: {grant.accessCode}
                      </Badge>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {grant.includedScopes.map((sc) => (
                        <Badge key={sc} variant="outline" className="text-[10px]">
                          {SCOPE_OPTIONS.find((o) => o.id === sc)?.label ?? sc}
                        </Badge>
                      ))}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                      <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {grant.expiresAtIso
                          ? `Expires ${new Date(grant.expiresAtIso).toLocaleDateString()}`
                          : 'Ongoing until you revoke'}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs text-risk-high hover:text-risk-high"
                        onClick={() => {
                          soundEngine.playSelect();
                          revokeDoctorShare(grant.id);
                          pushToast({
                            title: 'Access Permission Revoked',
                            description: `Revoked ${grant.accessCode} for ${grant.clinicianName}.`,
                            variant: 'default',
                          });
                        }}
                      >
                        <ShieldOff className="h-3 w-3" />
                        Revoke Access
                      </Button>
                    </div>
                  </div>
                ))
              )}

              {pastGrants.length > 0 && (
                <div className="pt-2">
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Revoked / Closed ({pastGrants.length})
                  </p>
                  {pastGrants.map((g) => (
                    <div
                      key={g.id}
                      className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/30 px-3 py-2 text-xs text-muted-foreground"
                    >
                      <span>{g.clinicianName} ({g.accessCode})</span>
                      <Badge variant="outline" className="text-[10px]">
                        Revoked
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </SpatialGlassCard>

          <Card className="personal-sanctuary-card">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <History className="h-4 w-4 text-primary" />
                Sharing &amp; Permission History
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {shareAudit.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-border bg-surface-elevated/40 p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{ev.clinicianName}</span>
                    <span className="font-mono-tabular text-[10px] text-muted-foreground">
                      {new Date(ev.timestampIso).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{ev.detail}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Report Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-h-[82dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Personal Visit Summary Preview</DialogTitle>
            <DialogDescription>
              Exactly what will be exported locally or included under your chosen clinician permissions.
            </DialogDescription>
          </DialogHeader>
          <pre className="max-h-[45dvh] overflow-auto rounded-xl border border-border bg-surface-elevated/70 p-3 font-mono-tabular text-[11px] text-foreground">
            {JSON.stringify(assembledReport, null, 2)}
          </pre>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPreviewOpen(false)}>
              Close
            </Button>
            <Button onClick={handleDownloadReport}>
              <Download className="h-3.5 w-3.5" />
              Download JSON Summary
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </PageTransition>
  );
}
