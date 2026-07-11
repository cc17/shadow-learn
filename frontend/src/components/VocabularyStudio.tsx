import { BookOpen, CalendarDays, Check, FolderPlus, Loader2, RotateCcw, Settings2, Trash2, Volume2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ReviewGrade, SavedWord, VocabularyPlan } from "../types/vocabulary";

type VocabularyStudioProps = {
  words: SavedWord[];
  dueWords: SavedWord[];
  categories: string[];
  plan: VocabularyPlan;
  onAddCategory: (name: string) => void;
  onMoveWord: (id: string, category: string) => void;
  onRemoveWord: (id: string) => void;
  onRetryEnrichment: (id: string) => void;
  onReview: (id: string, grade: ReviewGrade) => void;
  onSetPlan: (plan: VocabularyPlan) => void;
  onGoShadowing: () => void;
};

function speak(word: string) {
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = "en-US";
  window.speechSynthesis.speak(utterance);
}

export function VocabularyStudio(props: VocabularyStudioProps) {
  const [filter, setFilter] = useState("全部");
  const [newCategory, setNewCategory] = useState("");
  const [planDraft, setPlanDraft] = useState(props.plan);
  const [answerVisible, setAnswerVisible] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const reviewWord = props.dueWords[0] ?? null;
  const visibleWords = useMemo(
    () => filter === "全部" ? props.words : props.words.filter((word) => word.category === filter),
    [filter, props.words]
  );
  const projectedCapacity = props.plan.dailyNew * props.plan.durationDays;
  const targetDate = new Date(Date.now() + planDraft.durationDays * 24 * 60 * 60 * 1000);

  useEffect(() => setAnswerVisible(false), [reviewWord?.id]);

  function addCategory() {
    props.onAddCategory(newCategory);
    setNewCategory("");
  }

  function gradeWord(grade: ReviewGrade) {
    if (!reviewWord) return;
    props.onReview(reviewWord.id, grade);
    setReviewedCount((count) => count + 1);
    setAnswerVisible(false);
  }

  return (
    <section className="vocabulary-studio vocabulary-page">
      <div className="vocabulary-studio__header">
        <div>
          <span className="eyebrow"><BookOpen size={14} />Today's vocabulary</span>
          <h2>今日单词复习</h2>
          <p>先完成到期词，再整理词库。</p>
        </div>
        <div className="vocab-overview">
          <strong>{props.words.length}</strong><span>已收藏</span>
          <strong>{props.dueWords.length}</strong><span>今日待复习</span>
          <strong>{reviewedCount}</strong><span>本次已复习</span>
        </div>
      </div>

      <div className="vocabulary-grid">
        <section className="review-deck">
          <div className="section-heading">
            <div><RotateCcw size={18} /><strong>今日复习</strong></div>
            <span>{reviewedCount} done · {props.dueWords.length} left</span>
          </div>
          {reviewWord ? (
            <div className="review-card">
              <button type="button" onClick={() => speak(reviewWord.word)}><Volume2 size={17} />听发音</button>
              <strong>{reviewWord.word}</strong>
              <span>{reviewWord.category} · 想一想它的意思和用法</span>
              {!answerVisible ? (
                <div className="recall-prompt">
                  <p>先在脑中说出含义，再回忆它在视频原句里怎么使用。</p>
                  <button type="button" onClick={() => setAnswerVisible(true)}>显示原句</button>
                </div>
              ) : (
                <div className="review-answer">
                  <div className="word-meaning">
                    <div>
                      <strong>
                        {reviewWord.chinese
                          || (reviewWord.enrichmentStatus === "pending" ? "正在获取释义..." : "释义获取失败")}
                      </strong>
                      <span>{reviewWord.partOfSpeech || "word"} {reviewWord.phonetic ? `· /${reviewWord.phonetic}/` : ""}</span>
                    </div>
                    {reviewWord.enrichmentStatus === "pending" ? <Loader2 className="spin" size={16} /> : null}
                  </div>
                  {reviewWord.enrichmentStatus === "unavailable" ? (
                    <button className="retry-definition" type="button" onClick={() => props.onRetryEnrichment(reviewWord.id)}>
                      重新获取词典资料
                    </button>
                  ) : null}
                  {reviewWord.definition ? (
                    <div className="word-detail">
                      <small>英文释义</small>
                      <p>{reviewWord.definition}</p>
                    </div>
                  ) : null}
                  {reviewWord.collocations?.length ? (
                    <div className="word-detail">
                      <small>常用搭配</small>
                      <div className="collocation-list">
                        {reviewWord.collocations.map((phrase) => <span key={phrase}>{phrase}</span>)}
                      </div>
                    </div>
                  ) : null}
                  <div className="word-detail word-context">
                    <small>原视频语境</small>
                    <p>{reviewWord.context || "这个词没有保存原句。"}</p>
                  </div>
                  {reviewWord.example ? (
                    <div className="word-detail">
                      <small>词典例句</small>
                      <p>{reviewWord.example}</p>
                    </div>
                  ) : null}
                  <div className="review-grades">
                    <button type="button" onClick={() => gradeWord("again")}>忘记了<small>10 分钟后</small></button>
                    <button type="button" onClick={() => gradeWord("hard")}>有点模糊<small>明天再见</small></button>
                    <button type="button" onClick={() => gradeWord("good")}>记得<small>延长间隔</small></button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="review-empty">
              <Check size={24} />
              <strong>{props.words.length ? "今天的复习完成了" : "单词本还是空的"}</strong>
              <p>{props.words.length ? `本次完成 ${reviewedCount} 个词，明天按计划继续。` : "先去 Shadowing 收藏真正遇到的词，再回来复习。"}</p>
              {!props.words.length ? <button type="button" onClick={props.onGoShadowing}>去视频里收藏单词</button> : null}
            </div>
          )}
        </section>

        <section className="plan-card">
          <div className="section-heading"><div><Settings2 size={18} /><strong>学习计划</strong></div></div>
          <label>每天新学<input type="number" min="1" value={planDraft.dailyNew} onChange={(event) => setPlanDraft({ ...planDraft, dailyNew: Number(event.target.value) })} /><span>词</span></label>
          <label>每天复习<input type="number" min="1" value={planDraft.dailyReview} onChange={(event) => setPlanDraft({ ...planDraft, dailyReview: Number(event.target.value) })} /><span>词</span></label>
          <label>计划周期<input type="number" min="7" value={planDraft.durationDays} onChange={(event) => setPlanDraft({ ...planDraft, durationDays: Number(event.target.value) })} /><span>天</span></label>
          <div className="plan-projection"><CalendarDays size={17} /><span>预计到 {targetDate.toLocaleDateString("zh-CN")}，覆盖约 <strong>{planDraft.dailyNew * planDraft.durationDays}</strong> 个新词。</span></div>
          <button type="button" onClick={() => props.onSetPlan(planDraft)}>保存计划</button>
          <small>当前计划容量：{projectedCapacity} 词</small>
        </section>
      </div>

      <section className="library-card">
        <div className="library-title"><strong>我的单词库</strong><span>分类和整理放在复习之后，避免打断今日任务。</span></div>
        <div className="library-toolbar">
          <div className="category-tabs">
            {["全部", ...props.categories].map((category) => (
              <button className={filter === category ? "is-active" : ""} type="button" key={category} onClick={() => setFilter(category)}>{category}</button>
            ))}
          </div>
          <div className="add-category">
            <input placeholder="新分类，如：商务" value={newCategory} onChange={(event) => setNewCategory(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addCategory()} />
            <button type="button" onClick={addCategory}><FolderPlus size={16} />新增分类</button>
          </div>
        </div>
        <div className="library-list">
          {visibleWords.map((item) => (
            <article key={item.id}>
              <button type="button" onClick={() => speak(item.word)}><Volume2 size={15} /></button>
              <div>
                <strong>{item.word}</strong>
                <span className="library-meaning">{item.chinese || (item.enrichmentStatus === "pending" ? "正在获取释义..." : "释义待补充")}</span>
                <p>{item.context || "来自视频课程"}</p>
              </div>
              <div className="mastery"><span><i style={{ width: `${item.mastery}%` }} /></span><small>{item.mastery}%</small></div>
              <select value={item.category} onChange={(event) => props.onMoveWord(item.id, event.target.value)}>
                {props.categories.map((category) => <option key={category}>{category}</option>)}
              </select>
              <button className="remove-word" type="button" onClick={() => props.onRemoveWord(item.id)}><Trash2 size={15} /></button>
            </article>
          ))}
          {!visibleWords.length ? <div className="library-empty">这个分类还没有单词。回到课程右侧点击 + 收藏。</div> : null}
        </div>
      </section>
    </section>
  );
}
