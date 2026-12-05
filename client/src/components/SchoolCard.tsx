import { schoolDisplayName } from "@shared/early-childhood";
import { isSpecializedHighSchool } from "@shared/specialized-high-schools";
import { isEarlyChildhoodOnly } from "@shared/school-utils";
import { schoolBorough } from "@shared/early-childhood";
import { useState, memo } from "react";
import { School, type TrendDirection } from "@shared/schema";
import { calculateOverallScore, getAssessmentConfidence, ASSESSMENT_PARTICIPATION_THRESHOLD, ASSESSMENT_MINIMUM_TESTED_COUNT, getScoreColor, getMetricColor, getQualityRatingLabel, getQualityRatingBadgeClasses, getSchoolUrl, isHighSchool, isPureHighSchool, isCombinedSchool } from "@shared/school-utils";
import { getBoroughFromDBN } from "@shared/boroughMapping";
import { METRIC_TOOLTIPS } from "@shared/metricHelp";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ChevronRight, Users, GraduationCap, MapPin, Info, Plus, Check, Home, TrendingUp, TrendingDown, Minus, BookOpen, Award, DollarSign, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FavoriteButton } from "./FavoriteButton";
import { useComparison } from "@/contexts/ComparisonContext";
import { Link } from "wouter";
import { CommuteTime } from "./CommuteTime";
import { ZonedSchoolBadge } from "./ZonedSchoolBadge";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useCheckout } from "@/hooks/useCheckout";
import { UpgradeModal } from "@/components/UpgradeModal";

interface SchoolCardProps {
  school: School;
  trend?: { direction: TrendDirection; changePercent: number; yearsAnalyzed: number };
}

function getTrendBadgeConfig(direction: TrendDirection) {
  switch (direction) {
    case 'improving':
      return {
        icon: TrendingUp,
        label: 'Improving',
        className: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700',
      };
    case 'declining':
      return {
        icon: TrendingDown,
        label: 'Declining',
        className: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-300 dark:border-red-700',
      };
    case 'stable':
      return {
        icon: Minus,
        label: 'Stable',
        className: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700',
      };
    default:
      return null;
  }
}

function getSchoolGradeLevelForZoning(school: School): "elementary" | "middle" | "high" | "combined" {
  const gradeBand = school.grade_band?.toLowerCase() || '';
  
  if (isCombinedSchool(school)) {
    return "combined";
  }
  
  if (isPureHighSchool(school)) {
    return "high";
  }
  
  if (gradeBand.includes('06') || gradeBand.includes('07') || gradeBand.includes('08') ||
      gradeBand.includes('6-') || gradeBand.includes('middle')) {
    if (!gradeBand.includes('k') && !gradeBand.includes('pk') && !gradeBand.includes('01') && !gradeBand.includes('02')) {
      return "middle";
    }
  }
  
  return "elementary";
}

