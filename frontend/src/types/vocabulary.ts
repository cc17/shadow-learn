export type ReviewGrade = "again" | "hard" | "good";

export type SavedWord = {
  id: string;
  word: string;
  category: string;
  context: string;
  phonetic?: string;
  partOfSpeech?: string;
  chinese?: string;
  definition?: string;
  example?: string;
  collocations?: string[];
  enrichmentStatus?: "pending" | "ready" | "unavailable";
  enrichmentAttemptedAt?: string;
  addedAt: string;
  nextReviewAt: string;
  intervalDays: number;
  repetitions: number;
  mastery: number;
};

export type VocabularyPlan = {
  dailyNew: number;
  dailyReview: number;
  durationDays: number;
};
