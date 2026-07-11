export type VideoResource = {
  videoId: string;
  url: string;
  title: string;
  source: string;
  folderId?: string;
  cueCount?: number;
  lastCueIndex?: number;
  practicedCount?: number;
  practicedCueIndexes?: number[];
  progress?: number;
  addedAt?: string;
  lastOpenedAt?: string;
};

export type VideoFolder = {
  id: string;
  name: string;
  createdAt: string;
};
