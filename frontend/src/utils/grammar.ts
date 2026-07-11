export type GrammarInsight = {
  pattern: string;
  tense: string;
  chunks: { label: string; text: string }[];
  tips: string[];
};

const CONNECTORS = new Set(["because", "although", "when", "while", "if", "that", "which", "who", "so", "but", "and"]);
const AUXILIARIES = new Set(["am", "is", "are", "was", "were", "be", "been", "being", "do", "does", "did", "have", "has", "had", "can", "could", "will", "would", "should", "may", "might", "must"]);
const MODALS = new Set(["can", "could", "will", "would", "should", "may", "might", "must"]);
const COMMON_PAST = new Set(["was", "were", "did", "had", "went", "got", "made", "said", "saw", "came", "took", "thought", "knew", "found"]);

function inferTense(words: string[], lower: string[]): string {
  const hasIng = lower.some((word) => word.endsWith("ing"));
  const hasPastParticiple = lower.some((word) => word.endsWith("ed") || COMMON_PAST.has(word));
  if (lower.includes("will") || lower.includes("going") && lower.includes("to")) return "将来表达";
  if (lower.some((word) => MODALS.has(word))) return "情态动词结构";
  if ((lower.includes("has") || lower.includes("have")) && hasPastParticiple) return "现在完成时";
  if (lower.includes("had") && hasPastParticiple) return "过去完成时";
  if (lower.some((word) => ["am", "is", "are"].includes(word)) && hasIng) return "现在进行时";
  if (lower.some((word) => ["was", "were"].includes(word)) && hasIng) return "过去进行时";
  if (lower.includes("did") || lower.some((word) => word.endsWith("ed") || COMMON_PAST.has(word))) return "一般过去时";
  if (lower.includes("do") || lower.includes("does") || words.length <= 5) return "一般现在时 / 事实陈述";
  return "一般现在时或口语省略结构";
}

export function analyzeGrammar(sentence: string): GrammarInsight {
  const words = sentence.match(/[A-Za-z]+(?:['’][A-Za-z]+)?/g) ?? [];
  if (!words.length) return { pattern: "等待当前句", tense: "等待台词", chunks: [], tips: ["播放或选择一句字幕后查看结构。"] };

  const lower = words.map((word) => word.toLowerCase());
  const connectorIndex = lower.findIndex((word, index) => index > 1 && CONNECTORS.has(word));
  const auxiliaryIndex = lower.findIndex((word) => AUXILIARIES.has(word));
  const tense = inferTense(words, lower);
  const chunks: GrammarInsight["chunks"] = [];

  if (connectorIndex > 0) {
    chunks.push({ label: "主句", text: words.slice(0, connectorIndex).join(" ") });
    chunks.push({ label: `${words[connectorIndex]} 从句`, text: words.slice(connectorIndex).join(" ") });
  } else if (auxiliaryIndex > 0) {
    chunks.push({ label: "主语", text: words.slice(0, auxiliaryIndex).join(" ") });
    chunks.push({ label: "谓语与补充信息", text: words.slice(auxiliaryIndex).join(" ") });
  } else {
    const split = Math.min(Math.max(1, Math.ceil(words.length * 0.35)), words.length - 1);
    chunks.push({ label: "话题 / 主语", text: words.slice(0, split).join(" ") });
    if (split < words.length) chunks.push({ label: "动作 / 信息", text: words.slice(split).join(" ") });
  }

  const tips: string[] = [];
  if (lower.includes("because")) tips.push("because 引出原因，跟读时可在它前面轻停顿。");
  if (lower.includes("if")) tips.push("if 引出条件，注意条件部分和结果部分的节奏。");
  if (lower.includes("to")) tips.push("to + 动词通常表达目的或后续动作。");
  if (tense.includes("完成")) tips.push("完成时重点听 have / has / had 和后面的动作结果。");
  if (tense.includes("进行")) tips.push("进行时重点听 be 动词和 -ing，表达正在发生或持续的动作。");
  if (tense.includes("过去")) tips.push("过去时通常在动词变化或 did / was / were 上体现时间。");
  if (lower.some((word) => word.endsWith("ing"))) tips.push("-ing 形式可能表示进行中的动作或名词化动作。");
  if (lower.some((word) => word === "that" || word === "which" || word === "who")) tips.push("关系词后的部分用于补充说明前面的名词或内容。");
  if (!tips.length) tips.push("先抓主语和核心动词，再把其余信息按意群跟读。");

  return {
    pattern: connectorIndex > 0 ? "主句 + 从句" : auxiliaryIndex > 0 ? "主语 + 助动词 + 核心信息" : "主语 / 话题 + 核心信息",
    tense,
    chunks,
    tips
  };
}
