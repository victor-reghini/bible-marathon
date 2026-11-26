export type MoodType =
  | "inspired"
  | "peaceful"
  | "reflective"
  | "challenged"
  | "grateful"
  | "tired";

export type LogSource = "plan" | "manual";

export interface ReadingLog {
  id: string;
  userId: string;
  enrollmentId: string | null;
  planItemId: string | null;
  translationId: string;
  bookId: string;
  chapterStart: number;
  chapterEnd: number;
  verseStart: number | null;
  verseEnd: number | null;
  readDate: string; // YYYY-MM-DD
  mood: MoodType | null;
  comment: string | null;
  source: LogSource;
  createdAt: Date;
}
