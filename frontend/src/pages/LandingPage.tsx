import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Cpu,
  Database,
  HeartPulse,
  Lock,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { LeadMiniSparkline } from '@/components/charts/ClinicalCharts';
import { ResearchDisclaimerBanner } from '@/components/common/ClinicalStates';
import { PageTransition, StaggerContainer, StaggerItem } from '@/components/common/MotionPrimitives';
import { SpatialGlassCard } from '@/components/common/SpatialPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DATASET_AUDITS, ECG_PRESET_FIXTURES, generateSyntheticEcgSignals } from '@/data/mockData';
import { soundEngine } from '@/lib/soundEngine';
import { cn, computeFraminghamLikeRisk } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';

const HERO_PRESETS = [
  {
    id: 'low',
    label: 'Low Risk Baseline',
    age: 38,
    sex: 'female' as const,
    sbp: 114,
    chol: 174,
    hdl: 62,
    smoker: false,
    diabetes: false,
    ecgId: 'ecg-normal',
  },
  {
    id: 'mod',
    label: 'Metabolic Syndrome',
    age: 54,
    sex: 'male' as const,
    sbp: 138,
    chol: 224,
    hdl: 41,
    smoker: false,
    diabetes: true,
    ecgId: 'ecg-lbbb',
  },
  {
    id: 'high',
    label: 'Acute Coronary Risk',
    age: 64,
    sex: 'male' as const,
    sbp: 162,
    chol: 256,
    hdl: 36,
    smoker: true,
    diabetes: true,
    ecgId: 'ecg-ant-stemi',
  },
];

