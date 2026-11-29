import { Activity, HeartPulse, ShieldAlert, Siren, Waves } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const FOUR_MODALITIES = [
  {
    title: 'Long-Term Cardiovascular Risk',
    icon: HeartPulse,
    toneClass: 'text-primary',
    body: 'Statistical multi-year estimate across broad populations (e.g., 10-year CHD outlook). It reflects long-horizon probabilities, never a countdown or acute emergency test.',
  },
  {
    title: 'ECG Abnormality Detection',
    icon: Waves,
    toneClass: 'text-telemetry-cyan',
    body: 'Looks for electrical wave shape or timing changes (like wider QRS intervals). Motion artifacts or finger movement can trigger false distortion flags.',
  },
  {
    title: 'Arrhythmia Classification',
    icon: Activity,
    toneClass: 'text-risk-borderline',
    body: 'Focuses on heartbeat timing regularity—such as steady sinus rhythm, fast/slow rate, or occasional premature extra beats across short intervals.',
  },
  {
    title: 'Myocardial Infarction (Where Supported)',
    icon: ShieldAlert,
    toneClass: 'text-risk-high',
    body: 'Acute heart attack (MI) patterns require diagnostic 12-lead ECG morphology and clinical troponin evaluation. Consumer 1-lead strips CANNOT rule out or diagnose MI.',
  },
];

export function IndividualSafetyMatrixCard() {
  return (
    <Card className="personal-sanctuary-card">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <ShieldAlert className="h-4 w-4 text-primary" />
          What Each Cardiovascular Check Means — Scientific &amp; Medical Boundaries
        </CardTitle>
        <CardDescription>
          Understanding differences between long-term risk estimates, rhythm checks, and acute emergency diagnosis.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {FOUR_MODALITIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-border bg-surface-elevated/45 p-3 text-xs"
              >
                <div className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${item.toneClass}`} />
                  <span>{item.title}</span>
                </div>
                <p className="mt-1 leading-relaxed text-muted-foreground">{item.body}</p>
              </div>
            );
          })}
        </div>

        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-risk-high/45 bg-risk-high/10 p-3.5 text-xs text-foreground"
        >
          <Siren className="mt-0.5 h-4 w-4 shrink-0 text-risk-high" />
          <div className="space-y-1">
            <p className="font-semibold text-risk-high">
              Emergency Warning: Neither a normal ECG strip nor a low risk score rules out a heart attack
            </p>
            <p className="leading-relaxed text-muted-foreground">
              Seek emergency medical services (e.g., dial 911 / local emergency number) immediately if you or someone else experiences chest pressure, squeezing pain, pain radiating to arm/neck/jaw, sudden shortness of breath, dizziness, or cold sweats.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
