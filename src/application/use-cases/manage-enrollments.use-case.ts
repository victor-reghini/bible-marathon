import type { PlanEnrollment } from "@/domain/entities/enrollment";
import type { ReadingLog } from "@/domain/entities/reading-log";
import type { PlanItem, ReadingPlan } from "@/domain/entities/reading-plan";
import { DomainError } from "@/domain/errors/domain-error";
import type { BibleRepository } from "@/domain/repositories/bible.repository";
import type { EnrollmentRepository } from "@/domain/repositories/enrollment.repository";
import type { ReadingLogRepository } from "@/domain/repositories/reading-log.repository";
import type { ReadingPlanRepository } from "@/domain/repositories/reading-plan.repository";
import { CompletionForecastService } from "@/domain/services/completion-forecast.service";
import {
  PlanScheduleService,
  type RecalculationStrategy,
} from "@/domain/services/plan-schedule.service";
import { addDaysIso, getTodayIsoLocal } from "@/domain/value-objects/date-utils";
import type { CompletionForecast } from "@/domain/value-objects/metrics";

export interface EnrollmentDetailDto {
  enrollment: PlanEnrollment;
  plan: ReadingPlan;
  translation: { id: string; code: string; name: string };
  forecast: CompletionForecast;
  items: Array<
    PlanItem & {
      scheduledDate: string | null;
      isCompleted: boolean;
      log: ReadingLog | null;
    }
  >;
}

export class ManageEnrollmentsUseCase {
  constructor(
    private readonly enrollmentRepo: EnrollmentRepository,
    private readonly planRepo: ReadingPlanRepository,
    private readonly bibleRepo: BibleRepository,
    private readonly logRepo: ReadingLogRepository,
    private readonly scheduleService = new PlanScheduleService(),
    private readonly forecastService = new CompletionForecastService(),
  ) {}

  async enroll(
    userId: string,
    input: {
      planId: string;
      translationId: string;
      startDate: string;
      isDated?: boolean;
    },
  ): Promise<PlanEnrollment> {
    const plan = await this.planRepo.findById(input.planId);
    if (!plan) {
      throw new DomainError("Plano de leitura não encontrado.", "NOT_FOUND");
    }
    if (!plan.isPublic && plan.ownerId !== userId) {
      throw new DomainError(
        "Este plano é privado e pertence a outro usuário.",
        "FORBIDDEN",
      );
    }

    const translation = await this.bibleRepo.findTranslationById(input.translationId);
    if (!translation) {
      throw new DomainError("Tradução bíblica não encontrada.", "NOT_FOUND");
    }

    const useDated = input.isDated ?? plan.isDated;
    let targetEndDate: string | null = null;
    if (useDated) {
      const items = await this.planRepo.findItemsByPlanId(plan.id);
      const maxDay = items.reduce(
        (m, i) => (i.dayNumber && i.dayNumber > m ? i.dayNumber : m),
        plan.totalDays ?? Math.max(1, items.length),
      );
      targetEndDate = addDaysIso(input.startDate, Math.max(0, maxDay - 1));
    }

    return this.enrollmentRepo.create({
      userId,
      planId: plan.id,
      translationId: translation.id,
      startDate: input.startDate,
      targetEndDate,
      isDated: useDated,
    });
  }

  async getDetail(
    enrollmentId: string,
    userId: string,
    todayIso = getTodayIsoLocal(),
  ): Promise<EnrollmentDetailDto> {
    const enrollment = await this.enrollmentRepo.findById(enrollmentId);
    if (!enrollment) {
      throw new DomainError("Inscrição no plano não encontrada.", "NOT_FOUND");
    }
    if (enrollment.userId !== userId) {
      throw new DomainError("Acesso negado a esta inscrição.", "FORBIDDEN");
    }

    const [planWithItems, logs, translation] = await Promise.all([
      this.planRepo.findByIdWithItems(enrollment.planId),
      this.logRepo.findByEnrollmentId(enrollment.id),
      this.bibleRepo.findTranslationById(enrollment.translationId),
    ]);

    if (!planWithItems) {
      throw new DomainError("Plano associado não encontrado.", "NOT_FOUND");
    }

    const logByItemId = new Map<string, ReadingLog>();
    for (const log of logs) {
      if (log.planItemId && !logByItemId.has(log.planItemId)) {
        logByItemId.set(log.planItemId, log);
      }
    }

    const forecast = this.forecastService.calculateForecast(
      enrollment,
      planWithItems.items,
      logs,
      todayIso,
    );

    const items = planWithItems.items.map((item) => {
      const log = logByItemId.get(item.id) ?? null;
      return {
        ...item,
        scheduledDate: this.scheduleService.getScheduledDateForItem(enrollment, item),
        isCompleted: log !== null,
        log,
      };
    });

    return {
      enrollment,
      plan: planWithItems.plan,
      translation: translation
        ? { id: translation.id, code: translation.code, name: translation.name }
        : { id: enrollment.translationId, code: "-", name: "Tradução" },
      forecast,
      items,
    };
  }

  async recalculate(
    enrollmentId: string,
    userId: string,
    strategy: RecalculationStrategy,
    todayIso = getTodayIsoLocal(),
  ): Promise<{
    enrollment: PlanEnrollment;
    forecast: CompletionForecast;
  }> {
    const enrollment = await this.enrollmentRepo.findById(enrollmentId);
    if (!enrollment) {
      throw new DomainError("Inscrição no plano não encontrada.", "NOT_FOUND");
    }
    if (enrollment.userId !== userId) {
      throw new DomainError("Acesso negado a esta inscrição.", "FORBIDDEN");
    }

    const [items, logs] = await Promise.all([
      this.planRepo.findItemsByPlanId(enrollment.planId),
      this.logRepo.findByEnrollmentId(enrollment.id),
    ]);

    const completedIds = new Set(
      logs.map((l) => l.planItemId).filter((id): id is string => Boolean(id)),
    );

    const result = this.scheduleService.recalculateSchedule(
      enrollment,
      items,
      completedIds,
      todayIso,
      strategy,
    );

    const updated = await this.enrollmentRepo.update(enrollment.id, {
      scheduleOverrides: result.scheduleOverrides,
      targetEndDate: result.newTargetEndDate,
    });

    const forecast = this.forecastService.calculateForecast(
      updated,
      items,
      logs,
      todayIso,
    );

    return { enrollment: updated, forecast };
  }

  async updateEnrollment(
    enrollmentId: string,
    userId: string,
    input: {
      translationId?: string;
      status?: "active" | "completed" | "paused";
      startDate?: string;
    },
  ): Promise<PlanEnrollment> {
    const enrollment = await this.enrollmentRepo.findById(enrollmentId);
    if (!enrollment) {
      throw new DomainError("Inscrição não encontrada.", "NOT_FOUND");
    }
    if (enrollment.userId !== userId) {
      throw new DomainError("Acesso negado.", "FORBIDDEN");
    }
    return this.enrollmentRepo.update(enrollmentId, input);
  }

  async deleteEnrollment(enrollmentId: string, userId: string): Promise<void> {
    const enrollment = await this.enrollmentRepo.findById(enrollmentId);
    if (!enrollment) {
      throw new DomainError("Inscrição não encontrada.", "NOT_FOUND");
    }
    if (enrollment.userId !== userId) {
      throw new DomainError("Acesso negado.", "FORBIDDEN");
    }
    await this.enrollmentRepo.delete(enrollmentId);
  }
}
