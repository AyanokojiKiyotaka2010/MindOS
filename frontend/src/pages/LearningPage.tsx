import { useEffect, useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { useUnsavedChangesWarning } from "../hooks/useUnsavedChangesWarning";
import VirtualizedList from "../components/VirtualizedList";
import {
  createLearningGoal,
  deleteLearningGoal,
  listLearningGoals,
  updateLearningGoal,
  type LearningGoal,
} from "../services/api";

export default function LearningPage() {
  const [goals, setGoals] = useState<LearningGoal[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  useUnsavedChangesWarning(Boolean(title.trim() || description.trim() || targetDate));

  const load = async () => {
    try {
      setGoals(await listLearningGoals());
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load goals");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy("create");
    try {
      await createLearningGoal({ title, description, status: "planned", target_date: targetDate || undefined });
      setTitle("");
      setDescription("");
      setTargetDate("");
      await load();
      setMessage("Learning goal added.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to create goal");
    } finally {
      setBusy("");
    }
  };

  const changeStatus = async (goal: LearningGoal, status: LearningGoal["status"]) => {
    setError("");
    setMessage("");
    setBusy(goal.id);
    try {
      await updateLearningGoal(goal.id, { status });
      await load();
      setMessage(`Goal marked ${status.replace("_", " ")}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update goal");
    } finally {
      setBusy("");
    }
  };

  const remove = async (goal: LearningGoal) => {
    if (!window.confirm(`Delete “${goal.title}”? This cannot be undone.`)) return;
    setError("");
    setMessage("");
    setBusy(goal.id);
    try {
      await deleteLearningGoal(goal.id);
      await load();
      setMessage("Learning goal deleted.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to delete goal");
    } finally {
      setBusy("");
    }
  };

  const completed = goals.filter((goal) => goal.status === "completed").length;
  const active = goals.filter((goal) => goal.status === "in_progress").length;

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <div>
        <p className="section-label">Learning Intelligence</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink">Choose what to learn next</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-100 bg-white p-5"><p className="text-xs text-slate-400">Active goals</p><p className="mt-2 text-3xl font-semibold text-ink">{active}</p></div>
        <div className="rounded-2xl border border-slate-100 bg-white p-5"><p className="text-xs text-slate-400">Completed</p><p className="mt-2 text-3xl font-semibold text-emerald-600">{completed}</p></div>
        <div className="rounded-2xl border border-slate-100 bg-white p-5"><p className="text-xs text-slate-400">Total goals</p><p className="mt-2 text-3xl font-semibold text-brand">{goals.length}</p></div>
      </div>

      <form onSubmit={create} className="grid gap-4 rounded-3xl border border-slate-100 bg-white p-6 md:grid-cols-2">
        <label className="text-xs font-semibold text-slate-600">Goal
          <input name="goal_title" autoComplete="off" required maxLength={255} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="text-xs font-semibold text-slate-600">Target date
          <input name="target_date" type="date" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} />
        </label>
        <label className="text-xs font-semibold text-slate-600 md:col-span-2">Description
          <textarea name="goal_description" className="mt-2 min-h-20 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
        {error && <p role="alert" aria-live="assertive" className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 md:col-span-2">{error}</p>}
        {message && <p role="status" aria-live="polite" className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700 md:col-span-2">{message}</p>}
        <button disabled={busy === "create"} aria-busy={busy === "create"} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-60 md:w-fit">
          {busy === "create" && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />} Add learning goal
        </button>
      </form>

      {loading && (
        <div role="status" aria-live="polite" aria-label="Loading learning goals" className="space-y-4" aria-busy="true">
          {[0, 1].map((item) => <div key={item} aria-hidden="true" className="h-[280px] animate-pulse rounded-2xl border border-slate-100 bg-slate-100" />)}
        </div>
      )}
      <VirtualizedList
        items={goals}
        label="Learning goals"
        itemHeight={280}
        keyForItem={(goal) => goal.id}
        renderItem={(goal) => (
          <article className="h-full rounded-2xl border border-slate-100 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-brand">{goal.status.replace("_", " ")}</p><h2 className="mt-2 line-clamp-2 break-words font-semibold text-ink">{goal.title}</h2></div>
              {goal.target_date && <p className="shrink-0 text-xs text-slate-400">Due {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(`${goal.target_date}T00:00:00`))}</p>}
            </div>
            {goal.description && <p className="mt-3 line-clamp-2 break-words text-sm leading-6 text-slate-500">{goal.description}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2">
              {goal.status !== "in_progress" && <button type="button" disabled={Boolean(busy)} onClick={() => void changeStatus(goal, "in_progress")} className="min-h-11 px-2 text-xs font-bold text-violet-700 disabled:opacity-50">Start</button>}
              {goal.status !== "completed" && <button type="button" disabled={Boolean(busy)} onClick={() => void changeStatus(goal, "completed")} className="min-h-11 px-2 text-xs font-bold text-emerald-700 disabled:opacity-50">Complete</button>}
              {goal.status !== "paused" && <button type="button" disabled={Boolean(busy)} onClick={() => void changeStatus(goal, "paused")} className="min-h-11 px-2 text-xs font-bold text-slate-500 disabled:opacity-50">Pause</button>}
              <button type="button" disabled={Boolean(busy)} onClick={() => void remove(goal)} className="ml-auto min-h-11 px-2 text-xs font-bold text-rose-600 disabled:opacity-50">Delete</button>
            </div>
          </article>
        )}
      />
      {!loading && goals.length === 0 && !error && (
        <section className="rounded-2xl border border-dashed border-violet-200 bg-violet-50/50 p-8 text-center">
          <h2 className="font-semibold text-ink">No learning goals yet</h2>
          <p className="mt-2 text-sm text-slate-500">Add a topic above to give your next learning session a clear direction.</p>
        </section>
      )}
    </div>
  );
}
