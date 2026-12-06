import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { type PrivateSchool } from "@shared/schema";
import { PrivateSchoolDirectoryNotice } from "@shared/PrivateSchoolDirectoryNotice";
import { closureDateLabel, getPrivateSchoolDirectoryUpdate, ncesSnapshotLabel, verifiedPrivateAdmissions } from "@shared/private-school-directory-updates";
import { formatTuition, getTuitionRange, getSelectivityDisplay, getGradeRangeDisplay, getProgramEmphasisLabel, extractNcesIdFromSlug, getPrivateSchoolSlug } from "@shared/school-utils";
import { getQueryFn } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Footer } from "@/components/Footer";
import { SafetyIndexCard } from "@/components/SafetyIndexCard";
import { SEOHead } from "@/components/SEOHead";
import { StructuredData } from "@/components/StructuredData";
import { AppHeader } from "@/components/AppHeader";
import { PrivateSchoolMap } from "@/components/PrivateSchoolMap";
import { useAuth } from "@/hooks/useAuth";
import {
  MapPin,
  Phone,
  Globe,
  ExternalLink,
  Users,
  GraduationCap,
  Building2,
  ArrowLeft,
  DollarSign,
  Calendar,
  Clock,
  BookOpen,
  Church,
  UserCheck,
  FileText,
  AlertCircle,
  CheckCircle,
  Mail,
  Lock,
  HelpCircle,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

function EnrollmentByGradeChart({ enrollmentByGrade }: { enrollmentByGrade: Record<string, number> }) {
  const gradeOrder = ['PK', 'K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
  const sortedGrades = Object.entries(enrollmentByGrade)
    .sort((a, b) => {
      const aIdx = gradeOrder.indexOf(a[0]);
      const bIdx = gradeOrder.indexOf(b[0]);
      return (aIdx === -1 ? 99 : aIdx) - (bIdx === -1 ? 99 : bIdx);
    });
  const maxEnrollment = Math.max(...sortedGrades.map(([, count]) => count));
  
  return (
    <div className="space-y-2">
      {sortedGrades.map(([grade, count]) => (
        <div key={grade} className="flex items-center gap-3">
          <div className="w-12 text-sm font-medium text-muted-foreground">
            {grade === 'PK' ? 'Pre-K' : grade === 'K' ? 'Kinder' : `Grade ${grade}`}
          </div>
          <div className="flex-1 h-6 bg-muted/50 rounded overflow-hidden">
            <div 
              className="h-full bg-primary/80 rounded transition-all"
              style={{ width: `${(count / maxEnrollment) * 100}%` }}
            />
          </div>
          <div className="w-10 text-sm font-medium text-right">{count}</div>
        </div>
      ))}
      <div className="pt-2 border-t mt-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Total Enrollment</span>
          <span className="font-bold">{Object.values(enrollmentByGrade).reduce((a, b) => a + b, 0)}</span>
        </div>
      </div>
    </div>
  );
}

interface DemographicData {
  asianPercent: number | null;
  blackPercent: number | null;
  hispanicPercent: number | null;
  whitePercent: number | null;
  pacificIslanderPercent: number | null;
  americanIndianPercent: number | null;
  multiRacialPercent: number | null;
}

function DemographicsChart({ data, sourceLabel }: { data: DemographicData; sourceLabel: string }) {
  const demographics = [
    { label: 'White', value: data.whitePercent, color: '#3b82f6' },
    { label: 'Hispanic/Latino', value: data.hispanicPercent, color: '#f59e0b' },
    { label: 'Black', value: data.blackPercent, color: '#10b981' },
    { label: 'Asian', value: data.asianPercent, color: '#ef4444' },
    { label: 'Multi-Racial', value: data.multiRacialPercent, color: '#8b5cf6' },
    { label: 'Pacific Islander', value: data.pacificIslanderPercent, color: '#06b6d4' },
    { label: 'American Indian', value: data.americanIndianPercent, color: '#ec4899' },
  ].filter(d => d.value !== null && d.value !== undefined && d.value > 0)
   .sort((a, b) => (b.value || 0) - (a.value || 0));
  
  if (demographics.length === 0) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <AlertCircle className="w-4 h-4" />
        <span>Demographic data not available for this school.</span>
      </div>
    );
  }
  
  return (
    <div className="space-y-3">
      {demographics.map((demo) => (
        <div key={demo.label} className="flex items-center gap-3">
          <div className="w-32 text-sm text-muted-foreground">{demo.label}</div>
          <div className="flex-1 h-5 bg-muted/50 rounded overflow-hidden">
            <div 
              className="h-full rounded transition-all"
              style={{ 
                width: `${demo.value}%`,
                backgroundColor: demo.color
              }}
            />
          </div>
          <div className="w-14 text-sm font-medium text-right">{demo.value?.toFixed(1)}%</div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground pt-2 border-t mt-3">
        Source: NCES Private School Universe Survey ({sourceLabel})
      </p>
    </div>
  );
}

export default function PrivateSchoolDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  
  // Extract ncesId from SEO-friendly slug (e.g., "00921917-academy-of-st-joseph" -> "00921917")
  const ncesId = slug ? extractNcesIdFromSlug(slug) : undefined;

  const { data: school, isLoading, error } = useQuery<PrivateSchool>({
    queryKey: ["/api/private-schools", ncesId],
    enabled: !!ncesId,
    retry: 1,
  });

  // Check subscription status for premium features
  const { data: subscription } = useQuery<{ 
    status: string; 
    plan: string;
  } | null>({
    queryKey: ["/api/subscription"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    enabled: !!user,
  });

  const isPremium = subscription?.status === "active" && 
    (subscription?.plan === "premium" || subscription?.plan === "season_pass");

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <AppHeader />
        <main className="container mx-auto flex-1 px-4 py-8 max-w-5xl">
          <Skeleton className="h-8 w-64 mb-4" />
          <Skeleton className="h-4 w-48 mb-8" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-48" />
            <Skeleton className="h-48" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !school) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <div className="container mx-auto px-4 py-8 text-center">
          <h1 className="text-2xl font-bold mb-4">Private School Not Found</h1>
          <p className="text-muted-foreground mb-4">
            We couldn't find the private school you're looking for.
          </p>
          <Link href="/private-schools">
            <Button>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Browse Private Schools
            </Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const update = getPrivateSchoolDirectoryUpdate(school.ncesId);
  const archive = update?.status === 'permanently_closed' ? update : undefined;
  const current = verifiedPrivateAdmissions(school.ncesId);
  const displayName = current?.displayName ?? school.name;
  const pageTitle = archive ? `${school.name} (Permanently Closed) | NYC School Ratings` : `${displayName} | NYC Private School`;
  const pageDescription = archive
    ? `Cathedral High School closed permanently on ${closureDateLabel(archive.effectiveDate)}. View its historical profile and official transcript instructions.`
    : current
      ? `${displayName} at ${current.campus} lists ${current.programs.join(' and ')} for ${current.entryCycle}. Check the school’s admissions information.`
      : `${school.name} is a private ${school.coedStatus === 'coed' ? 'coeducational' : school.coedStatus === 'male' ? "boys'" : "girls'"} school in ${school.borough || 'NYC'}${school.religiousAffiliation && school.religiousAffiliation !== 'Non-Religious' ? ` with ${school.religiousAffiliation} affiliation` : ''}. Grades ${getGradeRangeDisplay(school)}.`;

  const selectivityInfo = getSelectivityDisplay(school.admissionsSelectivity);
  
  const keywords = [
    school.name,
    "NYC private school",
    school.borough || "",
    school.religiousAffiliation || "",
    "private education",
    "New York City",
  ].filter(Boolean).join(", ");

  return (
    <div className="min-h-screen bg-background" data-testid="page-private-school-detail">
      <SEOHead
        title={pageTitle}
        description={pageDescription}
        canonicalPath={`/private-school/${getPrivateSchoolSlug(school)}`}
        keywords={keywords}
      />
      {!archive && <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "School",
          name: displayName,
          address: {
            "@type": "PostalAddress",
            streetAddress: school.address,
            addressLocality: school.city,
            addressRegion: school.state,
            postalCode: school.zipCode || undefined,
          },
          telephone: school.phone || undefined,
          url: current?.fallbackAdmissionsUrl || current?.admissionsUrl || school.website || undefined,
        }}
      />}
      <AppHeader />

      <main className="container mx-auto px-4 py-6 max-w-5xl">
        <div className="mb-6">
          <Link href="/private-schools">
            <Button variant="ghost" size="sm" className="mb-4" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Private Schools
            </Button>
          </Link>

          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge variant="secondary" className="bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300">
              {archive ? 'Historical profile' : 'Private School'}
            </Badge>
            {school.isReligious && school.religiousAffiliation && (
              <Badge variant="outline" className="border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-400">
                <Church className="w-3 h-3 mr-1" />
                {school.religiousAffiliation}
              </Badge>
            )}
            {school.coedStatus && school.coedStatus !== 'coed' && (
              <Badge variant="outline">
                {school.coedStatus === 'male' ? "All Boys" : "All Girls"}
              </Badge>
            )}
            {!archive && !current && school.hasFinancialAid && (
              <Badge variant="outline" className="border-green-300 text-green-700 dark:border-green-700 dark:text-green-400">
                <DollarSign className="w-3 h-3 mr-1" />
                Financial Aid Available
              </Badge>
            )}
          </div>

          <h1 className="text-2xl md:text-3xl font-bold mb-2" data-testid="text-school-name">
            {displayName}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-sm">
            <span className="flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              {archive ? 'Former campus: East Harlem' : `${school.borough || school.city}, NY ${school.zipCode || ''}`}
            </span>
            {!archive && (current || school.gradesOffered) && (
              <span className="flex items-center gap-1">
                <GraduationCap className="w-4 h-4" />
                Grades {current?.gradeSpan.label ?? getGradeRangeDisplay(school)}
              </span>
            )}
          </div>
        </div>

        <PrivateSchoolDirectoryNotice school={school} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {!archive && <PrivateSchoolMap
              schoolName={school.name}
              latitude={school.latitude}
              longitude={school.longitude}
              address={school.address}
            />}
            
            <Card data-testid="card-overview">
              <CardHeader>
                <CardTitle className="text-lg">{archive ? 'Historical school overview' : 'School Overview'}</CardTitle>
              </CardHeader>
              <CardContent>
                {update && <p className="mb-3 text-sm text-muted-foreground">NCES snapshot: {ncesSnapshotLabel(school)}. These figures do not describe current enrollment.</p>}
                <div className="flex flex-wrap justify-center gap-4">
                  <div className="text-center p-4 bg-muted/50 rounded-lg min-w-[120px] flex-1 max-w-[160px]">
                    <div className="text-2xl font-bold text-primary">{school.enrollment || '—'}</div>
                    <div className="text-xs text-muted-foreground">Total Students</div>
                  </div>
                  <div className="text-center p-4 bg-muted/50 rounded-lg min-w-[120px] flex-1 max-w-[160px]">
                    <div className="text-2xl font-bold text-primary">{school.studentTeacherRatio ? `${school.studentTeacherRatio}:1` : '—'}</div>
                    <div className="text-xs text-muted-foreground">Student-Teacher Ratio</div>
                  </div>
                  <div className="text-center p-4 bg-muted/50 rounded-lg min-w-[120px] flex-1 max-w-[160px]">
                    <div className="text-2xl font-bold text-primary">{school.teachersFte ? Math.round(school.teachersFte) : '—'}</div>
                    <div className="text-xs text-muted-foreground">Teachers (FTE)</div>
                  </div>
                  <div className="text-center p-4 bg-muted/50 rounded-lg min-w-[120px] flex-1 max-w-[160px]">
                    <div className="text-2xl font-bold text-primary">{school.schoolYearDays || '—'}</div>
                    <div className="text-xs text-muted-foreground">School Days/Year</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Enrollment by Grade - Premium gated */}
            {typeof school.enrollmentByGrade === 'object' && school.enrollmentByGrade !== null && Object.keys(school.enrollmentByGrade).length > 0 && (
              <Card data-testid="card-enrollment-by-grade">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Enrollment by Grade
                    {!isPremium && (
                      <Badge variant="secondary" className="ml-auto text-xs">
                        <Lock className="w-3 h-3 mr-1" />
                        Premium
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isPremium ? (
                    <EnrollmentByGradeChart enrollmentByGrade={school.enrollmentByGrade as Record<string, number>} />
                  ) : (
                    <div className="relative" data-testid="locked-enrollment">
                      <div className="blur-md select-none pointer-events-none space-y-2" aria-hidden="true">
                        {['Pre-K', 'Kinder', 'Grade 1', 'Grade 2', 'Grade 3'].map((grade, i) => (
                          <div key={grade} className="flex items-center gap-3">
                            <div className="w-12 text-sm font-medium text-muted-foreground">{grade}</div>
                            <div className="flex-1 h-6 bg-muted/50 rounded overflow-hidden">
                              <div className="h-full bg-primary/80 rounded" style={{ width: `${60 - i * 10}%` }} />
                            </div>
                            <div className="w-10 text-sm font-medium text-right">{15 - i * 2}</div>
                          </div>
                        ))}
                      </div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="bg-background/90 backdrop-blur-sm rounded-lg p-4 text-center shadow-lg border max-w-xs">
                          <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 mb-3">
                            <Lock className="w-5 h-5 text-primary" />
                          </div>
                          <h4 className="font-semibold mb-1">Enrollment Breakdown</h4>
                          <p className="text-xs text-muted-foreground mb-3">
                            See detailed enrollment by grade level
                          </p>
                          <Link href="/pricing">
                            <Button size="sm" className="w-full">
                              Upgrade to Premium
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Student Demographics - Premium gated */}
            {(school.asianPercent !== null || school.blackPercent !== null || school.hispanicPercent !== null || 
              school.whitePercent !== null || school.pacificIslanderPercent !== null || 
              school.americanIndianPercent !== null || school.multiRacialPercent !== null) && (
              <Card data-testid="card-demographics">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Student Demographics
                    {!isPremium && (
                      <Badge variant="secondary" className="ml-auto text-xs">
                        <Lock className="w-3 h-3 mr-1" />
                        Premium
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isPremium ? (
                    <DemographicsChart sourceLabel={ncesSnapshotLabel(school)} data={{
                      asianPercent: school.asianPercent,
                      blackPercent: school.blackPercent,
                      hispanicPercent: school.hispanicPercent,
                      whitePercent: school.whitePercent,
                      pacificIslanderPercent: school.pacificIslanderPercent,
                      americanIndianPercent: school.americanIndianPercent,
                      multiRacialPercent: school.multiRacialPercent,
                    }} />
                  ) : (
                    <div className="relative" data-testid="locked-demographics">
                      <div className="blur-md select-none pointer-events-none space-y-3" aria-hidden="true">
                        {[
                          { label: 'White', pct: 45, color: '#3b82f6' },
                          { label: 'Hispanic/Latino', pct: 25, color: '#f59e0b' },
                          { label: 'Black', pct: 15, color: '#10b981' },
                          { label: 'Asian', pct: 10, color: '#ef4444' },
                        ].map((demo) => (
                          <div key={demo.label} className="flex items-center gap-3">
                            <div className="w-32 text-sm text-muted-foreground">{demo.label}</div>
                            <div className="flex-1 h-5 bg-muted/50 rounded overflow-hidden">
                              <div className="h-full rounded" style={{ width: `${demo.pct}%`, backgroundColor: demo.color }} />
                            </div>
                            <div className="w-14 text-sm font-medium text-right">{demo.pct}%</div>
                          </div>
                        ))}
                      </div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="bg-background/90 backdrop-blur-sm rounded-lg p-4 text-center shadow-lg border max-w-xs">
                          <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 mb-3">
                            <Lock className="w-5 h-5 text-primary" />
                          </div>
                          <h4 className="font-semibold mb-1">Demographics Data</h4>
                          <p className="text-xs text-muted-foreground mb-3">
                            See student race/ethnicity breakdown
                          </p>
                          <Link href="/pricing">
                            <Button size="sm" className="w-full">
                              Upgrade to Premium
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {!archive && <Card data-testid="card-tuition">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <DollarSign className="w-5 h-5" />
                  Tuition & Financial Aid
                </CardTitle>
              </CardHeader>
              <CardContent>
                {school.tuitionElementary || school.tuitionMiddle || school.tuitionHigh ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    {school.tuitionElementary && (
                      <div className="p-4 border rounded-lg">
                        <div className="text-sm text-muted-foreground mb-1">Elementary</div>
                        <div className="text-xl font-bold">{formatTuition(school.tuitionElementary)}</div>
                      </div>
                    )}
                    {school.tuitionMiddle && (
                      <div className="p-4 border rounded-lg">
                        <div className="text-sm text-muted-foreground mb-1">Middle School</div>
                        <div className="text-xl font-bold">{formatTuition(school.tuitionMiddle)}</div>
                      </div>
                    )}
                    {school.tuitionHigh && (
                      <div className="p-4 border rounded-lg">
                        <div className="text-sm text-muted-foreground mb-1">High School</div>
                        <div className="text-xl font-bold">{formatTuition(school.tuitionHigh)}</div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-muted-foreground mb-4">
                    <AlertCircle className="w-4 h-4" />
                    <span>Tuition information not available. Contact the school for details.</span>
                  </div>
                )}
                
                {school.hasFinancialAid !== null && (
                  <div className="flex items-center gap-2">
                    {school.hasFinancialAid ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        <span>Financial aid is available</span>
                        {school.financialAidPercent && (
                          <Badge variant="secondary" className="ml-2">
                            {school.financialAidPercent}% of students receive aid
                          </Badge>
                        )}
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-muted-foreground" />
                        <span className="text-muted-foreground">No financial aid program reported</span>
                      </>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>}

            {!archive && !current && <Card data-testid="card-admissions">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Admissions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {school.admissionsSelectivity && (
                  <div className="flex items-center gap-2">
                    <Badge className={`bg-${selectivityInfo.color}-100 text-${selectivityInfo.color}-800`}>
                      {selectivityInfo.label}
                    </Badge>
                    <span className="text-sm text-muted-foreground">{selectivityInfo.description}</span>
                  </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">
                      Application Deadline: {school.applicationDeadline || 'Contact School'}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {school.hasRollingAdmissions ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        <span className="text-sm">Rolling Admissions</span>
                      </>
                    ) : school.hasRollingAdmissions === false ? (
                      <>
                        <AlertCircle className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">No Rolling Admissions</span>
                      </>
                    ) : (
                      <span className="text-sm text-muted-foreground">Rolling admissions: Unknown</span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">
                      Interview: {school.requiresInterview === true ? 'Required' : school.requiresInterview === false ? 'Not Required' : 'Contact School'}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">
                      Testing: {school.requiresTesting === true ? 'Required' : school.requiresTesting === false ? 'Not Required' : 'Contact School'}
                    </span>
                  </div>
                </div>
                
                {school.testingTypes && school.testingTypes.length > 0 && (
                  <div>
                    <span className="text-sm text-muted-foreground mr-2">Accepted Tests:</span>
                    {school.testingTypes.map((test, idx) => (
                      <Badge key={idx} variant="outline" className="mr-1">
                        {test}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>}

            {school.programEmphasis && school.programEmphasis.length > 0 && (
              <Card data-testid="card-programs">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <GraduationCap className="w-5 h-5" />
                    Program Focus
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {school.programEmphasis.map((emphasis, idx) => (
                      <Badge key={idx} variant="secondary">
                        {getProgramEmphasisLabel(emphasis)}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {school.accreditation && school.accreditation.length > 0 && (
              <Card data-testid="card-accreditation">
                <CardHeader>
                  <CardTitle className="text-lg">Accreditation</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {school.accreditation.map((acc, idx) => (
                      <Badge key={idx} variant="outline" className="border-blue-300 text-blue-700">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        {acc}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}


          </div>

          <div className="space-y-6">
            {!archive && <SafetyIndexCard
              schoolType="private"
              schoolKey={school.ncesId}
              schoolName={school.name}
            />}

            {!archive && <Card data-testid="card-contact">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-lg">Contact Information</CardTitle>
                  <Badge variant="outline" className="text-orange-600 border-orange-300 bg-orange-50 dark:bg-orange-900/20 dark:border-orange-700 dark:text-orange-400">
                    <AlertCircle className="w-3 h-3 mr-1" />
                    Unclaimed
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
                  <div className="flex items-start gap-2 mb-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-amber-800 dark:text-amber-300">Profile Not Claimed</p>
                      <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                        School administrators can claim this profile to update information.
                      </p>
                    </div>
                  </div>
                  <Link href="/contact">
                    <Button size="sm" className="w-full bg-amber-600 hover:bg-amber-700 text-white">
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Claim School Profile
                    </Button>
                  </Link>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Address</span>
                  </div>
                  <div className="text-sm">{school.address}</div>
                  <div className="text-sm">{school.city}, {school.state} {school.zipCode}</div>
                </div>
                
                <div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                    <Phone className="w-3.5 h-3.5" />
                    <span>Phone</span>
                  </div>
                  <div className={school.phone ? "text-sm" : "text-sm text-muted-foreground italic"}>
                    {school.phone || "Not provided"}
                  </div>
                </div>
                
                <div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email</span>
                  </div>
                  <div className="text-sm text-muted-foreground italic">Not provided</div>
                </div>
                
                <div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                    <Globe className="w-3.5 h-3.5" />
                    <span>Website</span>
                  </div>
                  {school.website ? (
                    <a
                      href={school.website.startsWith('http') ? school.website : `https://${school.website}`}
                      target="_blank"
                      rel="nofollow noopener noreferrer"
                      className="text-sm text-primary hover:underline inline-flex items-center gap-1"
                    >
                      Visit Website
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <div className="text-sm text-muted-foreground italic">Not provided</div>
                  )}
                </div>
              </CardContent>
            </Card>}

            {school.isReligious && (
              <Card data-testid="card-religious">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Church className="w-5 h-5" />
                    Religious Affiliation
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div>
                      <div className="text-xs text-muted-foreground">Affiliation</div>
                      <div className="font-medium">{school.religiousAffiliation}</div>
                    </div>
                    {school.religiousOrientation && school.religiousOrientation !== school.religiousAffiliation && (
                      <div>
                        <div className="text-xs text-muted-foreground">Denomination</div>
                        <div className="font-medium">{school.religiousOrientation}</div>
                      </div>
                    )}
                    {school.networkAffiliation && (
                      <div>
                        <div className="text-xs text-muted-foreground">Network</div>
                        <div className="font-medium">{school.networkAffiliation}</div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card data-testid="card-school-details">
              <CardHeader>
                <CardTitle className="text-lg">{update ? 'Recorded school details' : 'School Details'}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {update && <p className="text-sm text-muted-foreground">NCES snapshot: {ncesSnapshotLabel(school)}</p>}
                {archive && school.address && <p className="text-sm">Address in the older NCES snapshot: {school.address}</p>}
                {update && school.gradesOffered && <p className="text-sm">Grades in the older NCES snapshot: {getGradeRangeDisplay(school)}</p>}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">School Type</span>
                  <span className="text-sm font-medium capitalize">{school.schoolType || 'Day School'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Gender</span>
                  <span className="text-sm font-medium capitalize">
                    {school.coedStatus === 'coed' ? 'Coeducational' : school.coedStatus === 'male' ? 'All Boys' : 'All Girls'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Extended Day</span>
                  <span className="text-sm font-medium">{school.hasExtendedDay ? 'Yes' : 'No'}</span>
                </div>
                {school.religiousOrientation && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Orientation</span>
                    <span className="text-sm font-medium">{school.religiousOrientation}</span>
                  </div>
                )}
                {school.schoolDayMinutes && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">School Day</span>
                    <span className="text-sm font-medium">{Math.round(school.schoolDayMinutes / 60 * 10) / 10} hours</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Data Source</span>
                  <span className="text-sm text-muted-foreground">{school.dataSourceVersion}</span>
                </div>
                {school.associations && Array.isArray(school.associations) && school.associations.length > 0 && (
                  <div className="border-t pt-3 mt-1">
                    <div className="text-sm text-muted-foreground mb-2">Associations & Memberships</div>
                    <ul className="space-y-1.5">
                      {school.associations.map((assoc, idx) => (
                        <li key={idx} className="text-sm flex items-start gap-2">
                          <CheckCircle className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                          <span>{assoc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

        </div>

          {/* FAQ Card */}
          {!archive && !current && <Card data-testid="card-faq" className="mt-6">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <HelpCircle className="w-5 h-5" />
                Frequently Asked Questions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="multiple" defaultValue={["faq-1","faq-2","faq-3","faq-4","faq-5","faq-6"]} className="w-full">
                <AccordionItem value="faq-1">
                  <AccordionTrigger className="text-left hover:no-underline">
                    <span className="font-medium">Is {school.name} a good private school?</span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground leading-relaxed">
                      {school.name} is a {school.coedStatus === 'coed' ? 'coeducational' : school.coedStatus === 'male' ? "boys'" : "girls'"} private {school.schoolType || 'day'} school in {school.borough || 'New York City'}
                      {school.isReligious && school.religiousAffiliation ? ` with a ${school.religiousAffiliation} affiliation` : ''}.
                      {school.enrollment ? ` It serves ${school.enrollment.toLocaleString()} students` : ''}
                      {school.gradesOffered ? ` in grades ${school.gradesOffered}` : ''}.
                      {school.studentTeacherRatio ? ` The student-to-teacher ratio is ${school.studentTeacherRatio}:1.` : ''}
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="faq-2">
                  <AccordionTrigger className="text-left hover:no-underline">
                    <span className="font-medium">What grades does {school.name} offer?</span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground leading-relaxed">
                      {school.name} serves {school.gradesOffered ? `grades ${school.gradesOffered}` : 'a range of grade levels'}.
                      {school.enrollment ? ` Total enrollment is ${school.enrollment.toLocaleString()} students.` : ''}
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="faq-3">
                  <AccordionTrigger className="text-left hover:no-underline">
                    <span className="font-medium">How do I apply to {school.name}?</span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground leading-relaxed">
                      {school.admissionsSelectivity
                        ? `${school.name} is considered ${school.admissionsSelectivity.toLowerCase()} in selectivity. `
                        : ''}
                      Contact the school directly to request admissions information, schedule a tour, and obtain an application.
                      {school.testingTypes && school.testingTypes.length > 0
                        ? ` Accepted entrance exams include: ${school.testingTypes.join(', ')}.`
                        : ''}
                      {school.hasFinancialAid ? ' Financial aid is available for qualifying families.' : ''}
                    </p>
                  </AccordionContent>
                </AccordionItem>

                {school.isReligious && (
                  <AccordionItem value="faq-4">
                    <AccordionTrigger className="text-left hover:no-underline">
                      <span className="font-medium">Do you have to be {school.religiousAffiliation} to attend {school.name}?</span>
                    </AccordionTrigger>
                    <AccordionContent>
                      <p className="text-muted-foreground leading-relaxed">
                        {school.name} is affiliated with the {school.religiousAffiliation} tradition.
                        Many religiously affiliated schools in NYC welcome students from all backgrounds, though religious studies may be part of the curriculum.
                        Contact the school directly to confirm their admissions policy regarding religious background.
                      </p>
                    </AccordionContent>
                  </AccordionItem>
                )}

                <AccordionItem value="faq-5">
                  <AccordionTrigger className="text-left hover:no-underline">
                    <span className="font-medium">What is the student-teacher ratio at {school.name}?</span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground leading-relaxed">
                      {school.studentTeacherRatio
                        ? `${school.name} has a student-to-teacher ratio of ${school.studentTeacherRatio}:1${school.teachersFte ? `, with approximately ${Math.round(school.teachersFte)} full-time equivalent teachers` : ''}.`
                        : `Student-teacher ratio data is not currently available for ${school.name}. Contact the school directly for this information.`}
                    </p>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="faq-6">
                  <AccordionTrigger className="text-left hover:no-underline">
                    <span className="font-medium">Is {school.name} coeducational?</span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground leading-relaxed">
                      {school.coedStatus === 'coed'
                        ? `Yes, ${school.name} is a coeducational school and admits both boys and girls.`
                        : school.coedStatus === 'male'
                        ? `No, ${school.name} is a single-sex school for boys only.`
                        : `No, ${school.name} is a single-sex school for girls only.`}
                    </p>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>}

      </main>

      <Footer />
    </div>
  );
}
