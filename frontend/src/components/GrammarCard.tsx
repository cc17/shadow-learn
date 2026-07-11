import { Braces } from "lucide-react";
import { useMemo } from "react";
import type { CaptionCue } from "../types/youtube";
import { analyzeGrammar } from "../utils/grammar";

type GrammarCardProps = {
  cue: CaptionCue | null;
};

export function GrammarCard({ cue }: GrammarCardProps) {
  const insight = useMemo(() => analyzeGrammar(cue?.text ?? ""), [cue?.text]);

  return (
    <section className="grammar-card">
      <div className="grammar-card__heading">
        <span><Braces size={17} /></span>
        <div>
          <h2>当前句语法</h2>
          <p>{insight.pattern}</p>
        </div>
      </div>
      <div className="grammar-tense">
        <span>时态 / 结构</span>
        <strong>{insight.tense}</strong>
      </div>
      <div className="grammar-chunks">
        {insight.chunks.map((chunk) => (
          <div key={`${chunk.label}-${chunk.text}`}>
            <span>{chunk.label}</span>
            <p>{chunk.text}</p>
          </div>
        ))}
      </div>
      <ul>
        {insight.tips.slice(0, 3).map((tip) => <li key={tip}>{tip}</li>)}
      </ul>
      <small>规则解析用于跟读辅助，复杂长句可能需要结合上下文判断。</small>
    </section>
  );
}
