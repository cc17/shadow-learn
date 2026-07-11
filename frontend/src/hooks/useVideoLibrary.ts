import { useEffect, useMemo, useState } from "react";
import { fetchUserState, saveLibraryState } from "../services/videoApi";
import type { VideoFolder, VideoResource } from "../types/library";
import type { VideoCaptionResponse } from "../types/youtube";

const STORAGE_KEY = "shadow-video-library";
const FOLDERS_KEY = "shadow-video-folders";

export const RECOMMENDED_RESOURCES: VideoResource[] = [
  { videoId: "9mIYleesmSU", url: "https://www.youtube.com/watch?v=9mIYleesmSU", title: "What does hangry mean?", source: "BBC Learning English" },
  { videoId: "yz4a2soLDl4", url: "https://www.youtube.com/watch?v=yz4a2soLDl4", title: "Are you a foodie?", source: "BBC Learning English" },
  { videoId: "Cn0oOdwryPo", url: "https://www.youtube.com/watch?v=Cn0oOdwryPo", title: "Parents and children", source: "BBC Learning English" },
  { videoId: "Fxh3HeJvRhw", url: "https://www.youtube.com/watch?v=Fxh3HeJvRhw", title: "Talking about the internet", source: "BBC Learning English" },
  { videoId: "LRTbEvHAX2o", url: "https://www.youtube.com/watch?v=LRTbEvHAX2o", title: "Natural English with take", source: "English conversation" },
  { videoId: "xtcH9aDvAVI", url: "https://www.youtube.com/watch?v=xtcH9aDvAVI", title: "Everyday slow English", source: "Listening practice" }
];

function readLibrary(): VideoResource[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function readFolders(): VideoFolder[] {
  try {
    const stored = localStorage.getItem(FOLDERS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function createTitle(video: VideoCaptionResponse): string {
  const firstCue = video.captions[0]?.text ?? "YouTube shadowing lesson";
  const words = firstCue.split(/\s+/).slice(0, 9).join(" ");
  return firstCue.split(/\s+/).length > 9 ? `${words}...` : words;
}

export function useVideoLibrary(accessToken: string) {
  const [resources, setResources] = useState<VideoResource[]>(readLibrary);
  const [folders, setFolders] = useState<VideoFolder[]>(readFolders);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(resources));
  }, [resources]);
  useEffect(() => {
    localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
  }, [folders]);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    fetchUserState(accessToken)
      .then((state) => {
        if (cancelled) return;
        const localResources = readLibrary();
        const localFolders = readFolders();
        const remoteHasData = state.library.resources.length > 0 || state.library.folders.length > 0;
        const localHasData = localResources.length > 0 || localFolders.length > 0;
        const next = remoteHasData || !localHasData
          ? state.library
          : { resources: localResources, folders: localFolders };
        setResources(next.resources);
        setFolders(next.folders);
        setHydrated(true);
        if (!remoteHasData && localHasData) {
          saveLibraryState(accessToken, next).catch(() => undefined);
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
      saveLibraryState(accessToken, { resources, folders }).catch(() => undefined);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [accessToken, folders, hydrated, resources]);

  const sortedResources = useMemo(
    () => [...resources].sort((a, b) => (b.lastOpenedAt ?? "").localeCompare(a.lastOpenedAt ?? "")),
    [resources]
  );

  function saveResolvedVideo(video: VideoCaptionResponse) {
    const now = new Date().toISOString();
    setResources((current) => {
      const existing = current.find((item) => item.videoId === video.video_id);
      const next: VideoResource = {
        videoId: video.video_id,
        url: video.watch_url,
        title: existing?.title ?? createTitle(video),
        source: "My YouTube",
        folderId: existing?.folderId,
        cueCount: video.captions.length,
        lastCueIndex: existing?.lastCueIndex ?? 0,
        practicedCount: existing?.practicedCount ?? 0,
        practicedCueIndexes: existing?.practicedCueIndexes ?? [],
        progress: existing?.progress ?? 0,
        addedAt: existing?.addedAt ?? now,
        lastOpenedAt: now
      };
      return [...current.filter((item) => item.videoId !== video.video_id), next];
    });
  }

  function markOpened(videoId: string) {
    setResources((current) => current.map((item) => (
      item.videoId === videoId ? { ...item, lastOpenedAt: new Date().toISOString() } : item
    )));
  }

  function removeResource(videoId: string) {
    setResources((current) => current.filter((item) => item.videoId !== videoId));
  }

  function addFolder(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    setFolders((current) => {
      if (current.some((folder) => folder.name.toLowerCase() === trimmed.toLowerCase())) return current;
      return [...current, { id: `folder-${Date.now()}`, name: trimmed, createdAt: new Date().toISOString() }];
    });
  }

  function removeFolder(folderId: string) {
    setFolders((current) => current.filter((folder) => folder.id !== folderId));
    setResources((current) => current.map((resource) => (
      resource.folderId === folderId ? { ...resource, folderId: undefined } : resource
    )));
  }

  function moveResource(videoId: string, folderId?: string) {
    setResources((current) => current.map((resource) => (
      resource.videoId === videoId ? { ...resource, folderId: folderId || undefined } : resource
    )));
  }

  function updateProgress(
    videoId: string,
    lastCueIndex: number,
    practicedCueIndexes: number[],
    progress: number
  ) {
    setResources((current) => {
      if (!current.some((item) => item.videoId === videoId)) return current;
      return current.map((item) => (
        item.videoId === videoId
          ? {
              ...item,
              lastCueIndex,
              practicedCount: practicedCueIndexes.length,
              practicedCueIndexes,
              progress,
              lastOpenedAt: new Date().toISOString()
            }
          : item
      ));
    });
  }

  return {
    addFolder,
    folders,
    markOpened,
    moveResource,
    removeFolder,
    removeResource,
    resources: sortedResources,
    saveResolvedVideo,
    updateProgress
  };
}
