import { lazy, Suspense, useEffect, useLayoutEffect } from "react";
import { Switch, Route, useLocation, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ComparisonProvider } from "@/contexts/ComparisonContext";
import { CompareBar } from "@/components/CompareBar";
import { DeferredChatBot } from "@/components/DeferredChatBot";
import { Skeleton } from "@/components/ui/skeleton";
import Home from "@/pages/home";
import NotFound from "@/pages/not-found";
import { initializeAttribution, trackEvent } from "@/lib/analytics";
import { guideActionParams } from '@/lib/guide-actions';
import { dataReleaseActionParams } from '@/lib/data-release-actions';
import { PILOT_DRAFT_PATH } from '@shared/classroomPilot';

// Lazy-load every non-Home route so its JS + CSS split into separate chunks.
// Home stays eager so its LCP element ships in the initial bundle.
const SettingsPage = lazy(() => import("@/pages/settings"));
const TuckPage = lazy(() => import("@/pages/tuck"));
const PrivacyPage = lazy(() => import("@/pages/privacy"));
const TermsPage = lazy(() => import("@/pages/terms"));
const FAQPage = lazy(() => import("@/pages/faq"));
const FeaturesPage = lazy(() => import("@/pages/features"));
const BenefitsPage = lazy(() => import("@/pages/benefits"));
const ReleaseNotesPage = lazy(() => import("@/pages/release-notes"));
const LoginPage = lazy(() => import("@/pages/login"));
const RegisterPage = lazy(() => import("@/pages/register"));
const ForgotPasswordPage = lazy(() => import("@/pages/forgot-password"));
const ResetPasswordPage = lazy(() => import("@/pages/reset-password"));
const DevelopersPage = lazy(() => import("@/pages/developers"));
const ContactPage = lazy(() => import("@/pages/contact"));
const FavoritesPage = lazy(() => import("@/pages/favorites"));
const SchoolDetail = lazy(() => import("@/pages/school-detail"));
const ComparePage = lazy(() => import("@/pages/compare"));
const BlogPage = lazy(() => import("@/pages/blog"));
const BlogRoute = lazy(() => import("@/pages/blog-route"));
const ClassroomPilotDraftPage = lazy(() => import("@/pages/classroom-pilot-draft"));
const PricingPage = lazy(() => import("@/pages/pricing"));
const DevelopersDocsPage = lazy(() => import("@/pages/developers-docs"));
const RecommendationsPage = lazy(() => import("@/pages/recommendations"));
const MapPage = lazy(() => import("@/pages/map"));
const LotterySimulatorPage = lazy(() => import("@/pages/lottery-simulator"));
const ChancesCalculatorPage = lazy(() => import("@/pages/chances-calculator"));
const ApplicationTrackerPage = lazy(() => import("@/pages/application-tracker"));
const EarlyChildhoodPage = lazy(() => import("@/pages/early-childhood"));
const NyceecDetailPage = lazy(() => import("@/pages/nyceec-detail"));
const ThanksPage = lazy(() => import("@/pages/thanks"));
const MagicLinkPage = lazy(() => import("@/pages/magic-link"));
const MagicLinkCallbackPage = lazy(() => import("@/pages/magic-link-callback"));
const PrivateSchoolsPage = lazy(() => import("@/pages/private-schools"));
const PrivateSchoolDetailPage = lazy(() => import("@/pages/private-school-detail"));
const SafetyMethodologyPage = lazy(() => import("@/pages/safety-methodology"));
const SafeAndStrongPage = lazy(() => import("@/pages/safe-and-strong"));
const AdminApiUsagePage = lazy(() => import("@/pages/admin-api-usage"));
const AdminParentAgentPage = lazy(() => import("@/pages/admin-parent-agent"));
const AdminEarlyChildhoodPage = lazy(() => import("@/pages/admin-early-childhood"));
const SchoolGuidePage = lazy(() => import("@/pages/school-guide"));
const ExploreSchoolsPage = lazy(() => import("@/pages/explore-schools"));
const SeoLandingPage = lazy(() => import("@/pages/seo-landing"));
const ParentGuidePage = lazy(() => import("@/pages/parent-guide"));
const QueensHighSchoolsPage = lazy(() => import("@/pages/queens-high-schools"));
const MethodologyPage = lazy(() => import("@/pages/methodology"));
const AboutPage = lazy(() => import("@/pages/about"));
const KinderLearnerPage = lazy(() => import("@/pages/kinderlearner"));
const ChatGPTPage = lazy(() => import("@/pages/chatgpt"));

// Loading component for lazy routes
function PageLoader() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 w-full">
        <Skeleton className="h-12 w-64 mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      </div>
    </div>
  );
}

function AnalyticsPageView() {
  const [location] = useLocation();

  useEffect(()=>{
    const onClick=(event:MouseEvent)=>{
      const link=(event.target as Element)?.closest?.('a[data-release-action]') as HTMLAnchorElement|null;
      if(!link)return;
      const params=dataReleaseActionParams(location,link.href,window.location.origin,link.dataset.releaseAction,link.dataset.releaseResource,link.dataset.releasePlacement);
      if(params)trackEvent(params.action==='download'?'press_resource_download':'data_release_click',params);
    };
    document.addEventListener('click',onClick);
    return()=>document.removeEventListener('click',onClick);
  },[location]);

  useEffect(() => {
    initializeAttribution();
    trackEvent('page_view', {
      page_location: window.location.href,
      page_path: location,
      page_title: document.title,
    });
  }, [location]);

  useEffect(() => {
    if (!/^\/(guides|blog|district|neighborhood|program|map|private-schools)(\/|$)/.test(location)) return;
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element)?.closest?.('a');
      if (!link) return;
      const params = guideActionParams(location, link.href, window.location.origin, link.dataset.guidePlacement);
      if (params) trackEvent('guide_next_step', params);
    };
    document.addEventListener('click',onClick);
    return () => document.removeEventListener('click',onClick);
  }, [location]);

  return null;
}

