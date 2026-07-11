import { ArrowRight, Bookmark, Check, Plus, Volume2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { CaptionCue } from "../types/youtube";
import type { SavedWord } from "../types/vocabulary";
import { GrammarCard } from "./GrammarCard";

type WordBankProps = {
  cue: CaptionCue | null;
  lessonWords: string[];
  savedWords: SavedWord[];
  categories: string[];
  onAddWord: (word: string, context: string, category: string) => void;
  onOpenVocabulary: () => void;
};

function speak(word: string) {
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = "en-US";
  window.speechSynthesis.speak(utterance);
}

export function WordBank({ cue, lessonWords, savedWords, categories, onAddWord, onOpenVocabulary }: WordBankProps) {
  const [category, setCategory] = useState(categories[0] ?? "生活");
  const cueWords = useMemo(() => {
    if (!cue) return lessonWords.slice(0, 5);
    const tokens = cue.text.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) ?? [];
    const priority = [...cue.important_words, ...tokens.filter((word) => word.length >= 6)];
    return [...new Set(priority)].slice(0, 6);
  }, [cue, lessonWords]);

  return (
    <aside className="right-rail">
      <section className="word-bank">
        <div className="panel-heading">
          <div>
            <span className="panel-heading__icon"><Bookmark size={17} /></span>
            <div><h2>当前句词汇</h2><p>点击加入你的单词本</p></div>
          </div>
          <span>{cueWords.length}</span>
        </div>
        <select className="word-category-select" value={category} onChange={(event) => setCategory(event.target.value)}>
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>
        <div className="word-bank__list">
          {cueWords.map((word) => {
            const saved = savedWords.some((item) => item.word === word);
            return (
              <div className="word-bank__item" key={word}>
                <button className="word-speak" type="button" onClick={() => speak(word)} aria-label={`Pronounce ${word}`}>
                  <Volume2 size={14} />
                </button>
                <strong>{word}</strong>
                <button
                  className={saved ? "word-save is-saved" : "word-save"}
                  type="button"
                  disabled={saved}
                  onClick={() => onAddWord(word, cue?.text ?? "", category)}
                  aria-label={`Save ${word}`}
                >
                  {saved ? <Check size={16} /> : <Plus size={16} />}
                </button>
              </div>
            );
          })}
          {!cueWords.length ? <p className="rail-empty">选择一句字幕后，这里会提取值得学习的词。</p> : null}
        </div>
        <button className="open-vocabulary" type="button" onClick={onOpenVocabulary}>
          开始背词
          <span>{savedWords.length} 个已收藏</span>
          <ArrowRight size={16} />
        </button>
      </section>
      <GrammarCard cue={cue} />
    </aside>
  );
}
