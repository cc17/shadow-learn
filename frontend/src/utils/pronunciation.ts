export type PronunciationWord = {
  word: string;
  matched: boolean;
};

export type PronunciationResult = {
  score: number;
  matchedWords: number;
  totalWords: number;
  words: PronunciationWord[];
  feedback: string;
  missingWords: string[];
  extraWords: string[];
};

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) ?? [];
}

export function scorePronunciation(target: string, spoken: string): PronunciationResult {
  const targetWords = tokenize(target);
  const spokenWords = tokenize(spoken);
  const rows = targetWords.length + 1;
  const columns = spokenWords.length + 1;
  const matrix = Array.from({ length: rows }, () => Array<number>(columns).fill(0));

  for (let row = 1; row < rows; row += 1) {
    for (let column = 1; column < columns; column += 1) {
      matrix[row][column] = targetWords[row - 1] === spokenWords[column - 1]
        ? matrix[row - 1][column - 1] + 1
        : Math.max(matrix[row - 1][column], matrix[row][column - 1]);
    }
  }

  const matchedIndexes = new Set<number>();
  const matchedSpokenIndexes = new Set<number>();
  let row = targetWords.length;
  let column = spokenWords.length;
  while (row > 0 && column > 0) {
    if (targetWords[row - 1] === spokenWords[column - 1]) {
      matchedIndexes.add(row - 1);
      matchedSpokenIndexes.add(column - 1);
      row -= 1;
      column -= 1;
    } else if (matrix[row - 1][column] >= matrix[row][column - 1]) {
      row -= 1;
    } else {
      column -= 1;
    }
  }

  const matchedWords = matchedIndexes.size;
  const recall = targetWords.length ? matchedWords / targetWords.length : 0;
  const precision = spokenWords.length ? matchedWords / spokenWords.length : 0;
  const score = recall + precision
    ? Math.round((2 * recall * precision / (recall + precision)) * 100)
    : 0;

  let feedback = "Try again slowly and keep the sentence rhythm.";
  if (score >= 90) feedback = "Excellent match. Your wording and rhythm are landing.";
  else if (score >= 75) feedback = "Strong take. Polish the highlighted words once more.";
  else if (score >= 50) feedback = "Good start. Focus on the missing words, not speed.";

  return {
    score,
    matchedWords,
    totalWords: targetWords.length,
    words: targetWords.map((word, index) => ({ word, matched: matchedIndexes.has(index) })),
    feedback,
    missingWords: targetWords.filter((_, index) => !matchedIndexes.has(index)),
    extraWords: spokenWords.filter((_, index) => !matchedSpokenIndexes.has(index))
  };
}