function Router() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Switch>
        <Route path="/kinderlearner" component={KinderLearnerPage} />
        <Route path="/kinderlearner/privacy" component={KinderLearnerPage} />
        <Route path="/kinderlearner/terms" component={KinderLearnerPage} />
        <Route path="/kinderlearner/support" component={KinderLearnerPage} />
        <Route path="/kinderlearner/delete-data" component={KinderLearnerPage} />
        <Route path="/kinderlearner/pre-k-learning-app" component={KinderLearnerPage} />
        <Route path="/kinderlearner/kindergarten-learning-app" component={KinderLearnerPage} />
        <Route path="/insights/:slug">{params => <BlogRoute slug={params.slug} legacy />}</Route>
        <Route path="/">
          <Home />
        </Route>
        <Route path="/login" component={LoginPage} />
        <Route path="/family" component={TuckPage} />
        <Route path="/tuck"><Redirect to="/family" replace /></Route>
        <Route path="/register" component={RegisterPage} />
        <Route path="/forgot-password" component={ForgotPasswordPage} />
        <Route path="/reset-password" component={ResetPasswordPage} />
        <Route path="/favorites">
          <FavoritesPage />
        </Route>
        <Route path="/application-tracker">
          <ApplicationTrackerPage />
        </Route>
        <Route path="/recommendations">
          <RecommendationsPage />
        </Route>
        <Route path="/compare">
          <ComparePage />
        </Route>
        <Route path="/compare/:schools">
          <ComparePage />
        </Route>
        <Route path="/map">
          <MapPage />
        </Route>
        <Route path="/lottery-simulator">
          <LotterySimulatorPage />
        </Route>
        <Route path="/chances-calculator">
          <ChancesCalculatorPage />
        </Route>
        <Route path="/early-childhood">
          <EarlyChildhoodPage />
        </Route>
        <Route path="/early-childhood/:slug">
          <NyceecDetailPage />
        </Route>
        <Route path="/private-schools">
          <PrivateSchoolsPage />
        </Route>
        <Route path="/private-school/:slug">
          <PrivateSchoolDetailPage />
        </Route>
        <Route path="/settings" component={SettingsPage} />
        <Route path="/privacy" component={PrivacyPage} />
        <Route path="/terms" component={TermsPage} />
        <Route path="/faq" component={FAQPage} />
        <Route path="/features" component={FeaturesPage} />
        <Route path="/chatgpt" component={ChatGPTPage} />
        <Route path="/benefits" component={BenefitsPage} />
        <Route path="/release-notes" component={ReleaseNotesPage} />
        <Route path="/blog">
          <BlogPage />
        </Route>
        <Route path="/blog/:slug">
          {params => <BlogRoute slug={params.slug} />}
        </Route>
        <Route path={PILOT_DRAFT_PATH} component={ClassroomPilotDraftPage} />
        <Route path="/pricing">
          <PricingPage />
        </Route>
        <Route path="/developers" component={DevelopersPage} />
        <Route path="/developers/docs">
          <DevelopersDocsPage />
        </Route>
        <Route path="/contact" component={ContactPage} />
        <Route path="/safety-methodology">
          <SafetyMethodologyPage />
        </Route>
        <Route path="/safe-and-strong">
          <SafeAndStrongPage />
        </Route>
        <Route path="/nyc-schools/:slug">
          <SchoolGuidePage />
        </Route>
        <Route path="/explore-schools"><ExploreSchoolsPage /></Route>
        <Route path="/guides/queens-high-schools"><QueensHighSchoolsPage /></Route>
        <Route path="/guides/:slug"><ParentGuidePage /></Route>
        <Route path="/district/:slug"><SeoLandingPage kind="district" /></Route>
        <Route path="/neighborhood/:slug"><SeoLandingPage kind="neighborhood" /></Route>
        <Route path="/program/:slug"><SeoLandingPage kind="program" /></Route>
        <Route path="/methodology"><MethodologyPage /></Route>
        <Route path="/about"><AboutPage /></Route>
        <Route path="/admin/api-usage">
          <AdminApiUsagePage />
        </Route>
        <Route path="/admin/parent-agent">
          <AdminParentAgentPage />
        </Route>
        <Route path="/thanks">
          <ThanksPage />
        </Route>
        <Route path="/auth/magic-link/callback">
          <MagicLinkCallbackPage />
        </Route>
        <Route path="/auth/magic-link/:token">
          <MagicLinkPage />
        </Route>
        <Route path="/school/:slug">
          <SchoolDetail />
        </Route>
        <Route path="/admin/early-childhood"><AdminEarlyChildhoodPage /></Route>
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  useLayoutEffect(() => {
    // The SEO-only HTML stays hidden until React's first commit, then the
    // real page becomes visible without a plain-text flash.
    document.getElementById("root")?.removeAttribute("data-server-rendered");
  }, []);

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <ComparisonProvider>
          <TooltipProvider>
            <Toaster />
            <AnalyticsPageView />
            <Router />
            <DeferredChatBot />
            <CompareBar />
          </TooltipProvider>
        </ComparisonProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
