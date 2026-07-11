import { Check, Mic, Play, RotateCcw, Sparkles, Square, Volume2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSpeechCoach } from "../hooks/useSpeechCoach";
import { useVoiceRecorder } from "../hooks/useVoiceRecorder";
import type { CaptionCue } from "../types/youtube";
import { scorePronunciation } from "../utils/pronunciation";

type ShadowCoachProps = {
  cue: CaptionCue | null;
  cueIndex: number;
  onAttempt: (cueIndex: number, score: number) => void;
  onListen: () => void;
  onRecordingStart: () => void;
};

export function ShadowCoach({ cue, cueIndex, onAttempt, onListen, onRecordingStart }: ShadowCoachProps) {
  const speech = useSpeechCoach();
  const recording = useVoiceRecorder();
  const [submitted, setSubmitted] = useState(false);
  const result = useMemo(
    () => cue && speech.transcript && submitted ? scorePronunciation(cue.text, speech.transcript) : null,
    [cue, speech.transcript, submitted]
  );

  useEffect(() => {
    speech.reset();
    recording.reset();
    setSubmitted(false);
  }, [cueIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  async function beginTake() {
    onRecordingStart();
    speech.reset();
    setSubmitted(false);
    if (await recording.start()) speech.start();
  }

  function finishTake() {
    speech.stop();
    recording.stop();
  }

  function submitTake() {
    if (!cue || !speech.transcript) return;
    const nextResult = scorePronunciation(cue.text, speech.transcript);
    setSubmitted(true);
    onAttempt(cueIndex, nextResult.score);
  }

  const isCapturing = recording.isRecording || speech.isListening;
  const canRecord = recording.isSupported && speech.isSupported;

  return (
    <section className={`shadow-coach ${isCapturing ? "is-listening" : ""}`}>
      <div className="shadow-coach__heading">
        <div>
          <span className="shadow-coach__icon"><Sparkles size={17} /></span>
          <div><strong>Shadow Mirror</strong><span>听原声、录自己、对比后再评分</span></div>
        </div>
        {result ? <span className={`coach-score coach-score--${result.score >= 75 ? "strong" : "grow"}`}>{result.score}</span> : null}
      </div>

      {!cue ? <p className="shadow-coach__empty">Load a lesson to unlock live speaking feedback.</p> : (
        <>
          <div className="coach-actions">
            <button type="button" onClick={onListen}><Volume2 size={17} />播放原声</button>
            <button className="coach-record" type="button" onClick={isCapturing ? finishTake : beginTake} disabled={!canRecord}>
              {isCapturing ? <Square size={15} fill="currentColor" /> : <Mic size={17} />}
              {isCapturing ? "完成录音" : "开始跟读"}
            </button>
          </div>

          {isCapturing ? (
            <div className="coach-listening">
              <span className="coach-wave"><i /><i /><i /><i /><i /></span>
              <p>{speech.transcript || "正在听你的跟读..."}</p>
            </div>
          ) : null}

          {recording.audioUrl && !isCapturing && !result ? (
            <div className="coach-review">
              <div>
                <strong>先对比，再提交</strong>
                <span>可以反复播放你的录音和原声，满意后再查看评分。</span>
              </div>
              <div className="coach-review__audio">
                <audio controls src={recording.audioUrl} aria-label="Your shadow recording" />
                <button type="button" onClick={onListen}><Play size={15} />再听原声</button>
              </div>
              <p className="coach-transcript">识别到：{speech.transcript || "没有识别到清晰的英文，请重新录制。"}</p>
              <div className="coach-review__actions">
                <button type="button" onClick={beginTake}><RotateCcw size={15} />重新录制</button>
                <button className="coach-submit" type="button" onClick={submitTake} disabled={!speech.transcript}>
                  <Check size={16} />确认并评分
                </button>
              </div>
            </div>
          ) : null}

          {result ? (
            <div className="coach-result">
              <div className="coach-result__meta">
                <strong>{result.feedback}</strong>
                <span>{result.matchedWords} / {result.totalWords} 个目标词命中</span>
              </div>
              <div className="coach-words">
                {result.words.map((item, index) => (
                  <span className={item.matched ? "is-matched" : "is-missed"} key={`${item.word}-${index}`}>{item.word}</span>
                ))}
              </div>
              <div className="coach-diagnosis">
                <p><strong>需要加强：</strong>{result.missingWords.length ? `重点重读 ${result.missingWords.join(", ")}` : "单词完整，继续模仿语气和节奏。"}</p>
                {result.extraWords.length ? <p><strong>多说或误识别：</strong>{result.extraWords.join(", ")}</p> : null}
                <small>当前分数基于语音识别后的单词准确度，是发音清晰度的近似指标。</small>
              </div>
              <div className="coach-result__actions">
                <audio controls src={recording.audioUrl} aria-label="Your scored shadow recording" />
                <button type="button" onClick={onListen}><Volume2 size={15} />原声</button>
                <button className="coach-retry" type="button" onClick={beginTake}><RotateCcw size={15} />再试一次</button>
              </div>
            </div>
          ) : null}

          {speech.error || recording.error ? <p className="coach-error">{speech.error || recording.error}</p> : null}
          {!canRecord ? <p className="coach-error">录音与评分建议使用桌面版 Chrome 或 Edge。</p> : null}
        </>
      )}
    </section>
  );
}
