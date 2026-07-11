import { BookOpen, Clock3, Folder, FolderPlus, Play, Sparkles, Trash2, Youtube } from "lucide-react";
import { useMemo, useState } from "react";
import type { VideoFolder, VideoResource } from "../types/library";

type ResourceLibraryProps = {
  activeVideoId?: string;
  loadingVideoId: string | null;
  folders: VideoFolder[];
  myResources: VideoResource[];
  recommended: VideoResource[];
  onAddFolder: (name: string) => void;
  onMove: (videoId: string, folderId?: string) => void;
  onOpen: (resource: VideoResource, kind: "recommended" | "mine") => void;
  onRemoveFolder: (folderId: string) => void;
  onRemove: (videoId: string) => void;
};

function ResourceCard({
  active,
  loading,
  folders,
  resource,
  onMove,
  onOpen,
  onRemove
}: {
  active: boolean;
  loading: boolean;
  folders?: VideoFolder[];
  resource: VideoResource;
  onMove?: (folderId?: string) => void;
  onOpen: () => void;
  onRemove?: () => void;
}) {
  return (
    <article className={`resource-card ${active ? "is-active" : ""}`}>
      <button className="resource-card__main" type="button" onClick={onOpen} disabled={loading}>
        <span className="resource-card__thumb">
          <img src={`https://i.ytimg.com/vi/${resource.videoId}/mqdefault.jpg`} alt="" loading="lazy" />
          <i><Play size={15} fill="currentColor" /></i>
        </span>
        <span className="resource-card__copy">
          <small>{resource.source}</small>
          <strong>{resource.title}</strong>
          <span>
            {(resource.lastCueIndex ?? 0) > 0 || resource.progress
              ? `继续第 ${(resource.lastCueIndex ?? 0) + 1} 句 · 已完成 ${resource.progress ?? 0}%`
              : resource.cueCount
                ? `${resource.cueCount} 句练习`
                : "点击解析并开始"}
            {loading ? " · 正在准备..." : ""}
          </span>
        </span>
      </button>
      {onRemove ? (
        <button className="resource-card__remove" type="button" onClick={onRemove} aria-label={`Remove ${resource.title}`}>
          <Trash2 size={14} />
        </button>
      ) : null}
      {onMove ? (
        <select
          className="resource-card__folder"
          value={resource.folderId ?? ""}
          onChange={(event) => onMove(event.target.value || undefined)}
          onClick={(event) => event.stopPropagation()}
          aria-label={`Move ${resource.title} to folder`}
        >
          <option value="">未分类</option>
          {folders?.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
        </select>
      ) : null}
      {active ? <span className="resource-card__active">正在学习</span> : null}
    </article>
  );
}

export function ResourceLibrary(props: ResourceLibraryProps) {
  const [activeFolder, setActiveFolder] = useState("all");
  const [newFolder, setNewFolder] = useState("");
  const visibleResources = useMemo(() => {
    if (activeFolder === "all") return props.myResources;
    if (activeFolder === "uncategorized") return props.myResources.filter((resource) => !resource.folderId);
    return props.myResources.filter((resource) => resource.folderId === activeFolder);
  }, [activeFolder, props.myResources]);

  function addFolder() {
    props.onAddFolder(newFolder);
    setNewFolder("");
  }

  return (
    <section className="resource-library">
      <div className="resource-group">
        <div className="resource-heading">
          <div><span><Sparkles size={15} /></span><div><h2>推荐课程</h2><p>已验证字幕可用，适合直接开始</p></div></div>
          <small>{props.recommended.length} lessons</small>
        </div>
        <div className="resource-grid resource-grid--recommended">
          {props.recommended.map((resource) => (
            <ResourceCard
              active={props.activeVideoId === resource.videoId}
              key={resource.videoId}
              loading={props.loadingVideoId === resource.videoId}
              resource={resource}
              onOpen={() => props.onOpen(resource, "recommended")}
            />
          ))}
        </div>
      </div>

      <div className="resource-group">
        <div className="resource-heading">
          <div><span><Clock3 size={15} /></span><div><h2>我的视频</h2><p>你解析过的视频会自动保存在这里</p></div></div>
          <small>{props.myResources.length} saved</small>
        </div>
        <div className="video-folder-bar">
          <div className="video-folder-tabs">
            <button className={activeFolder === "all" ? "is-active" : ""} type="button" onClick={() => setActiveFolder("all")}>
              全部 <span>{props.myResources.length}</span>
            </button>
            <button className={activeFolder === "uncategorized" ? "is-active" : ""} type="button" onClick={() => setActiveFolder("uncategorized")}>
              未分类 <span>{props.myResources.filter((resource) => !resource.folderId).length}</span>
            </button>
            {props.folders.map((folder) => (
              <span className={`video-folder-tab ${activeFolder === folder.id ? "is-active" : ""}`} key={folder.id}>
                <button type="button" onClick={() => setActiveFolder(folder.id)}>
                  <Folder size={13} />{folder.name}
                  <small>{props.myResources.filter((resource) => resource.folderId === folder.id).length}</small>
                </button>
                <button type="button" onClick={() => {
                  props.onRemoveFolder(folder.id);
                  if (activeFolder === folder.id) setActiveFolder("all");
                }} aria-label={`Delete folder ${folder.name}`}><Trash2 size={12} /></button>
              </span>
            ))}
          </div>
          <div className="video-folder-create">
            <input
              value={newFolder}
              onChange={(event) => setNewFolder(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && addFolder()}
              placeholder="新文件夹"
            />
            <button type="button" onClick={addFolder}><FolderPlus size={14} />创建</button>
          </div>
        </div>
        {props.myResources.length ? (
          <div className="resource-grid">
            {visibleResources.map((resource) => (
              <ResourceCard
                active={props.activeVideoId === resource.videoId}
                folders={props.folders}
                key={resource.videoId}
                loading={props.loadingVideoId === resource.videoId}
                resource={resource}
                onOpen={() => props.onOpen(resource, "mine")}
                onMove={(folderId) => props.onMove(resource.videoId, folderId)}
                onRemove={() => props.onRemove(resource.videoId)}
              />
            ))}
            {!visibleResources.length ? <div className="resource-folder-empty">这个文件夹还没有视频。</div> : null}
          </div>
        ) : (
          <div className="resource-empty">
            <span><Youtube size={21} /></span>
            <div><strong>还没有自己的视频</strong><p>在上方粘贴 YouTube 地址，解析成功后会自动出现在这里。</p></div>
            <BookOpen size={20} />
          </div>
        )}
      </div>
    </section>
  );
}
