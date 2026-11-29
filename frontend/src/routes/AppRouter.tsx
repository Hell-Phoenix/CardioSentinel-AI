import { Suspense, lazy, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { LoadingCardSkeleton } from '@/components/common/ClinicalStates';
import { ClinicalErrorBoundary } from '@/components/common/ErrorBoundary';
import { ClinicalShell } from '@/components/layout/ClinicalShell';
import { MarketingLayout } from '@/components/layout/MarketingLayout';
import { PersonalShell } from '@/components/layout/PersonalShell';

const LandingPage = lazy(() =>
  import('@/pages/LandingPage').then((m) => ({ default: m.LandingPage })),
);
const AccessPortalPage = lazy(() =>
  import('@/pages/AccessPortalPage').then((m) => ({ default: m.AccessPortalPage })),
);
const OverviewPage = lazy(() =>
  import('@/pages/OverviewPage').then((m) => ({ default: m.OverviewPage })),
);
const PatientsPage = lazy(() =>
  import('@/pages/PatientsPage').then((m) => ({ default: m.PatientsPage })),
);
const NewPatientPage = lazy(() =>
  import('@/pages/NewPatientPage').then((m) => ({ default: m.NewPatientPage })),
);
const PatientProfilePage = lazy(() =>
  import('@/pages/PatientProfilePage').then((m) => ({ default: m.PatientProfilePage })),
);
const NewAssessmentPage = lazy(() =>
  import('@/pages/NewAssessmentPage').then((m) => ({ default: m.NewAssessmentPage })),
);
const RiskAnalysisPage = lazy(() =>
  import('@/pages/RiskAnalysisPage').then((m) => ({ default: m.RiskAnalysisPage })),
);
const EcgStudioPage = lazy(() =>
  import('@/pages/EcgStudioPage').then((m) => ({ default: m.EcgStudioPage })),
);
const AiIntelligencePage = lazy(() =>
  import('@/pages/AiIntelligencePage').then((m) => ({ default: m.AiIntelligencePage })),
);
const ResearchCenterPage = lazy(() =>
  import('@/pages/ResearchCenterPage').then((m) => ({ default: m.ResearchCenterPage })),
);
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

const PersonalOnboardingPage = lazy(() =>
  import('@/pages/personal/PersonalOnboardingPage').then((m) => ({
    default: m.PersonalOnboardingPage,
  })),
);
const PersonalDashboardPage = lazy(() =>
  import('@/pages/personal/PersonalDashboardPage').then((m) => ({
    default: m.PersonalDashboardPage,
  })),
);
const PersonalMyHeartPage = lazy(() =>
  import('@/pages/personal/PersonalMyHeartPage').then((m) => ({
    default: m.PersonalMyHeartPage,
  })),
);
const PersonalEcgPage = lazy(() =>
  import('@/pages/personal/PersonalEcgPage').then((m) => ({
    default: m.PersonalEcgPage,
  })),
);
const PersonalTrackerPage = lazy(() =>
  import('@/pages/personal/PersonalTrackerPage').then((m) => ({
    default: m.PersonalTrackerPage,
  })),
);
const PersonalJourneyPage = lazy(() =>
  import('@/pages/personal/PersonalJourneyPage').then((m) => ({
    default: m.PersonalJourneyPage,
  })),
);
const PersonalInsightsPage = lazy(() =>
  import('@/pages/personal/PersonalInsightsPage').then((m) => ({
    default: m.PersonalInsightsPage,
  })),
);
const PersonalDoctorConnectPage = lazy(() =>
  import('@/pages/personal/PersonalDoctorConnectPage').then((m) => ({
    default: m.PersonalDoctorConnectPage,
  })),
);
const UnslopDemoPage = lazy(() =>
  import('@/prototypes/unslop-demo/UnslopDemoPage').then((m) => ({
    default: m.UnslopDemoPage,
  })),
);

function RouteLoadingFallback() {
  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 py-6">
      <LoadingCardSkeleton rows={5} />
    </div>
  );
}

function withRouteBoundary(routeLabel: string, element: ReactNode) {
  return (
    <ClinicalErrorBoundary routeLabel={routeLabel} resetKey={routeLabel}>
      {element}
    </ClinicalErrorBoundary>
  );
}

