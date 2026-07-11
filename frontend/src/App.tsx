import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, Headphones, Languages, LogOut, Sparkles } from "lucide-react";
import { LoginScreen } from "./components/LoginScreen";
import { PlayerPanel, type PracticeStats } from "./components/PlayerPanel";
import { ResourceLibrary } from "./components/ResourceLibrary";
import { VideoInput } from "./components/VideoInput";
import { VocabularyStudio } from "./components/VocabularyStudio";
import { WordBank } from "./components/WordBank";
import { useVocabulary } from "./hooks/useVocabulary";
import { RECOMMENDED_RESOURCES, useVideoLibrary } from "./hooks/useVideoLibrary";
import { resolveVideo, type Session } from "./services/videoApi";
import type { VideoResource } from "./types/library";
import type { CaptionCue, VideoCaptionResponse } from "./types/youtube";

export function App() {
  const [page, setPage] = useState<"library" | "shadow" | "vocabulary">("library");
  const [session, setSession] = useState<Session | null>(() => {
    try {
      const stored = localStorage.getItem("shadow-session");
      return stored ? JSON.parse(stored) : null;
    } catch {
      localStorage.removeItem("shadow-session");
      return null;
    }
  });
  const [video, setVideo] = useState<VideoCaptionResponse | null>(null);
  const [activeCue, setActiveCue] = useState<CaptionCue | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingVideoId, setLoadingVideoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [practiceStats, setPracticeStats] = useState<PracticeStats>({
    practicedCount: 0,
    totalCount: 0,
    progress: 0,
    repeatCount: 0,
    speechAttempts: 0,
    bestScore: 0
  });
  const vocabulary = useVocabulary(session?.access_token ?? "");
  const videoLibrary = useVideoLibrary(session?.access_token ?? "");
  const [currentResource, setCurrentResource] = useState<VideoResource | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  async function handleResolve(url: string, options?: { save?: boolean; resource?: VideoResource; markOpened?: boolean }) {
    if (!session) return;
    setLoading(true);
    setLoadingVideoId(options?.resource?.videoId ?? null);
    setError(null);

    try {
      const payload = await resolveVideo(url, session.access_token);
      setVideo(payload);
      setActiveCue(payload.captions[0] ?? null);
      if (options?.save !== false) videoLibrary.saveResolvedVideo(payload);
      if (options?.markOpened && options.resource) videoLibrary.markOpened(options.resource.videoId);
      const existing = videoLibrary.resources.find((item) => item.videoId === payload.video_id);
      setCurrentResource(options?.resource ?? existing ?? {
        videoId: payload.video_id,
        url: payload.watch_url,
        title: payload.captions[0]?.text.split(/\s+/).slice(0, 9).join(" ") || "Shadowing lesson",
        source: options?.save === false ? "Recommended lesson" : "My YouTube",
        cueCount: payload.captions.length,
        lastCueIndex: 0,
        practicedCueIndexes: [],
        progress: 0
      });
      setPage("shadow");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load this video.");
    } finally {
      setLoading(false);
      setLoadingVideoId(null);
    }
  }

  function openResource(resource: VideoResource, kind: "recommended" | "mine") {
    handleResolve(resource.url, { save: false, resource, markOpened: kind === "mine" });
  }

  function handleLogin(nextSession: Session) {
    localStorage.setItem("shadow-session", JSON.stringify(nextSession));
    setSession(nextSession);
  }

  function handleLogout() {
    localStorage.removeItem("shadow-session");
    setSession(null);
    setVideo(null);
    setActiveCue(null);
    setCurrentResource(null);
  }

  if (!session) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <button className="brand brand-button" type="button" onClick={() => setPage("library")} aria-label="Shadow Learn home">
          <span className="brand__mark">S</span>
          <span>shadow</span>
        </button>
        <nav className="sidebar__nav" aria-label="Main navigation">
          <button className={`nav-item ${page === "library" || page === "shadow" ? "nav-item--active" : ""}`} type="button" onClick={() => setPage("library")}>
            <Headphones size={19} />
            Shadowing
          </button>
          <button className={`nav-item ${page === "vocabulary" ? "nav-item--active" : ""}`} type="button" onClick={() => setPage("vocabulary")}>
            <BookOpen size={19} />
            Vocabulary
            {vocabulary.dueWords.length ? <span className="nav-badge">{vocabulary.dueWords.length}</span> : null}
          </button>
        </nav>
        <div className="sidebar__footer">
          <button className="nav-item" type="button" onClick={handleLogout}>
            <LogOut size={19} />
            Sign out
          </button>
          <div className="profile">
            <span className="profile__avatar">CC</span>
            <div>
              <strong>English learner</strong>
              <span>Keep speaking</span>
            </div>
          </div>
        </div>
      </aside>

      <section className={`page ${page === "shadow" ? "page--lesson" : ""} ${page === "vocabulary" ? "page--vocabulary" : ""}`}>
        {page === "library" ? (
          <>
            <header className="topbar">
              <div>
                <span className="eyebrow"><Sparkles size={14} />Learning library</span>
                <h1>Choose what you want to shadow.</h1>
                <p>解析新视频、打开推荐课程，或继续上次的学习。</p>
              </div>
            </header>

            <VideoInput loading={loading} onSubmit={(url) => handleResolve(url, { save: true })} />
            {error ? <div className="error-banner">{error}</div> : null}
            <ResourceLibrary
              activeVideoId={video?.video_id}
              folders={videoLibrary.folders}
              loadingVideoId={loadingVideoId}
              myResources={videoLibrary.resources}
              recommended={RECOMMENDED_RESOURCES}
              onAddFolder={videoLibrary.addFolder}
              onMove={videoLibrary.moveResource}
              onOpen={openResource}
              onRemove={videoLibrary.removeResource}
              onRemoveFolder={videoLibrary.removeFolder}
            />
          </>
        ) : page === "shadow" && video ? (
          <>
            <header className="lesson-topbar">
              <button type="button" onClick={() => setPage("library")}><ArrowLeft size={18} />返回资源库</button>
              <div className="lesson-summary">
                <strong>{currentResource?.title ?? "Shadowing lesson"}</strong>
                <span>{currentResource?.source ?? "YouTube"} · {video.captions.length} 句</span>
              </div>
              <div className="session-score">
                <span><Languages size={15} />{practiceStats.progress}% 完成</span>
                <small>{practiceStats.practicedCount} practiced · {practiceStats.speechAttempts} spoken</small>
              </div>
            </header>
            <section className="workspace lesson-workspace" id="studio">
              <div className="workspace__main">
                <PlayerPanel
                  video={video}
                  initialCueIndex={currentResource?.lastCueIndex ?? 0}
                  initialPracticedCues={currentResource?.practicedCueIndexes ?? []}
                  onStatsChange={setPracticeStats}
                  onActiveCueChange={setActiveCue}
                  onProgressChange={(cueIndex, practicedCueIndexes, stats) => {
                    videoLibrary.updateProgress(video.video_id, cueIndex, practicedCueIndexes, stats.progress);
                  }}
                />
              </div>
              <WordBank
                cue={activeCue}
                lessonWords={video?.emphasis_words ?? []}
                savedWords={vocabulary.words}
                categories={vocabulary.categories}
                onAddWord={vocabulary.addWord}
                onOpenVocabulary={() => setPage("vocabulary")}
              />
            </section>
          </>
        ) : (
          <VocabularyStudio
            words={vocabulary.words}
            dueWords={vocabulary.dueWords.slice(0, vocabulary.plan.dailyReview)}
            categories={vocabulary.categories}
            plan={vocabulary.plan}
            onAddCategory={vocabulary.addCategory}
            onMoveWord={vocabulary.moveWord}
            onRemoveWord={vocabulary.removeWord}
            onRetryEnrichment={vocabulary.retryEnrichment}
            onReview={vocabulary.reviewWord}
            onSetPlan={vocabulary.setPlan}
            onGoShadowing={() => setPage("library")}
          />
        )}
      </section>
    </main>
  );
}
