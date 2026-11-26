import type { LogSource, MoodType, ReadingLog } from "../entities/reading-log";

export interface CreateReadingLogInput {
  userId: string;
  enrollmentId: string | null;
  planItemId: string | null;
  translationId: string;
  bookId: string;
  chapterStart: number;
  chapterEnd: number;
  verseStart: number | null;
  verseEnd: number | null;
  readDate: string;
  mood: MoodType | null;
  comment: string | null;
  source: LogSource;
}

export interface UpdateReadingLogInput {
  mood?: MoodType | null;
  comment?: string | null;
  readDate?: string;
  translationId?: string;
}

export interface ReadingLogFilter {
  translationId?: string;
  mood?: MoodType;
  bookId?: string;
  enrollmentId?: string;
  limit?: number;
  offset?: number;
}

export interface ReadingLogRepository {
  findById(id: string): Promise<ReadingLog | null>;
  findByUserId(userId: string, filter?: ReadingLogFilter): Promise<ReadingLog[]>;
  countByUserId(
    userId: string,
    filter?: Omit<ReadingLogFilter, "limit" | "offset">,
  ): Promise<number>;
  findByUserIds(userIds: string[]): Promise<ReadingLog[]>;
  findByEnrollmentId(enrollmentId: string): Promise<ReadingLog[]>;
  findByEnrollmentAndItem(enrollmentId: string, planItemId: string): Promise<ReadingLog | null>;
  create(input: CreateReadingLogInput): Promise<ReadingLog>;
  update(id: string, input: UpdateReadingLogInput): Promise<ReadingLog>;
  delete(id: string): Promise<void>;
  deleteByUserId(userId: string): Promise<number>;
}
