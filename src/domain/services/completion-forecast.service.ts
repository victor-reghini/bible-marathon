import type { PlanEnrollment } from "../entities/enrollment";
import type { PlanItem } from "../entities/reading-plan";
import type { ReadingLog } from "../entities/reading-log";
import { addDaysIso, diffDaysIso } from "../value-objects/date-utils";
import type { CompletionForecast, PaceBasis, ScheduleStatus } from "../value-objects/metrics";
import { PlanScheduleService } from "./plan-schedule.service";

export class CompletionForecastService {
  constructor(private readonly scheduleService = new PlanScheduleService()) {}

  calculateForecast(
    enrollment: PlanEnrollment,
    items: PlanItem[],
    logsForEnrollment: ReadingLog[],
    todayIso: string,
  ): CompletionForecast {
    const totalItemsCount = items.length;
    const completedItemIds = new Set(
      logsForEnrollment
        .map((l) => l.planItemId)
        .filter((id): id is string => Boolean(id)),
    );

    const completedItemsCount = items.filter((item) =>
      completedItemIds.has(item.id),
    ).length;
    const remainingItemsCount = Math.max(0, totalItemsCount - completedItemsCount);
    const percentComplete =
      totalItemsCount > 0
        ? Math.round((completedItemsCount / totalItemsCount) * 1000) / 10
        : 0;

    const completedLogs = logsForEnrollment.filter((l) =>
      l.planItemId ? completedItemIds.has(l.planItemId) : false,
    );

    const completedChapters = completedLogs.reduce(
      (sum, log) => sum + Math.max(1, log.chapterEnd - log.chapterStart + 1),
      0,
    );

    const firstActivityDate =
      completedLogs.length > 0
        ? completedLogs.reduce(
            (min, l) => (l.readDate < min ? l.readDate : min),
            completedLogs[0].readDate,
          )
        : enrollment.startDate;

    const effectiveStart =
      firstActivityDate < enrollment.startDate ? firstActivityDate : enrollment.startDate;
    const activeElapsedDays = Math.max(1, diffDaysIso(effectiveStart, todayIso) + 1);

    const averageItemsPerDay =
      completedItemsCount > 0
        ? Math.round((completedItemsCount / activeElapsedDays) * 100) / 100
        : 0;
    const averageChaptersPerDay =
      completedChapters > 0
        ? Math.round((completedChapters / activeElapsedDays) * 100) / 100
        : 0;

    // Derive plannedEndDate for dated plans
    let plannedEndDate = enrollment.targetEndDate;
    if (enrollment.isDated && !plannedEndDate && items.length > 0) {
      let maxDate: string | null = null;
      for (const item of items) {
        const dt = this.scheduleService.getScheduledDateForItem(enrollment, item);
        if (dt && (!maxDate || dt > maxDate)) {
          maxDate = dt;
        }
      }
      plannedEndDate = maxDate;
    }

    if (totalItemsCount > 0 && remainingItemsCount === 0) {
      const lastReadDate =
        completedLogs.length > 0
          ? completedLogs.reduce(
              (max, l) => (l.readDate > max ? l.readDate : max),
              completedLogs[0].readDate,
            )
          : todayIso;

      return {
        completedItemsCount,
        totalItemsCount,
        remainingItemsCount: 0,
        percentComplete: 100,
        averageItemsPerDay,
        averageChaptersPerDay,
        projectedEndDate: lastReadDate,
        plannedEndDate,
        scheduleStatus: "completed",
        daysDelta: 0,
        behindItemsCount: 0,
        aheadItemsCount: 0,
        paceBasis: "completed",
        needsRecalculation: false,
      };
    }

    // Check behind/ahead items when plan is dated
    let behindItemsCount = 0;
    let aheadItemsCount = 0;
    if (enrollment.isDated) {
      for (const item of items) {
        const scheduledDate = this.scheduleService.getScheduledDateForItem(
          enrollment,
          item,
        );
        if (!scheduledDate) continue;
        const isDone = completedItemIds.has(item.id);
        if (!isDone && scheduledDate < todayIso) {
          behindItemsCount++;
        } else if (isDone && scheduledDate > todayIso) {
          aheadItemsCount++;
        }
      }
    }

    // Determine pace used for projection
    let pacePerDay = averageItemsPerDay;
    let paceBasis: PaceBasis = "actual_pace";

    if (pacePerDay <= 0) {
      if (enrollment.isDated && plannedEndDate) {
        const plannedSpan = Math.max(
          1,
          diffDaysIso(enrollment.startDate, plannedEndDate) + 1,
        );
        pacePerDay = Math.max(totalItemsCount / plannedSpan, 0.25);
        paceBasis = "planned_pace";
      } else {
        pacePerDay = 1;
        paceBasis = "default_assumption";
      }
    }

    const daysNeeded = Math.max(1, Math.ceil(remainingItemsCount / pacePerDay));
    const baseForecastDate =
      todayIso < enrollment.startDate ? enrollment.startDate : todayIso;
    const projectedEndDate =
      totalItemsCount > 0
        ? addDaysIso(baseForecastDate, Math.max(0, daysNeeded - 1))
        : null;

    let scheduleStatus: ScheduleStatus = enrollment.isDated ? "on_track" : "flexible";
    let daysDelta = 0;

    if (enrollment.isDated) {
      if (behindItemsCount > 0) {
        scheduleStatus = "behind";
        daysDelta = -behindItemsCount;
      } else if (aheadItemsCount > 0) {
        scheduleStatus = "ahead";
        daysDelta = aheadItemsCount;
      } else {
        scheduleStatus = "on_track";
        daysDelta = 0;
      }
    }

    return {
      completedItemsCount,
      totalItemsCount,
      remainingItemsCount,
      percentComplete,
      averageItemsPerDay,
      averageChaptersPerDay,
      projectedEndDate,
      plannedEndDate,
      scheduleStatus,
      daysDelta,
      behindItemsCount,
      aheadItemsCount,
      paceBasis,
      needsRecalculation:
        enrollment.isDated && (behindItemsCount > 0 || aheadItemsCount >= 2),
    };
  }
}
