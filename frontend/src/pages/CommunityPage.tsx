import { useEffect, useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import {
  createCommunityPost,
  getCommunityFeed,
  type CommunityPost,
} from "../services/api";
import { submitOnModifierEnter } from "../utils/formHandlers";
import { useUnsavedChangesWarning } from "../hooks/useUnsavedChangesWarning";
import VirtualizedList from "../components/VirtualizedList";

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function CommunityPage() {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState<CommunityPost["visibility"]>("private");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  useUnsavedChangesWarning(Boolean(body.trim()));

  const load = async () => {
    setLoading(true);
    try {
      setPosts(await getCommunityFeed());
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load community");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const publish = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await createCommunityPost(body.trim(), visibility);
      setBody("");
      await load();
      setMessage("Your post was published.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to publish");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <div>
        <p className="section-label">Community</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink">Share knowledge intentionally</h1>
        <p className="mt-2 text-sm text-slate-500">Posts remain private unless you explicitly choose connections or public visibility.</p>
      </div>

      <form onSubmit={publish} className="space-y-4 rounded-3xl border border-slate-100 bg-white p-6">
        <label className="block text-xs font-semibold text-slate-600">Post
          <textarea name="post_body" required maxLength={2000} className="mt-2 min-h-28 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" placeholder="Share an idea, insight, or reflection…" value={body} onKeyDown={submitOnModifierEnter} onChange={(event) => setBody(event.target.value)} />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="text-xs font-semibold text-slate-600">Visibility
          <select name="visibility" className="ml-2 min-h-11 rounded-xl border border-slate-200 px-3 py-2.5 text-sm" value={visibility} onChange={(event) => setVisibility(event.target.value as CommunityPost["visibility"])}>
            <option value="private">Private</option>
            <option value="connections">Connections</option>
            <option value="public">Public</option>
          </select>
          </label>
          <button disabled={busy} aria-busy={busy} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-60">
            {busy && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />} Publish
          </button>
        </div>
      </form>
      {error && <p role="alert" aria-live="assertive" className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
      {message && <p role="status" aria-live="polite" className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{message}</p>}

      <div className="space-y-4">
        {loading && (
          <div role="status" aria-live="polite" aria-busy="true" className="h-[240px] animate-pulse rounded-2xl bg-slate-100">
            <span className="sr-only">Loading community posts…</span>
          </div>
        )}
        <VirtualizedList
          items={posts}
          label="Community posts"
          itemHeight={240}
          keyForItem={(post) => post.id}
          renderItem={(post) => (
          <article className="h-full rounded-2xl border border-slate-100 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-brand">Community post</p>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">{post.visibility}</span>
            </div>
            <p className="mt-3 line-clamp-5 break-words text-sm leading-6 text-slate-600">{post.body}</p>
            <p className="mt-3 text-[10px] text-slate-400">{dateTimeFormatter.format(new Date(post.created_at))}</p>
          </article>
          )}
        />
        {!loading && posts.length === 0 && !error && <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">No posts are visible yet. Your first post stays private unless you choose a wider audience.</p>}
      </div>
    </div>
  );
}