export function LandingPage() {
  const [presetId, setPresetId] = useState<'low' | 'mod' | 'high'>('high');
  const activePreset = HERO_PRESETS.find((p) => p.id === presetId) ?? HERO_PRESETS[2];
  const heroRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const consoleParallaxY = useTransform(scrollYProgress, [0, 1], ['translate3d(0, 0px, 0)', 'translate3d(0, -18px, 0)']);
  const headlineParallaxY = useTransform(scrollYProgress, [0, 1], ['translate3d(0, 0px, 0)', 'translate3d(0, 10px, 0)']);

  const simRisk = useMemo(
    () =>
      computeFraminghamLikeRisk({
        ageYears: activePreset.age,
        biologicalSex: activePreset.sex,
        totalCholMgDl: activePreset.chol,
        hdlCholMgDl: activePreset.hdl,
        systolicBp: activePreset.sbp,
        onBpMeds: activePreset.sbp >= 140,
        isSmoker: activePreset.smoker,
        hasDiabetes: activePreset.diabetes,
      }),
    [activePreset],
  );

  const previewSignal = useMemo(() => {
    const fixture =
      ECG_PRESET_FIXTURES.find((f) => f.id === activePreset.ecgId) ?? ECG_PRESET_FIXTURES[0];
    const leads = generateSyntheticEcgSignals(fixture, 3.2);
    const lead = leads.find((l) => l.leadName === 'V3') ?? leads[0];
    return { fixture, samples: lead.samplesMv };
  }, [activePreset.ecgId]);

  return (
    <PageTransition>
      <section
        ref={heroRef}
        className="mx-auto min-h-[calc(100svh-5.5rem)] max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14"
      >
        <ResearchDisclaimerBanner />

        <div className="mt-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <motion.div
            className="lg:col-span-7"
            style={prefersReduced ? undefined : { transform: headlineParallaxY }}
          >
            <Badge variant="telemetry" className="mb-4 font-mono-tabular">
              <Sparkles className="h-3 w-3" />
              Dual-Track Cardiovascular Research Platform
            </Badge>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
              Precision Risk Intelligence &amp; 12-Lead ECG Analysis
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              CardioSentinel AI unites calibrated epidemiological risk modeling with deep
              time-series ECG signal diagnostics—built on strict patient-disjoint evaluation,
              SHAP feature attributions, and 1D Grad-CAM lead explainability.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link
                  to="/personal"
                  onClick={() => useAppStore.getState().switchSimulatedRole('individual')}
                >
                  <HeartPulse className="h-4 w-4" />
                  Personal Health Portal
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link
                  to="/overview"
                  onClick={() => {
                    const st = useAppStore.getState();
                    if (st.session.role === 'individual') st.switchSimulatedRole('researcher');
                  }}
                >
                  <Stethoscope className="h-4 w-4 text-telemetry-cyan" />
                  Clinical &amp; Research Portal
                </Link>
              </Button>
              <Button asChild variant="ghost" size="lg">
                <Link to="/access">
                  <Lock className="h-4 w-4 text-primary" />
                  Demo Role Hub
                </Link>
              </Button>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-border pt-6">
              <div>
                <p className="font-mono-tabular text-xl font-semibold text-foreground">21,799</p>
                <p className="text-xs text-muted-foreground">PTB-XL 12-Lead ECGs</p>
              </div>
              <div>
                <p className="font-mono-tabular text-xl font-semibold text-foreground">0.929</p>
                <p className="text-xs text-muted-foreground">xresnet1d101 Macro-AUC Ref</p>
              </div>
              <div>
                <p className="font-mono-tabular text-xl font-semibold text-foreground">100%</p>
                <p className="text-xs text-muted-foreground">Patient-Disjoint Splits</p>
              </div>
            </div>
          </motion.div>

          {/* Interactive Live Preview Console */}
          <motion.div
            className="lg:col-span-5"
            style={prefersReduced ? undefined : { transform: consoleParallaxY }}
          >
            <SpatialGlassCard specularTone="cyan" soundOnHover className="border-border-strong">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm">Interactive Telemetry Preview</CardTitle>
                  <Badge variant="outline" className="font-mono-tabular text-[10px]">
                    STAGE 2 SIM
                  </Badge>
                </div>
                <CardDescription>
                  Switch clinical phenotypes to preview synchronized risk scoring and synthetic ECG trace behavior.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="glass-pill grid grid-cols-3 gap-1.5 rounded-xl p-1">
                  {HERO_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playSelect();
                        setPresetId(p.id as 'low' | 'mod' | 'high');
                      }}
                      className={cn(
                        'cursor-pointer rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors',
                        presetId === p.id
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {p.label.split(' ')[0]}
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border border-border bg-surface-elevated/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Simulated 10-Yr Risk</span>
                    <span className="font-mono-tabular text-lg font-semibold text-foreground">
                      <NumberFlow
                        value={Number((simRisk * 100).toFixed(1))}
                        format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
                        suffix="%"
                      />
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-background/70">
                    <div
                      className={cn(
                        'h-full rounded-full transition-[width,background-color] duration-300 ease-[var(--ease-out)]',
                        simRisk < 0.05
                          ? 'bg-risk-low'
                          : simRisk < 0.2
                            ? 'bg-risk-borderline'
                            : 'bg-risk-high',
                      )}
                      style={{ width: `${Math.min(100, simRisk * 220)}%` }}
                    />
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 font-mono-tabular text-[11px] text-muted-foreground">
                    <span>Age: {activePreset.age}y</span>
                    <span>SBP: {activePreset.sbp}</span>
                    <span>Chol: {activePreset.chol}</span>
                  </div>
                </div>

                {/* Solid dark/light high-contrast waveform well inside frosted shell */}
                <div className="ecg-paper-grid rounded-xl border border-border bg-[#070b15] p-3.5 text-slate-100">
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-100">{previewSignal.fixture.title}</span>
                    <span className="font-mono-tabular text-cyan-400">
                      <NumberFlow value={previewSignal.fixture.intervals.heartRateBpm} suffix=" BPM" />
                    </span>
                  </div>
                  <div className="text-cyan-400">
                    <LeadMiniSparkline samples={previewSignal.samples} height={48} />
                  </div>
                </div>
              </CardContent>
            </SpatialGlassCard>
          </motion.div>
        </div>

        {/* Unified Dual-Experience Entry Selector */}
        <section aria-label="Choose portal experience" className="mt-14 space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <Badge variant="outline" className="font-mono-tabular text-[10px]">
                <Lock className="mr-1 h-3 w-3 text-primary" />
                SIMULATED DEMONSTRATION AUTHENTICATION ONLY • NOT PRODUCTION SECURITY
              </Badge>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-semibold text-foreground sm:text-2xl">
                Two Purpose-Built Experiences in One Platform
              </h2>
            </div>
            <Link to="/access" className="text-xs font-medium text-primary hover:underline">
              Inspect All 4 Demo Roles &amp; Permissions &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Option 1: Personal Health Portal */}
            <SpatialGlassCard specularTone="rose" soundOnHover className="personal-sanctuary-card border-border-strong">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge className="personal-heart-pill text-[10px]">
                    INDIVIDUAL MEMBER • PERSONAL SANCTUARY
                  </Badge>
                  <span className="font-mono-tabular text-[10px] text-muted-foreground">
                    Demo: Maya Lin
                  </span>
                </div>
                <CardTitle className="mt-1.5 text-lg">Personal Health Portal</CardTitle>
                <CardDescription>
                  Designed for everyday people with zero medical background required. Gently track vitals &amp; habits, review plain-English heart risk factors, check wearable ECG rhythm patterns, and control exactly what doctors see.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="grid grid-cols-1 gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
                  <li>• 5-step guided personal onboarding</li>
                  <li>• BP, pulse, weight/BMI, glucose, sleep &amp; activity logs</li>
                  <li>• Plain-English &ldquo;My Heart&rdquo; term helpers</li>
                  <li>• Revocable Doctor Connect sharing consent</li>
                </ul>
                <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-3.5">
                  <Button asChild size="sm">
                    <Link
                      to="/personal"
                      onClick={() => useAppStore.getState().switchSimulatedRole('individual')}
                    >
                      Open Personal Health Portal
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link
                      to="/personal/onboarding"
                      onClick={() => useAppStore.getState().switchSimulatedRole('individual')}
                    >
                      Run Guided Setup
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </SpatialGlassCard>

            {/* Option 2: Clinical & Research Portal */}
            <SpatialGlassCard specularTone="cyan" soundOnHover className="border-border-strong">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="telemetry" className="font-mono-tabular text-[10px]">
                    CLINICIAN • RESEARCHER • ADMINISTRATOR
                  </Badge>
                  <span className="font-mono-tabular text-[10px] text-muted-foreground">
                    Role-Scoped RBAC
                  </span>
                </div>
                <CardTitle className="mt-1.5 text-lg">Clinical &amp; Research Portal</CardTitle>
                <CardDescription>
                  Precision medical workstation for clinicians, AI investigators, and governance teams. Analyze multi-lead ECGs with calipers &amp; 1D Grad-CAM, audit SHAP counterfactuals, and evaluate calibrated benchmark models.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="grid grid-cols-1 gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
                  <li>• De-identified cohorts &amp; consented share bridge</li>
                  <li>• 12-Lead WebGL ECG Studio &amp; Grad-CAM saliency</li>
                  <li>• Multi-endpoint XAI &amp; What-If simulations</li>
                  <li>• ROC, PR, Calibration, DCA &amp; Dataset governance</li>
                </ul>
                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3.5">
                  <Button asChild size="sm">
                    <Link
                      to="/overview"
                      onClick={() => useAppStore.getState().switchSimulatedRole('clinician')}
                    >
                      Enter as Clinician
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link
                      to="/overview"
                      onClick={() => useAppStore.getState().switchSimulatedRole('researcher')}
                    >
                      Enter as Researcher
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link
                      to="/ai-intelligence"
                      onClick={() => useAppStore.getState().switchSimulatedRole('administrator')}
                    >
                      Admin Demo
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </SpatialGlassCard>
          </div>
        </section>

        {/* Dual-Track Architecture Cards */}
        <StaggerContainer className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-2">
          <StaggerItem>
            <SpatialGlassCard specularTone="teal" soundOnHover className="h-full">
              <CardHeader>
                <div className="flex items-center gap-2 text-primary">
                  <HeartPulse className="h-4 w-4" />
                  <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider">
                    Track A • Clinical Epidemiology &amp; Tabular ML
                  </span>
                </div>
                <CardTitle className="mt-1">Long-Term Cardiovascular Risk Prediction</CardTitle>
                <CardDescription>
                  Combines calibrated gradient boosted risk estimators with deterministic Framingham &amp;
                  PREVENT-aligned clinical baselines, interactive counterfactual What-If sliders, and TreeSHAP
                  waterfall attributions.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <span className="text-xs text-muted-foreground">Framingham • CVD 70k • UCI CAD</span>
                <Button asChild variant="outline" size="sm">
                  <Link to="/risk-analysis">Explore Risk Engine</Link>
                </Button>
              </CardContent>
            </SpatialGlassCard>
          </StaggerItem>

          <StaggerItem>
            <SpatialGlassCard specularTone="cyan" soundOnHover className="h-full">
              <CardHeader>
                <div className="flex items-center gap-2 text-telemetry-cyan">
                  <Cpu className="h-4 w-4" />
                  <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider">
                    Track B • Biomedical Time-Series Deep Learning
                  </span>
                </div>
                <CardTitle className="mt-1">12-Lead &amp; Holter ECG Analysis Studio</CardTitle>
                <CardDescription>
                  High-density WebGL trace viewer calibrated to 25 mm/s and 10 mm/mV paper standards,
                  interactive calipers, diagnostic vs. monitoring bandpass filters, and 1D Grad-CAM
                  saliency overlays.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <span className="text-xs text-muted-foreground">PTB-XL 12-Lead • MIT-BIH AAMI EC57</span>
                <Button asChild variant="outline" size="sm">
                  <Link to="/ecg-studio">Open ECG Studio</Link>
                </Button>
              </CardContent>
            </SpatialGlassCard>
          </StaggerItem>
        </StaggerContainer>

        {/* Dataset Provenance Strip */}
        <SpatialGlassCard specularTone="neutral" className="mt-12 p-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-primary" />
              <h2 className="font-[family-name:var(--font-display)] text-sm font-semibold">
                Strict Dataset Task Separation &amp; Licensing Compliance
              </h2>
            </div>
            <Link to="/research" className="text-xs font-medium text-primary hover:underline">
              Full Provenance Matrix &rarr;
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {DATASET_AUDITS.map((ds) => (
              <div
                key={ds.id}
                className="rounded-xl border border-border bg-surface-elevated/55 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-foreground">{ds.name}</span>
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
                </div>
                <p className="mt-1 font-mono-tabular text-[11px] text-muted-foreground">{ds.scale}</p>
                <p className="mt-1.5 text-[11px] text-primary">{ds.license}</p>
              </div>
            ))}
          </div>
        </SpatialGlassCard>
      </section>
    </PageTransition>
  );
}
