import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { Drawer } from 'vaul';
import { RiskTierBadge } from '@/components/common/ClinicalStates';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/controls';
import { Input, Label } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { soundEngine } from '@/lib/soundEngine';
import { classifyRiskTier, computeFraminghamLikeRisk, formatPercent } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import type { AssessmentActivityRecord } from '@/types/clinical';

interface QuickAssessmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRecordCreated: (record: AssessmentActivityRecord) => void;
}

export function QuickAssessmentDialog({
  open,
  onOpenChange,
  onRecordCreated,
}: QuickAssessmentDialogProps) {
  const navigate = useNavigate();
  const pushToast = useAppStore((s) => s.pushToast);

  const [subjectCode, setSubjectCode] = useState('CS-PT-DEMO-99');
  const [age, setAge] = useState(56);
  const [sex, setSex] = useState<'male' | 'female'>('male');
  const [sbp, setSbp] = useState(144);
  const [dbp, setDbp] = useState(88);
  const [chol, setChol] = useState(228);
  const [hdl, setHdl] = useState(42);
  const [isSmoker, setIsSmoker] = useState(false);
  const [hasDiabetes, setHasDiabetes] = useState(false);

  const bpError = sbp <= dbp ? 'Systolic BP must exceed Diastolic BP.' : null;

  const predictedRisk = useMemo(
    () =>
      computeFraminghamLikeRisk({
        ageYears: age,
        biologicalSex: sex,
        totalCholMgDl: chol,
        hdlCholMgDl: hdl,
        systolicBp: sbp,
        onBpMeds: sbp >= 140,
        isSmoker,
        hasDiabetes,
      }),
    [age, sex, chol, hdl, sbp, isSmoker, hasDiabetes],
  );
  const tier = classifyRiskTier(predictedRisk);

  const handleSaveAndLog = () => {
    if (bpError) {
      soundEngine.playAlert();
      pushToast({ title: 'Validation Error', description: bpError, variant: 'destructive' });
      return;
    }

    const newRec: AssessmentActivityRecord = {
      id: `act-quick-${Date.now()}`,
      patientId: 'pt-1042',
      subjectCode,
      sourceCohort: 'Framingham-Sim',
      modality: 'risk',
      assessmentType: '10-Yr CHD Risk',
      dateIso: new Date().toISOString(),
      status: tier === 'high' ? 'Flagged Review' : 'Completed',
      riskTier: tier,
      riskProbability: predictedRisk,
      notes: `Quick dashboard demonstration run: ${age}y ${sex}, BP ${sbp}/${dbp}, TC ${chol}.`,
    };
    onRecordCreated(newRec);
    onOpenChange(false);
    if (tier === 'high') {
      soundEngine.playAlert();
    } else {
      soundEngine.playSuccess();
    }
    pushToast({
      title: `Quick Assessment Logged (${subjectCode})`,
      description: `Simulated 10-Yr CHD risk: ${formatPercent(predictedRisk)} (${tier.toUpperCase()}).`,
      variant: 'success',
    });
  };

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[4px]" />
        <Drawer.Content
          aria-describedby="qa-drawer-desc"
          className="glass-popover fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] w-full max-w-xl flex-col rounded-t-3xl border-b-0 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl outline-none"
        >
          <Drawer.Handle className="mx-auto mb-3.5 h-1.5 w-12 shrink-0 rounded-full bg-border-strong" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <Drawer.Title className="flex flex-wrap items-center gap-2 font-[family-name:var(--font-display)] text-base font-semibold text-foreground">
                <Sparkles className="h-4 w-4 text-primary" />
                Quick Synthetic Risk Assessment
                <Badge variant="outline" className="font-mono-tabular text-[10px]">
                  DEMO MODE
                </Badge>
              </Drawer.Title>
              <Drawer.Description
                id="qa-drawer-desc"
                className="mt-1 text-xs leading-relaxed text-muted-foreground"
              >
                Rapidly score a synthetic subject and log to the live dashboard stream, or open the full intake workflow.
              </Drawer.Description>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close quick assessment sheet"
              className="glass-pill cs-press inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-4 overflow-y-auto pr-0.5">
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="qa-code">Demo Subject ID</Label>
                <Input
                  id="qa-code"
                  value={subjectCode}
                  onChange={(e) => setSubjectCode(e.target.value)}
                  className="h-9 font-mono-tabular text-base sm:h-8 sm:text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label>Biological Sex</Label>
                <Select
                  value={sex}
                  onValueChange={(v) => {
                    soundEngine.playSelect();
                    setSex(v as 'male' | 'female');
                  }}
                >
                  <SelectTrigger className="h-9 text-base sm:h-8 sm:text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="qa-age">Age (yrs)</Label>
                <Input
                  id="qa-age"
                  type="number"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value) || 40)}
                  className="h-9 font-mono-tabular text-base sm:h-8 sm:text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="qa-chol">Total Chol / HDL (mg/dL)</Label>
                <div className="flex gap-1.5">
                  <Input
                    id="qa-chol"
                    type="number"
                    value={chol}
                    onChange={(e) => setChol(Number(e.target.value) || 180)}
                    className="h-9 font-mono-tabular text-base sm:h-8 sm:text-xs"
                  />
                  <Input
                    aria-label="HDL Cholesterol"
                    type="number"
                    value={hdl}
                    onChange={(e) => setHdl(Number(e.target.value) || 45)}
                    className="h-9 w-24 font-mono-tabular text-base sm:h-8 sm:w-20 sm:text-xs"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="qa-sbp">Systolic BP (mmHg)</Label>
                <Input
                  id="qa-sbp"
                  type="number"
                  value={sbp}
                  onChange={(e) => setSbp(Number(e.target.value) || 120)}
                  className="h-9 font-mono-tabular text-base sm:h-8 sm:text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="qa-dbp">Diastolic BP (mmHg)</Label>
                <Input
                  id="qa-dbp"
                  type="number"
                  value={dbp}
                  onChange={(e) => setDbp(Number(e.target.value) || 80)}
                  className="h-9 font-mono-tabular text-base sm:h-8 sm:text-xs"
                />
              </div>
            </div>

            {bpError && (
              <p className="text-xs font-medium text-risk-high">{bpError}</p>
            )}

            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/50 p-2.5">
                <span>Current Smoker</span>
                <Switch checked={isSmoker} onCheckedChange={setIsSmoker} />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/50 p-2.5">
                <span>Diabetes Mellitus</span>
                <Switch checked={hasDiabetes} onCheckedChange={setHasDiabetes} />
              </div>
            </div>

            <div className="glass-pill flex items-center justify-between rounded-xl p-3.5">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Live Simulated 10-Yr Risk
                </span>
                <p className="font-mono-tabular text-2xl font-bold text-foreground">
                  <NumberFlow
                    value={Number((predictedRisk * 100).toFixed(1))}
                    format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
                    suffix="%"
                  />
                </p>
              </div>
              <RiskTierBadge tier={tier} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  navigate('/assessments/new');
                }}
              >
                Full Intake Form
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSaveAndLog} disabled={Boolean(bpError)}>
                  Log Demo Assessment
                </Button>
              </div>
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
