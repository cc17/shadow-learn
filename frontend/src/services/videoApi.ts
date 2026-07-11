import type { VideoCaptionResponse } from "../types/youtube";
import type { VideoFolder, VideoResource } from "../types/library";
import type { SavedWord } from "../types/vocabulary";
import type { VocabularyPlan } from "../types/vocabulary";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

export type Session = {
  access_token: string;
  username: string;
};

export type VocabularyState = {
  words: SavedWord[];
  categories: string[];
  plan: VocabularyPlan;
};

export type LibraryState = {
  resources: VideoResource[];
  folders: VideoFolder[];
};

export type UserState = {
  vocabulary: VocabularyState;
  library: LibraryState;
};

export async function login(username: string, password: string): Promise<Session> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? "Unable to sign in.");
  }
  return response.json();
}

export async function resolveVideo(url: string, accessToken: string): Promise<VideoCaptionResponse> {
  const response = await fetch(`${API_BASE_URL}/api/videos/resolve`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${accessToken}`
    },
    body: JSON.stringify({ url })
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? "Failed to resolve video captions.");
  }

  return response.json();
}

export async function lookupVocabulary(
  word: string,
  context: string,
  accessToken: string
): Promise<Partial<SavedWord>> {
  const params = new URLSearchParams({ word, context });
  const response = await fetch(`${API_BASE_URL}/api/vocabulary/lookup?${params}`, {
    headers: { "Authorization": `Bearer ${accessToken}` }
  });
  if (!response.ok) throw new Error("Vocabulary lookup failed.");
  const result = await response.json();
  return {
    phonetic: result.phonetic,
    partOfSpeech: result.part_of_speech,
    chinese: result.chinese,
    definition: result.definition,
    example: result.example,
    collocations: result.collocations,
    enrichmentStatus: result.chinese || result.definition ? "ready" : "unavailable"
  };
}

export async function fetchUserState(accessToken: string): Promise<UserState> {
  const response = await fetch(`${API_BASE_URL}/api/user-state`, {
    headers: { "Authorization": `Bearer ${accessToken}` }
  });
  if (!response.ok) throw new Error("Unable to load saved data.");
  return response.json();
}

export async function saveVocabularyState(
  accessToken: string,
  state: VocabularyState
): Promise<UserState> {
  const response = await fetch(`${API_BASE_URL}/api/user-state/vocabulary`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${accessToken}`
    },
    body: JSON.stringify(state)
  });
  if (!response.ok) throw new Error("Unable to save vocabulary.");
  return response.json();
}

export async function saveLibraryState(accessToken: string, state: LibraryState): Promise<UserState> {
  const response = await fetch(`${API_BASE_URL}/api/user-state/library`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${accessToken}`
    },
    body: JSON.stringify(state)
  });
  if (!response.ok) throw new Error("Unable to save library.");
  return response.json();
}