export const SchoolCard = memo(function SchoolCard({ school, trend }: SchoolCardProps) {
  const { user } = useAuth();
  const { startCheckout } = useCheckout();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  
  // Check subscription status for premium features - wait for query to complete before showing upgrade prompts
  const { data: subscription, isFetched: subscriptionFetched } = useQuery<{
    status: string;
    plan: string;
  }>({
    queryKey: ["/api/subscription"],
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });
  
  // Check for premium access - includes recurring subscriptions and School Research Pass
  const isPremium = subscription?.status === "active" && 
    (subscription?.plan === "premium" || subscription?.plan === "season_pass");
  // Only show upgrade prompts after subscription query completes and user is NOT premium
  const showUpgradePrompt = subscriptionFetched && !isPremium;
  
  const overallScore = calculateOverallScore(school);
  const trendConfig = trend && trend.direction !== 'insufficient_data' ? getTrendBadgeConfig(trend.direction) : null;
  const scoreColor = getScoreColor(overallScore);
  const elaColor = getMetricColor(school.ela_proficiency ?? -1);
  const mathColor = getMetricColor(school.math_proficiency ?? -1);
  const borough = schoolBorough(school);
  const { addToComparison, removeFromComparison, isInComparison, comparedSchools, maxCompare } = useComparison();
  const { toast } = useToast();
  const inComparison = isInComparison(school.dbn);
  const canAddMore = comparedSchools.length < maxCompare;
  
  const isHS = isHighSchool(school);
  const hasLowAssessmentConfidence = !isHS && getAssessmentConfidence(school) === "low";
  const isPureHS = isPureHighSchool(school);
  const isCombined = isCombinedSchool(school);
  const hasHSData = isHS && school.graduation_rate_4yr !== null;
  const gradRateColor = hasHSData ? getMetricColor(school.graduation_rate_4yr!) : 'gray';
  const collegeReadyColor = hasHSData && school.college_readiness_rate ? getMetricColor(school.college_readiness_rate) : 'gray';
  
  // Determine if ELA/Math scores are valid (not placeholder 50/50 values)
  const hasValidELAMath = school.ela_proficiency !== 50 || school.math_proficiency !== 50;
  
  // For cards: Show ELA/Math if school has valid scores AND is not a pure high school
  // For pure high schools (9-12 only): Show Graduation Rate and SAT/College Readiness
  // For combined schools (K-12, 6-12) with valid ELA/Math: Show ELA/Math on card (detail panel shows both)
  const showELAMathOnCard = !isEarlyChildhoodOnly(school) && !isPureHS && hasValidELAMath;
  const showHSMetricsOnCard = isPureHS || (!hasValidELAMath && isHS);

  const colorMap: Record<string, string> = {
    green: "bg-emerald-500",
    yellow: "bg-yellow-500",
    purple: "bg-violet-500",
    red: "bg-red-500",
    gray: "bg-gray-400",
  };

  // Find best quality rating
  const ratings = [
    { type: 'instruction', value: school.quality_rating_instruction },
    { type: 'safety', value: school.quality_rating_safety },
    { type: 'family', value: school.quality_rating_family }
  ].filter(r => r.value);
  
  const bestRating = ratings.length > 0 
    ? ratings.sort((a, b) => {
        const order = { 'Excellent': 4, 'Good': 3, 'Fair': 2, 'Needs Improvement': 1 };
        return (order[b.value as keyof typeof order] || 0) - (order[a.value as keyof typeof order] || 0);
      })[0]
    : null;

  const handleCompareClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (inComparison) {
      removeFromComparison(school.dbn);
    } else {
      const result = addToComparison(school);
      if (!result.success && result.error) {
        // Wait for subscription check before showing appropriate message
        if (!subscriptionFetched) {
          // Subscription still loading - show generic message
          toast({
            title: "Please wait",
            description: "Checking your subscription status...",
          });
          return;
        }
        // Show upgrade modal for free users hitting limit
        if (!isPremium && comparedSchools.length >= maxCompare) {
          setShowUpgradeModal(true);
        } else {
          toast({
            title: "Comparison limit reached",
            description: result.error,
            variant: "destructive",
          });
        }
      }
    }
  };

  return (
    <Link href={getSchoolUrl(school)} data-testid={`link-school-${school.dbn}`}>
      <Card
        data-testid={`school-card-${school.dbn}`}
        className="overflow-visible hover-elevate active-elevate-2 transition-all"
      >
        <div className="p-6 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-2 mb-1">
              <h3 className="text-lg font-semibold text-foreground line-clamp-2 flex-1" data-testid={`text-school-name-${school.dbn}`}>
                {schoolDisplayName(school)}
              </h3>
              <FavoriteButton schoolDbn={school.dbn} variant="ghost" size="icon" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="text-xs" data-testid={`badge-dbn-${school.dbn}`}>
                {school.dbn}
              </Badge>
              {school.has_2k && <Badge variant="secondary">2-K</Badge>}
              {school.has_3k && (
                <Badge variant="outline" className="text-xs bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700" data-testid={`badge-3k-${school.dbn}`}>
                  3-K
                </Badge>
              )}
              {school.has_prek && (
                <Badge variant="outline" className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700" data-testid={`badge-prek-${school.dbn}`}>
                  Pre-K
                </Badge>
              )}
              {school.has_gifted_talented && (
                <Badge 
                  variant="outline" 
                  className={`text-xs ${
                    school.gt_program_type === 'citywide' 
                      ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700' 
                      : 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-300 dark:border-orange-700'
                  }`} 
                  data-testid={`badge-gt-${school.dbn}`}
                >
                  {school.gt_program_type === 'citywide' ? 'Citywide G&T' : 'G&T'}
                </Badge>
              )}
              {isSpecializedHighSchool(school.dbn) && (
                <Badge 
                  variant="outline" 
                  className="text-xs bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700" 
                  data-testid={`badge-specialized-${school.dbn}`}
                >
                  Specialized HS
                </Badge>
              )}
              {school.has_dual_language && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <Badge 
                        variant="outline" 
                        className="text-xs bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 border-teal-300 dark:border-teal-700" 
                        data-testid={`badge-dual-language-${school.dbn}`}
                      >
                        Dual Language
                      </Badge>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs" data-testid={`tooltip-dual-language-${school.dbn}`}>
                    <p className="text-sm">
                      {school.dual_language_languages?.length 
                        ? `Dual Language: ${school.dual_language_languages.join(', ')}`
                        : 'Dual Language Program Available'}
                    </p>
                  </TooltipContent>
                </Tooltip>
              )}
              {school.pta_fundraising_total && school.pta_fundraising_total > 0 && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <Badge 
                        variant="outline" 
                        className="text-xs gap-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-300 dark:border-green-700" 
                        data-testid={`badge-pta-${school.dbn}`}
                      >
                        <DollarSign className="w-3 h-3" />
                        {school.pta_fundraising_total >= 1000000 
                          ? `${(school.pta_fundraising_total / 1000000).toFixed(1)}M`
                          : school.pta_fundraising_total >= 1000 
                          ? `${Math.round(school.pta_fundraising_total / 1000)}K`
                          : school.pta_fundraising_total.toLocaleString()}
                      </Badge>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs" data-testid={`tooltip-pta-${school.dbn}`}>
                    <p className="text-sm font-medium mb-1">PTA Fundraising ({school.pta_fundraising_year})</p>
                    <p className="text-sm">
                      Total: ${school.pta_fundraising_total.toLocaleString()}
                      {school.pta_per_student && (
                        <> (${school.pta_per_student.toLocaleString()}/student)</>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Source: NYC DOE Local Law 171 Report</p>
                  </TooltipContent>
                </Tooltip>
              )}
              {school.iep_percent !== null && school.iep_percent >= 20 && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <Badge 
                        variant="outline" 
                        className="text-xs gap-1 bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 border-violet-300 dark:border-violet-700" 
                        data-testid={`badge-iep-${school.dbn}`}
                      >
                        <Users className="w-3 h-3" />
                        {school.iep_percent}% IEP
                      </Badge>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs" data-testid={`tooltip-iep-${school.dbn}`}>
                    <p className="text-sm font-medium mb-1">Special Education (IEP)</p>
                    <p className="text-sm">
                      {school.iep_percent}% of students have an Individualized Education Program (IEP), 
                      indicating experience serving students with disabilities.
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Higher IEP % may indicate more special education resources and experience.
                    </p>
                  </TooltipContent>
                </Tooltip>
              )}
              {school.economic_need_index !== null && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <Badge variant="outline" className="text-xs gap-1" data-testid={`badge-economic-${school.dbn}`}>
                        <Home className="w-3 h-3" />
                        {school.economic_need_index}% ENI
                      </Badge>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs" data-testid={`tooltip-economic-${school.dbn}`}>
                    <p className="text-sm">{METRIC_TOOLTIPS.economicNeedIndex.tooltip}</p>
                  </TooltipContent>
                </Tooltip>
              )}
              {bestRating && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <Badge 
                        variant="outline"
                        className={`text-xs ${getQualityRatingBadgeClasses(bestRating.value)}`}
                        data-testid={`badge-quality-${school.dbn}`}
                      >
                        {getQualityRatingLabel(bestRating.value)}
                      </Badge>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs" data-testid={`tooltip-quality-${school.dbn}`}>
                    <p className="text-sm">
                      Best Quality Rating: {bestRating.value} for {bestRating.type === 'instruction' ? 'Instruction' : bestRating.type === 'safety' ? 'Safety' : 'Family Engagement'}
                    </p>
                  </TooltipContent>
                </Tooltip>
              )}
              {trendConfig && subscriptionFetched && (
                isPremium ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div>
                        <Badge 
                          variant="outline"
                          className={`text-xs gap-1 ${trendConfig.className}`}
                          data-testid={`badge-trend-${school.dbn}`}
                        >
                          <trendConfig.icon className="w-3 h-3" />
                          {trendConfig.label}
                        </Badge>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs" data-testid={`tooltip-trend-${school.dbn}`}>
                      <p className="text-sm">
                        {trend!.direction === 'improving' 
                          ? `Test scores improved by ${Math.abs(trend!.changePercent)}% over ${trend!.yearsAnalyzed} years`
                          : trend!.direction === 'declining'
                          ? `Test scores declined by ${Math.abs(trend!.changePercent)}% over ${trend!.yearsAnalyzed} years`
                          : `Test scores remained stable over ${trend!.yearsAnalyzed} years (±5% change)`
                        }
                      </p>
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          startCheckout();
                        }}
                      >
                        <Badge 
                          variant="outline"
                          className="text-xs gap-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700 hover-elevate cursor-pointer"
                          data-testid={`badge-trend-premium-${school.dbn}`}
                        >
                          <Lock className="w-3 h-3" />
                          Trend
                        </Badge>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs" data-testid={`tooltip-trend-premium-${school.dbn}`}>
                      <p className="text-sm">
                        Historical trend analysis is a Premium feature. Click to upgrade and see if this school's performance is improving, declining, or stable.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                )
              )}
              <ZonedSchoolBadge 
                schoolDbn={school.dbn}
                gradeLevel={getSchoolGradeLevelForZoning(school)}
              />
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${colorMap[scoreColor]}`} data-testid={`indicator-score-${school.dbn}`} title={METRIC_TOOLTIPS.colorLegend[scoreColor].description} />
              <span className="text-4xl font-bold tabular-nums" data-testid={`score-overall-${school.dbn}`}>
                {overallScore < 0 ? "N/A" : overallScore}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-xs text-muted-foreground" data-testid={`text-score-label-${school.dbn}`}>
                {hasLowAssessmentConfidence ? "Withheld: limited participation" : overallScore < 0 ? (isEarlyChildhoodOnly(school) ? "Not applicable" : "Not available") : "Overall"}
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11 -m-3 p-0"
                    data-testid={`button-tooltip-overall-${school.dbn}`}
                    onClick={(e) => e.stopPropagation()}
                    aria-label="Overall score information"
                  >
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs" data-testid={`tooltip-overall-${school.dbn}`}>
                  <p className="text-sm">
                    {hasLowAssessmentConfidence
                      ? `This rating is withheld because test participation was below ${ASSESSMENT_PARTICIPATION_THRESHOLD}%, or fewer than ${ASSESSMENT_MINIMUM_TESTED_COUNT} students took ELA or Math when participation rates were unavailable. ELA: ${school.ela_participation_rate != null ? `${school.ela_participation_rate}% participation` : `${school.ela_tested_count ?? "N/A"} tested`}; Math: ${school.math_participation_rate != null ? `${school.math_participation_rate}% participation` : `${school.math_tested_count ?? "N/A"} tested`}.`
                      : overallScore < 0
                      ? "This school doesn't have the data needed to calculate a reliable overall score."
                      : METRIC_TOOLTIPS.overallScore.tooltip}
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>

        {isEarlyChildhoodOnly(school) ? (
          <p className="text-sm text-muted-foreground">K–12 academic metrics are not applicable to this provider.</p>
        ) : <div className="grid grid-cols-2 gap-3">
          {showHSMetricsOnCard && hasHSData ? (
            <>
              <div className="flex items-center gap-2 bg-muted/50 rounded-md p-3" data-testid={`container-gradrate-${school.dbn}`}>
                <div className={`w-2 h-2 rounded-full ${colorMap[gradRateColor]} shrink-0`} data-testid={`indicator-gradrate-${school.dbn}`} />
                <GraduationCap className="w-4 h-4 text-muted-foreground shrink-0" data-testid={`icon-gradrate-${school.dbn}`} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium tabular-nums" data-testid={`score-gradrate-${school.dbn}`}>{school.graduation_rate_4yr}%</div>
                  <div className="text-xs text-muted-foreground truncate" data-testid={`label-gradrate-${school.dbn}`}>Grad Rate</div>
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-11 w-11 -m-3 p-0 shrink-0"
                      data-testid={`button-tooltip-gradrate-${school.dbn}`}
                      onClick={(e) => e.stopPropagation()}
                      aria-label="Graduation rate information"
                    >
                      <Info className="h-3 w-3 text-muted-foreground" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs" data-testid={`tooltip-gradrate-${school.dbn}`}>
                    <p className="text-sm">4-year graduation rate: percentage of students who graduate within 4 years of entering high school.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              
              <div className="flex items-center gap-2 bg-muted/50 rounded-md p-3" data-testid={`container-sat-${school.dbn}`}>
                {school.college_readiness_rate ? (
                  <>
                    <div className={`w-2 h-2 rounded-full ${colorMap[collegeReadyColor]} shrink-0`} data-testid={`indicator-college-${school.dbn}`} />
                    <TrendingUp className="w-4 h-4 text-muted-foreground shrink-0" data-testid={`icon-college-${school.dbn}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium tabular-nums" data-testid={`score-college-${school.dbn}`}>{school.college_readiness_rate}%</div>
                      <div className="text-xs text-muted-foreground truncate" data-testid={`label-college-${school.dbn}`}>College Ready</div>
                    </div>
                  </>
                ) : school.sat_avg_total ? (
                  <>
                    <div className={`w-2 h-2 rounded-full bg-amber-400 shrink-0`} data-testid={`indicator-sat-${school.dbn}`} />
                    <BookOpen className="w-4 h-4 text-amber-600 shrink-0" data-testid={`icon-sat-${school.dbn}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium tabular-nums text-amber-600" data-testid={`score-sat-${school.dbn}`}>{school.sat_avg_total}</div>
                      <div className="text-xs text-amber-500 truncate" data-testid={`label-sat-${school.dbn}`}>SAT (2012 - outdated)</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-2 h-2 rounded-full bg-gray-400 shrink-0" />
                    <BookOpen className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-muted-foreground">N/A</div>
                      <div className="text-xs text-muted-foreground truncate">College Ready</div>
                    </div>
                  </>
                )}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-11 w-11 -m-3 p-0 shrink-0"
                      data-testid={`button-tooltip-sat-${school.dbn}`}
                      onClick={(e) => e.stopPropagation()}
                      aria-label="College readiness or SAT information"
                    >
                      <Info className="h-3 w-3 text-muted-foreground" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs" data-testid={`tooltip-sat-${school.dbn}`}>
                    <p className="text-sm">
                      {school.college_readiness_rate 
                        ? 'College & career readiness rate: percentage of students meeting college readiness standards.'
                        : school.sat_avg_total 
                        ? 'Historical SAT data from 2012. This data is outdated and may not reflect current school performance.'
                        : 'No college readiness data available for this school.'}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 bg-muted/50 rounded-md p-3" data-testid={`container-ela-${school.dbn}`}>
                <div className={`w-2 h-2 rounded-full ${colorMap[elaColor]} shrink-0`} data-testid={`indicator-ela-${school.dbn}`} />
                <GraduationCap className="w-4 h-4 text-muted-foreground shrink-0" data-testid={`icon-ela-${school.dbn}`} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium tabular-nums" data-testid={`score-ela-${school.dbn}`}>{school.ela_proficiency == null ? "N/A" : `${school.ela_proficiency}%`}</div>
                  <div className="text-xs text-muted-foreground truncate" data-testid={`label-ela-${school.dbn}`}>ELA</div>
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-11 w-11 -m-3 p-0 shrink-0"
                      data-testid={`button-tooltip-ela-${school.dbn}`}
                      onClick={(e) => e.stopPropagation()}
                      aria-label="ELA proficiency information"
                    >
                      <Info className="h-3 w-3 text-muted-foreground" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs" data-testid={`tooltip-ela-${school.dbn}`}>
                    <p className="text-sm">{METRIC_TOOLTIPS.elaProficiency.tooltip}</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              
              <div className="flex items-center gap-2 bg-muted/50 rounded-md p-3" data-testid={`container-math-${school.dbn}`}>
                <div className={`w-2 h-2 rounded-full ${colorMap[mathColor]} shrink-0`} data-testid={`indicator-math-${school.dbn}`} />
                <GraduationCap className="w-4 h-4 text-muted-foreground shrink-0" data-testid={`icon-math-${school.dbn}`} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium tabular-nums" data-testid={`score-math-${school.dbn}`}>{school.math_proficiency == null ? "N/A" : `${school.math_proficiency}%`}</div>
                  <div className="text-xs text-muted-foreground truncate" data-testid={`label-math-${school.dbn}`}>Math</div>
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-11 w-11 -m-3 p-0 shrink-0"
                      data-testid={`button-tooltip-math-${school.dbn}`}
                      onClick={(e) => e.stopPropagation()}
                      aria-label="Math proficiency information"
                    >
                      <Info className="h-3 w-3 text-muted-foreground" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs" data-testid={`tooltip-math-${school.dbn}`}>
                    <p className="text-sm">{METRIC_TOOLTIPS.mathProficiency.tooltip}</p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </>
          )}
        </div>

        }
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground pt-2 border-t">
          <div className="flex items-center gap-4 flex-wrap">
            {borough && (
              <span className="flex items-center gap-1" data-testid={`text-borough-${school.dbn}`}>
                <MapPin className="w-3 h-3" data-testid={`icon-borough-${school.dbn}`} />
                {borough}
              </span>
            )}
            <span data-testid={`text-district-${school.dbn}`}>District {school.district}</span>
            <span className="flex items-center gap-1" data-testid={`text-ratio-${school.dbn}`}>
              <Users className="w-3 h-3" data-testid={`icon-ratio-${school.dbn}`} />
              {school.student_teacher_ratio == null ? "Not available" : `${school.student_teacher_ratio}:1`}
            </span>
            <CommuteTime schoolDbn={school.dbn} compact data-testid={`commute-${school.dbn}`} />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant={inComparison ? "default" : "outline"}
              size="sm"
              onClick={handleCompareClick}
              disabled={!inComparison && !canAddMore}
              data-testid={`button-compare-${school.dbn}`}
              className="h-8"
            >
              {inComparison ? (
                <>
                  <Check className="w-3 h-3 mr-1" />
                  Added
                </>
              ) : (
                <>
                  <Plus className="w-3 h-3 mr-1" />
                  Compare
                </>
              )}
            </Button>
            <ChevronRight className="w-4 h-4" data-testid={`icon-chevron-${school.dbn}`} />
          </div>
          </div>
        </div>
      </Card>
      <UpgradeModal 
        open={showUpgradeModal} 
        onOpenChange={setShowUpgradeModal}
        trigger="comparison_limit"
      />
    </Link>
  );
});
