import type { PlanEnrollment } from "../entities/enrollment";
import type { ReadingLog } from "../entities/reading-log";
import type { PlanItem, ReadingPlan } from "../entities/reading-plan";
import type {
  CommunityMember,
  CommunityMemberMetric,
  CommunityMetrics,
  CommunityPlanMetric,
} from "../entities/community";
import { addDaysIso } from "../value-objects/date-utils";
import { CompletionForecastService } from "./completion-forecast.service";
import { ProgressCalculatorService } from "./progress-calculator.service";

export class CommunityMetricsService {
  constructor(
    private readonly forecastService = new CompletionForecastService(),
    private readonly progressCalculator = new ProgressCalculatorService(),
  ) {}

  calculateCommunityMetrics(input: {
    members: Array<CommunityMember & { displayName: string }>;
    sharedPlans: ReadingPlan[];
    enrollments: PlanEnrollment[];
    itemsByPlanId: Map<string, PlanItem[]>;
    logsByUserId: Map<string, ReadingLog[]>;
    todayIso: string;
  }): CommunityMetrics {
    const sharedPlanIds = new Set(input.sharedPlans.map((p) => p.id));
    const memberIds = new Set(input.members.map((m) => m.userId));

    const relevantEnrollments = input.enrollments.filter(
      (e) => sharedPlanIds.has(e.planId) && memberIds.has(e.userId),
    );

    const sevenDaysAgo = addDaysIso(input.todayIso, -6);
    const enrollmentForecasts = new Map<
      string,
      ReturnType<CompletionForecastService["calculateForecast"]>
    >();

    let datedEnrollmentsCount = 0;
    let delayedCount = 0;
    let onTimeCount = 0;
    let completedCount = 0;
    let percentSum = 0;

    for (const enr of relevantEnrollments) {
      const items = input.itemsByPlanId.get(enr.planId) ?? [];
      const userLogs = input.logsByUserId.get(enr.userId) ?? [];
      const logsForEnr = userLogs.filter((l) => l.enrollmentId === enr.id);
      const forecast = this.forecastService.calculateForecast(
        enr,
        items,
        logsForEnr,
        input.todayIso,
      );
      enrollmentForecasts.set(enr.id, forecast);
      percentSum += forecast.percentComplete;

      if (enr.status === "completed" || forecast.scheduleStatus === "completed") {
        completedCount++;
      }

      if (enr.isDated) {
        datedEnrollmentsCount++;
        if (forecast.scheduleStatus === "behind") {
          delayedCount++;
        } else {
          onTimeCount++;
        }
      }
    }

    const perPlanMetrics: CommunityPlanMetric[] = input.sharedPlans.map((plan) => {
      const planEnrs = relevantEnrollments.filter((e) => e.planId === plan.id);
      let planCompleted = 0;
      let planPercentSum = 0;
      let planDated = 0;
      let planDelayed = 0;
      let planOnTime = 0;

      for (const enr of planEnrs) {
        const f = enrollmentForecasts.get(enr.id);
        if (!f) continue;
        planPercentSum += f.percentComplete;
        if (enr.status === "completed" || f.scheduleStatus === "completed") {
          planCompleted++;
        }
        if (enr.isDated) {
          planDated++;
          if (f.scheduleStatus === "behind") planDelayed++;
          else planOnTime++;
        }
      }

      return {
        planId: plan.id,
        planTitle: plan.title,
        participantsCount: planEnrs.length,
        completedCount: planCompleted,
        completionRate:
          planEnrs.length > 0
            ? Math.round((planPercentSum / planEnrs.length) * 10) / 10
            : 0,
        onTimePercentage:
          planDated > 0 ? Math.round((planOnTime / planDated) * 1000) / 10 : 0,
        delayedPercentage:
          planDated > 0 ? Math.round((planDelayed / planDated) * 1000) / 10 : 0,
      };
    });

    const participatingUserIds = new Set(relevantEnrollments.map((e) => e.userId));
    let perseverantCount = 0;
    let streakSum = 0;

    const memberSummaries: CommunityMemberMetric[] = input.members.map((member) => {
      const userEnrs = relevantEnrollments.filter((e) => e.userId === member.userId);
      const userLogs = input.logsByUserId.get(member.userId) ?? [];
      const streak = this.progressCalculator.calculateReadingStreak(
        userLogs,
        input.todayIso,
      );
      const perseverant = userLogs.some(
        (l) => l.readDate >= sevenDaysAgo && l.readDate <= input.todayIso,
      );

      if (participatingUserIds.has(member.userId)) {
        if (perseverant) perseverantCount++;
        streakSum += streak;
      }

      let activePlansCount = 0;
      let completedPlansCount = 0;
      let memberPercentSum = 0;
      let hasBehind = false;
      let hasAhead = false;
      let hasOnTrack = false;

      for (const enr of userEnrs) {
        const f = enrollmentForecasts.get(enr.id);
        if (!f) continue;
        memberPercentSum += f.percentComplete;
        if (enr.status === "completed" || f.scheduleStatus === "completed") {
          completedPlansCount++;
        } else {
          activePlansCount++;
          if (f.scheduleStatus === "behind") hasBehind = true;
          else if (f.scheduleStatus === "ahead") hasAhead = true;
          else hasOnTrack = true;
        }
      }

      let status: CommunityMemberMetric["status"] = "no_plan";
      if (userEnrs.length > 0) {
        if (activePlansCount === 0 && completedPlansCount > 0) status = "completed";
        else if (hasBehind) status = "behind";
        else if (hasAhead) status = "ahead";
        else if (hasOnTrack) status = "on_track";
        else status = "on_track";
      }

      return {
        userId: member.userId,
        displayName: member.displayName,
        joinedAt: member.joinedAt,
        activePlansCount,
        completedPlansCount,
        averageProgressPercent:
          userEnrs.length > 0
            ? Math.round((memberPercentSum / userEnrs.length) * 10) / 10
            : 0,
        currentStreakDays: streak,
        perseverantLast7Days: perseverant,
        status,
      };
    });

    const participatingMembers = participatingUserIds.size;

    return {
      totalMembers: input.members.length,
      participatingMembers,
      totalEnrollmentsCount: relevantEnrollments.length,
      completedEnrollmentsCount: completedCount,
      delayedPercentage:
        datedEnrollmentsCount > 0
          ? Math.round((delayedCount / datedEnrollmentsCount) * 1000) / 10
          : 0,
      onTimePercentage:
        datedEnrollmentsCount > 0
          ? Math.round((onTimeCount / datedEnrollmentsCount) * 1000) / 10
          : 0,
      perseverancePercentage:
        participatingMembers > 0
          ? Math.round((perseverantCount / participatingMembers) * 1000) / 10
          : 0,
      averageStreakDays:
        participatingMembers > 0
          ? Math.round((streakSum / participatingMembers) * 10) / 10
          : 0,
      planCompletionRate:
        relevantEnrollments.length > 0
          ? Math.round((percentSum / relevantEnrollments.length) * 10) / 10
          : 0,
      perPlanMetrics,
      memberSummaries,
    };
  }
}
