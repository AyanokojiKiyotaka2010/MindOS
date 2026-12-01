import { useEffect, useRef, useState, type FormEvent } from "react";
import { Archive, FileStack, LoaderCircle, Plus, Search, Star } from "lucide-react";
import { Link } from "react-router-dom";
import {
  createKnowledgeItem,
  deleteKnowledgeItem,
  importKnowledgeUrl,
  listKnowledgeItems,
  uploadKnowledgeFile,
  updateKnowledgeItem,
  type KnowledgeItem,
} from "../services/api";
import { submitOnModifierEnter } from "../utils/formHandlers";
import { useUnsavedChangesWarning } from "../hooks/useUnsavedChangesWarning";

const VIRTUALIZATION_THRESHOLD = 50;
const GRID_ROW_HEIGHT = 304;
const GRID_VIEWPORT_HEIGHT = 640;
const GRID_OVERSCAN = 2;

export default function VaultPage() {
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [itemType, setItemType] = useState<KnowledgeItem["item_type"]>("note");
  const [tagInput, setTagInput] = useState("");
  const [error, setError] = useState("");
  const [importUrl, setImportUrl] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [loading, setLoading] = useState(true);
  const [gridWidth, setGridWidth] = useState(0);
  const [gridScrollTop, setGridScrollTop] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);
  useUnsavedChangesWarning(Boolean(title.trim() || content.trim() || tagInput.trim() || importUrl.trim()));

  const load = async (nextSearch = search) => {
    setLoading(true);
    try {
      setItems(await listKnowledgeItems(nextSearch));
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load knowledge");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => void load(search), 200);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const element = gridRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setGridWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [loading]);

  const gridColumns = gridWidth >= 1280 ? 3 : gridWidth >= 768 ? 2 : 1;
  const useVirtualization = items.length > VIRTUALIZATION_THRESHOLD;
  const totalRows = Math.ceil(items.length / gridColumns);
  const maxGridScrollTop = Math.max(0, totalRows * GRID_ROW_HEIGHT - GRID_VIEWPORT_HEIGHT);
  const effectiveGridScrollTop = Math.min(gridScrollTop, maxGridScrollTop);
  const firstRow = useVirtualization
    ? Math.max(0, Math.floor(effectiveGridScrollTop / GRID_ROW_HEIGHT) - GRID_OVERSCAN)
    : 0;
  const lastRow = useVirtualization
    ? Math.min(totalRows, Math.ceil((effectiveGridScrollTop + GRID_VIEWPORT_HEIGHT) / GRID_ROW_HEIGHT) + GRID_OVERSCAN)
    : totalRows;
  const visibleItems = items.slice(firstRow * gridColumns, lastRow * gridColumns);

  const runItemAction = async (id: string, action: () => Promise<unknown>, success: string) => {
    setBusy(id);
    setError("");
    setMessage("");
    try {
      await action();
      await load();
      setMessage(success);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update knowledge");
    } finally {
      setBusy("");
    }
  };

  const create = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy("create");
    try {
      await createKnowledgeItem({
        title: title.trim(),
        content,
        item_type: itemType,
        understanding_status: "captured",
        is_favorite: false,
        tags: tagInput.split(",").map((tag) => tag.trim()).filter(Boolean),
      });
      setTitle("");
      setContent("");
      setTagInput("");
      setItemType("note");
      await load(search);
      setMessage("Knowledge saved.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save");
    } finally {
      setBusy("");
    }
  };

  const toggleFavorite = async (item: KnowledgeItem) => {
    await runItemAction(item.id, () => updateKnowledgeItem(item.id, { is_favorite: !item.is_favorite }), item.is_favorite ? "Removed from favorites." : "Added to favorites.");
  };

  const archiveItem = async (item: KnowledgeItem) => {
    if (!window.confirm(`Archive “${item.title}”? You can find it again in archived items.`)) return;
    await runItemAction(item.id, () => updateKnowledgeItem(item.id, { is_archived: true }), "Knowledge archived.");
  };

  const removeItem = async (item: KnowledgeItem) => {
    if (!window.confirm(`Delete “${item.title}”? This cannot be undone.`)) return;
    await runItemAction(item.id, () => deleteKnowledgeItem(item.id), "Knowledge deleted.");
  };

  const importUrlItem = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy("url");
    try {
      await importKnowledgeUrl(importUrl);
      setImportUrl("");
      await load(search);
      setMessage("Article imported.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to import URL");
    } finally {
      setBusy("");
    }
  };

  const uploadFile = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setMessage("");
    setBusy("upload");
    try {
      await uploadKnowledgeFile(file);
      await load(search);
      setMessage(`${file.name} uploaded.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to upload file");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-label">Knowledge Vault</p>
          <h1 className="mt-2 text-3xl font-semibold text-ink">Capture and understand</h1>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Link to="/import" className="inline-flex items-center justify-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-4 text-sm font-bold text-violet-800 transition hover:border-violet-300 hover:bg-violet-100">
            <FileStack size={17} /> Import a knowledge base
          </Link>
          <form onSubmit={importUrlItem} className="flex gap-3 rounded-2xl border border-slate-100 bg-white p-4">
            <input name="article_url" required type="url" inputMode="url" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm" placeholder="https://example.com/article" value={importUrl} onChange={(event) => setImportUrl(event.target.value)} />
            <button disabled={busy === "url"} aria-busy={busy === "url"} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-60">
              {busy === "url" && <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />} Import URL
            </button>
          </form>
          <label className="flex cursor-pointer items-center justify-center rounded-2xl border border-dashed border-violet-200 bg-violet-50/50 px-4 py-4 text-sm font-bold text-violet-700">
            Upload text, Markdown, or PDF
            <input name="knowledge_files" type="file" accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf" className="sr-only" onChange={(event) => void uploadFile(event.target.files?.[0])} />
          </label>
        </div>
        <form onSubmit={(event) => { event.preventDefault(); void load(search); }} className="flex min-w-64 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
          <label className="flex min-w-0 flex-1 items-center gap-2">
            <Search size={16} aria-hidden="true" className="text-slate-400" />
            <input
              name="knowledge_search"
              aria-label="Search your knowledge"
              className="w-full text-sm outline-none"
              placeholder="Search your knowledge…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <button type="submit" aria-label="Search knowledge" className="min-h-11 min-w-11 rounded-lg text-slate-500 hover:bg-violet-50 hover:text-brand">
            <Search size={16} aria-hidden="true" />
          </button>
        </form>
      </div>

      <form onSubmit={create} className="grid gap-4 rounded-3xl border border-slate-100 bg-white p-6 md:grid-cols-4">
        <label className="text-xs font-semibold text-slate-600 md:col-span-2">
          Title
          <input name="knowledge_title" autoComplete="off" required maxLength={255} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="text-xs font-semibold text-slate-600">
          Type
          <select name="item_type" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" value={itemType} onChange={(event) => setItemType(event.target.value as KnowledgeItem["item_type"])}>
            <option value="note">Note</option>
            <option value="concept">Concept</option>
            <option value="question">Question</option>
            <option value="insight">Insight</option>
            <option value="quote">Quote</option>
            <option value="resource">Resource</option>
            <option value="summary">Summary</option>
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">
          Tags
          <input name="tags" autoComplete="off" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" placeholder="design, systems…" value={tagInput} onChange={(event) => setTagInput(event.target.value)} />
        </label>
        <label className="text-xs font-semibold text-slate-600 md:col-span-4">
          Content
          <textarea name="content" className="mt-2 min-h-28 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" value={content} onKeyDown={submitOnModifierEnter} onChange={(event) => setContent(event.target.value)} />
        </label>
        {error && <p role="alert" aria-live="assertive" className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 md:col-span-4">{error}</p>}
        {message && <p role="status" aria-live="polite" className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700 md:col-span-4">{message}</p>}
        <button disabled={busy === "create"} aria-busy={busy === "create"} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-60 md:col-span-4 md:w-fit">
          {busy === "create" ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />} Capture knowledge
        </button>
      </form>

      {loading ? (
        <div aria-busy="true" aria-label="Loading knowledge" role="status" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((item) => <div key={item} className="h-[288px] animate-pulse rounded-2xl border border-slate-100 bg-slate-100" />)}
        </div>
      ) : (
      <div
        ref={gridRef}
        role="list"
        aria-label="Knowledge items"
        onScroll={(event) => setGridScrollTop(event.currentTarget.scrollTop)}
        className={useVirtualization ? "overflow-y-auto overscroll-contain" : ""}
        style={useVirtualization ? { maxHeight: GRID_VIEWPORT_HEIGHT } : undefined}
      >
        {useVirtualization && <div aria-hidden="true" style={{ height: firstRow * GRID_ROW_HEIGHT }} />}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" style={gridWidth ? { gridTemplateColumns: `repeat(${gridColumns}, minmax(0, 1fr))` } : undefined}>
        {visibleItems.map((item) => (
          <article role="listitem" key={item.id} className="flex h-[288px] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-brand">{item.item_type} · {item.understanding_status.replace("_", " ")}</p>
                <h2 className="mt-2 line-clamp-2 break-words text-lg font-semibold text-ink">{item.title}</h2>
              </div>
              <button type="button" disabled={Boolean(busy)} onClick={() => void toggleFavorite(item)} className={`min-h-11 min-w-11 shrink-0 rounded-lg ${item.is_favorite ? "text-amber-500" : "text-slate-400"}`} aria-label={item.is_favorite ? `Remove ${item.title} from favorites` : `Add ${item.title} to favorites`}><Star size={18} fill={item.is_favorite ? "currentColor" : "none"} aria-hidden="true" /></button>
            </div>
            {item.content && <p className="mt-3 line-clamp-3 break-words text-sm leading-6 text-slate-500">{item.content}</p>}
            {item.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {item.tags.slice(0, 4).map((tag) => <span key={tag} className="max-w-full break-all rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-700">{tag}</span>)}
                {item.tags.length > 4 && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">+{item.tags.length - 4} more</span>}
              </div>
            )}
            <div className="mt-auto flex items-center gap-2 border-t border-slate-100 pt-3">
              <button type="button" disabled={Boolean(busy)} onClick={() => void archiveItem(item)} className="inline-flex min-h-11 items-center gap-1 px-2 text-xs font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-50"><Archive size={14} aria-hidden="true" /> Archive</button>
              <button type="button" disabled={Boolean(busy)} onClick={() => void removeItem(item)} className="ml-auto min-h-11 px-2 text-xs font-semibold text-rose-600 hover:text-rose-800 disabled:opacity-50">Delete</button>
            </div>
          </article>
        ))}
        </div>
        {useVirtualization && <div aria-hidden="true" style={{ height: Math.max(0, (totalRows - lastRow) * GRID_ROW_HEIGHT - 16) }} />}
      </div>
      )}
      {!loading && items.length === 0 && !error && <section className="rounded-2xl border border-dashed border-violet-200 bg-violet-50/50 p-8 text-center">
        <h2 className="font-semibold text-ink">{search ? "No ideas match this search" : "Your vault is ready for its first idea"}</h2>
        <p className="mt-2 text-sm text-slate-500">{search ? "Try another search or clear the current query." : "Capture a note above or import a collection of files to get started."}</p>
        {search && <button type="button" onClick={() => setSearch("")} className="mt-3 min-h-11 rounded-xl px-3 text-sm font-semibold text-brand">Clear search</button>}
      </section>}
    </div>
  );
}