export function AppRouter() {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        <Route element={<MarketingLayout />}>
          <Route path="/" element={withRouteBoundary('Landing Page', <LandingPage />)} />
          <Route path="/access" element={withRouteBoundary('Access & Role Hub', <AccessPortalPage />)} />
        </Route>

        <Route
          path="/prototypes/unslop-demo"
          element={withRouteBoundary('Unslop Prototype Demo', <UnslopDemoPage />)}
        />

        <Route
          element={
            <RoleGuard allowedRoles={['individual']} moduleTitle="Personal Health Sanctuary">
              <PersonalShell />
            </RoleGuard>
          }
        >
          <Route path="/personal" element={withRouteBoundary('Personal Dashboard', <PersonalDashboardPage />)} />
          <Route path="/personal/onboarding" element={withRouteBoundary('Personal Onboarding', <PersonalOnboardingPage />)} />
          <Route path="/personal/my-heart" element={withRouteBoundary('My Heart Reflection', <PersonalMyHeartPage />)} />
          <Route path="/personal/ecg" element={withRouteBoundary('Personal ECG Monitor', <PersonalEcgPage />)} />
          <Route path="/personal/tracker" element={withRouteBoundary('Personal Health Tracker', <PersonalTrackerPage />)} />
          <Route path="/personal/journey" element={withRouteBoundary('Personal Journey', <PersonalJourneyPage />)} />
          <Route path="/personal/insights" element={withRouteBoundary('Personal Insights', <PersonalInsightsPage />)} />
          <Route path="/personal/connect" element={withRouteBoundary('Doctor Connect', <PersonalDoctorConnectPage />)} />
        </Route>

        <Route
          element={
            <RoleGuard
              allowedRoles={['clinician', 'researcher', 'administrator']}
              moduleTitle="Clinical & Research Workspace"
            >
              <ClinicalShell />
            </RoleGuard>
          }
        >
          <Route path="/overview" element={withRouteBoundary('Clinical Overview', <OverviewPage />)} />
          <Route path="/dashboard" element={<Navigate to="/overview" replace />} />
          <Route path="/patients" element={withRouteBoundary('Patient Directory', <PatientsPage />)} />
          <Route
            path="/patients/new"
            element={withRouteBoundary(
              'Register Clinical Subject',
              <RoleGuard
                allowedRoles={['clinician', 'researcher']}
                moduleTitle="Register Clinical Subject"
              >
                <NewPatientPage />
              </RoleGuard>,
            )}
          />
          <Route path="/patients/:patientId" element={withRouteBoundary('Patient Profile', <PatientProfilePage />)} />
          <Route
            path="/assessments/new"
            element={withRouteBoundary(
              'Clinical Cardiovascular Intake',
              <RoleGuard
                allowedRoles={['clinician', 'researcher']}
                moduleTitle="Clinical Cardiovascular Intake"
              >
                <NewAssessmentPage />
              </RoleGuard>,
            )}
          />
          <Route
            path="/risk-analysis"
            element={withRouteBoundary(
              'Cardiovascular Risk Analysis',
              <RoleGuard
                allowedRoles={['clinician', 'researcher']}
                moduleTitle="Cardiovascular Risk Analysis Workbench"
              >
                <RiskAnalysisPage />
              </RoleGuard>,
            )}
          />
          <Route path="/ecg-studio" element={withRouteBoundary('ECG Analysis Studio', <EcgStudioPage />)} />
          <Route
            path="/ai-intelligence"
            element={withRouteBoundary(
              'AI Model Intelligence',
              <RoleGuard
                allowedRoles={['researcher', 'administrator']}
                moduleTitle="AI Model Intelligence & Registry"
              >
                <AiIntelligencePage />
              </RoleGuard>,
            )}
          />
          <Route path="/models" element={<Navigate to="/ai-intelligence" replace />} />
          <Route
            path="/research"
            element={withRouteBoundary(
              'Research Center',
              <RoleGuard
                allowedRoles={['researcher', 'administrator']}
                moduleTitle="Dataset & Methodology Research Center"
              >
                <ResearchCenterPage />
              </RoleGuard>,
            )}
          />
          <Route path="/settings" element={withRouteBoundary('Settings', <SettingsPage />)} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
