import { useEffect, useMemo, useState } from "react";
import { fetchUserState, lookupVocabulary, saveVocabularyState } from "../services/videoApi";
import type { ReviewGrade, SavedWord, VocabularyPlan } from "../types/vocabulary";

const WORDS_KEY = "shadow-vocabulary";
const CATEGORIES_KEY = "shadow-vocabulary-categories";
const PLAN_KEY = "shadow-vocabulary-plan";
const DEFAULT_CATEGORIES = ["生活", "四级词汇", "六级词汇"];
const DEFAULT_PLAN: VocabularyPlan = { dailyNew: 8, dailyReview: 20, durationDays: 90 };
const RETRY_AFTER_MS = 5 * 60 * 1000;

function isDefaultPlan(plan: VocabularyPlan): boolean {
  return (
    plan.dailyNew === DEFAULT_PLAN.dailyNew &&
    plan.dailyReview === DEFAULT_PLAN.dailyReview &&
    plan.durationDays === DEFAULT_PLAN.durationDays
  );
}

function isDefaultCategories(categories: string[]): boolean {
  return JSON.stringify(categories) === JSON.stringify(DEFAULT_CATEGORIES);
}

function readStored<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

export function useVocabulary(accessToken: string) {
  const [words, setWords] = useState<SavedWord[]>(() => readStored(WORDS_KEY, []));
  const [categories, setCategories] = useState<string[]>(() => readStored(CATEGORIES_KEY, DEFAULT_CATEGORIES));
  const [plan, setPlanState] = useState<VocabularyPlan>(() => readStored(PLAN_KEY, DEFAULT_PLAN));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => localStorage.setItem(WORDS_KEY, JSON.stringify(words)), [words]);
  useEffect(() => localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories)), [categories]);
  useEffect(() => localStorage.setItem(PLAN_KEY, JSON.stringify(plan)), [plan]);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    fetchUserState(accessToken)
      .then((state) => {
        if (cancelled) return;
        const localWords = readStored<SavedWord[]>(WORDS_KEY, []);
        const localCategories = readStored<string[]>(CATEGORIES_KEY, DEFAULT_CATEGORIES);
        const localPlan = readStored<VocabularyPlan>(PLAN_KEY, DEFAULT_PLAN);
        const remoteHasData = (
          state.vocabulary.words.length > 0 ||
          !isDefaultCategories(state.vocabulary.categories) ||
          !isDefaultPlan(state.vocabulary.plan)
        );
        const localHasData = (
          localWords.length > 0 ||
          !isDefaultCategories(localCategories) ||
          !isDefaultPlan(localPlan)
        );
        const next = remoteHasData || !localHasData
          ? state.vocabulary
          : { words: localWords, categories: localCategories, plan: localPlan };
        setWords(next.words);
        setCategories(next.categories.length ? next.categories : DEFAULT_CATEGORIES);
        setPlanState(next.plan ?? DEFAULT_PLAN);
        setHydrated(true);
        if (!remoteHasData && localHasData) {
          saveVocabularyState(accessToken, next).catch(() => undefined);
        }
      })
      .catch(() => setHydrated(true));
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken || !hydrated) return;
    const timeout = window.setTimeout(() => {
      saveVocabularyState(accessToken, { words, categories, plan }).catch(() => undefined);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [accessToken, categories, hydrated, plan, words]);

  useEffect(() => {
    if (!accessToken || !hydrated) return;
    if (words.some((item) => item.enrichmentStatus === "pending")) return;
    const target = words.find((item) => {
      if (!item.enrichmentStatus) return true;
      if (item.enrichmentStatus !== "unavailable") return false;
      if (!item.enrichmentAttemptedAt) return true;
      return Date.now() - new Date(item.enrichmentAttemptedAt).getTime() >= RETRY_AFTER_MS;
    });
    if (!target) return;
    setWords((current) => current.map((item) => (
      item.id === target.id
        ? { ...item, enrichmentStatus: "pending", enrichmentAttemptedAt: new Date().toISOString() }
        : item
    )));
    lookupVocabulary(target.word, target.context, accessToken)
      .then((details) => {
        setWords((current) => current.map((item) => (
          item.id === target.id ? { ...item, ...details } : item
        )));
      })
      .catch(() => {
        setWords((current) => current.map((item) => (
          item.id === target.id ? { ...item, enrichmentStatus: "unavailable" } : item
        )));
      });
  }, [accessToken, words]);

  const dueWords = useMemo(() => {
    const now = Date.now();
    return words
      .filter((item) => new Date(item.nextReviewAt).getTime() <= now)
      .sort((a, b) => a.nextReviewAt.localeCompare(b.nextReviewAt));
  }, [words]);

  function addWord(word: string, context: string, category: string) {
    const normalized = word.toLowerCase().replace(/[^a-z']/g, "");
    if (!normalized) return;
    setWords((current) => {
      if (current.some((item) => item.word === normalized)) return current;
      const now = new Date().toISOString();
      return [...current, {
        id: `${normalized}-${Date.now()}`,
        word: normalized,
        category,
        context,
        enrichmentStatus: undefined,
        addedAt: now,
        nextReviewAt: now,
        intervalDays: 0,
        repetitions: 0,
        mastery: 0
      }];
    });
  }

  function removeWord(id: string) {
    setWords((current) => current.filter((item) => item.id !== id));
  }

  function retryEnrichment(id: string) {
    setWords((current) => current.map((item) => (
      item.id === id
        ? { ...item, enrichmentStatus: undefined, enrichmentAttemptedAt: undefined }
        : item
    )));
  }

  function moveWord(id: string, category: string) {
    setWords((current) => current.map((item) => item.id === id ? { ...item, category } : item));
  }

  function reviewWord(id: string, grade: ReviewGrade) {
    setWords((current) => current.map((item) => {
      if (item.id !== id) return item;
      const nextInterval = grade === "again"
        ? 0
        : grade === "hard"
          ? Math.max(1, Math.round(item.intervalDays * 1.4) || 1)
          : item.repetitions === 0
            ? 2
            : Math.max(3, Math.round(item.intervalDays * 2.3));
      const delayMs = grade === "again" ? 10 * 60 * 1000 : nextInterval * 24 * 60 * 60 * 1000;
      const masteryDelta = grade === "again" ? -12 : grade === "hard" ? 8 : 18;
      return {
        ...item,
        intervalDays: nextInterval,
        repetitions: item.repetitions + 1,
        mastery: Math.min(100, Math.max(0, item.mastery + masteryDelta)),
        nextReviewAt: new Date(Date.now() + delayMs).toISOString()
      };
    }));
  }

  function addCategory(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    setCategories((current) => current.includes(trimmed) ? current : [...current, trimmed]);
  }

  function setPlan(next: VocabularyPlan) {
    setPlanState({
      dailyNew: Math.max(1, next.dailyNew),
      dailyReview: Math.max(1, next.dailyReview),
      durationDays: Math.max(7, next.durationDays)
    });
  }

  return {
    addCategory,
    addWord,
    categories,
    dueWords,
    moveWord,
    plan,
    removeWord,
    retryEnrichment,
    reviewWord,
    setPlan,
    words
  };
}
