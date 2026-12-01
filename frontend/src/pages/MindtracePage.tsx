import { useEffect, useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import {
  addDecisionOutcome,
  createDecision,
  createReflection,
  listDecisions,
  listReflections,
  type Decision,
  type Reflection,
} from "../services/api";
import { submitOnModifierEnter } from "../utils/formHandlers";
import { useUnsavedChangesWarning } from "../hooks/useUnsavedChangesWarning";
import VirtualizedList from "../components/VirtualizedList";

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function MindtracePage() {
  const [reflections, setReflections] = useState<Reflection[]>([]);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [reflectionTitle, setReflectionTitle] = useState("");
  const [reflectionBody, setReflectionBody] = useState("");
  const [decisionTitle, setDecisionTitle] = useState("");
  const [options, setOptions] = useState("");
  const [chosen, setChosen] = useState("");
  const [rationale, setRationale] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [loading, setLoading] = useState(true);
  useUnsavedChangesWarning(Boolean(
    reflectionTitle.trim() || reflectionBody.trim() || decisionTitle.trim()
    || options.trim() || chosen.trim() || rationale.trim()
  ));

  const load = async () => {
    setLoading(true);
    try {
      const [nextReflections, nextDecisions] = await Promise.all([listReflections(), listDecisions()]);
      setReflections(nextReflections);
      setDecisions(nextDecisions);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load Mindtrace");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const saveReflection = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy("reflection");
    try {
      await createReflection({ title: reflectionTitle.trim() || undefined, body: reflectionBody.trim() });
      setReflectionTitle("");
      setReflectionBody("");
      await load();
      setMessage("Reflection saved.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save reflection");
    } finally {
      setBusy("");
    }
  };

  const saveDecision = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy("decision");
    try {
      await createDecision({
        title: decisionTitle.trim(),
        options_considered: options.split(",").map((option) => option.trim()).filter(Boolean),
        chosen_option: chosen.trim() || undefined,
        rationale: rationale.trim(),
      });
      setDecisionTitle("");
      setOptions("");
      setChosen("");
      setRationale("");
      await load();
      setMessage("Decision recorded.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to record decision");
    } finally {
      setBusy("");
    }
  };

  const recordOutcome = async (decision: Decision) => {
    setError("");
    setMessage("");
    setBusy(decision.id);
    try {
      await addDecisionOutcome(decision.id, { outcome_notes: "Outcome reviewed", outcome_status: "pending" });
      await load();
      setMessage("Outcome review added.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to record outcome");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div><p className="section-label">Mindtrace</p><h1 className="mt-2 text-3xl font-semibold text-ink">Understand your thinking</h1></div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveReflection} className="space-y-4 rounded-3xl border border-slate-100 bg-white p-6">
          <h2 className="font-semibold text-ink">New reflection</h2>
          <label className="block text-xs font-semibold text-slate-600">Title
            <input name="reflection_title" autoComplete="off" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" placeholder="A short reflection title…" value={reflectionTitle} onChange={(event) => setReflectionTitle(event.target.value)} />
          </label>
          <label className="block text-xs font-semibold text-slate-600">Reflection
            <textarea name="reflection_body" required className="mt-2 min-h-32 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" placeholder="What changed in your thinking…" value={reflectionBody} onKeyDown={submitOnModifierEnter} onChange={(event) => setReflectionBody(event.target.value)} />
          </label>
          <button disabled={busy === "reflection"} aria-busy={busy === "reflection"} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-60">
            {busy === "reflection" && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />} Save reflection
          </button>
        </form>

        <form onSubmit={saveDecision} className="space-y-4 rounded-3xl border border-slate-100 bg-white p-6">
          <h2 className="font-semibold text-ink">Record a decision</h2>
          <label className="block text-xs font-semibold text-slate-600">Decision
            <input name="decision_title" autoComplete="off" required className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" placeholder="What are you deciding…" value={decisionTitle} onChange={(event) => setDecisionTitle(event.target.value)} />
          </label>
          <label className="block text-xs font-semibold text-slate-600">Options considered
            <input name="options_considered" autoComplete="off" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" placeholder="Options, separated by commas…" value={options} onChange={(event) => setOptions(event.target.value)} />
          </label>
          <label className="block text-xs font-semibold text-slate-600">Chosen option
            <input name="chosen_option" autoComplete="off" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" placeholder="Chosen option…" value={chosen} onChange={(event) => setChosen(event.target.value)} />
          </label>
          <label className="block text-xs font-semibold text-slate-600">Rationale
            <textarea name="rationale" className="mt-2 min-h-20 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" placeholder="Why this option…" value={rationale} onKeyDown={submitOnModifierEnter} onChange={(event) => setRationale(event.target.value)} />
          </label>
          <button disabled={busy === "decision"} aria-busy={busy === "decision"} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-60">
            {busy === "decision" && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />} Record decision
          </button>
        </form>
      </div>
      {error && <p role="alert" aria-live="assertive" className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
      {message && <p role="status" aria-live="polite" className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{message}</p>}

      {loading && <p role="status" aria-live="polite" aria-busy="true" className="sr-only">Loading reflections and decisions…</p>}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-semibold text-ink">Recent reflections</h2>
          {loading && <div aria-hidden="true" className="h-[220px] animate-pulse rounded-2xl bg-slate-100" />}
          <VirtualizedList
            items={reflections}
            label="Recent reflections"
            itemHeight={220}
            keyForItem={(reflection) => reflection.id}
            renderItem={(reflection) => (
            <article className="h-full rounded-2xl border border-slate-100 bg-white p-5">
              {reflection.title && <h3 className="line-clamp-2 break-words font-semibold text-ink">{reflection.title}</h3>}
              <p className="mt-2 line-clamp-3 break-words text-sm leading-6 text-slate-600">{reflection.body}</p>
              <p className="mt-3 text-[10px] text-slate-400">{dateTimeFormatter.format(new Date(reflection.reflection_date))}</p>
            </article>
            )}
          />
          {!loading && reflections.length === 0 && !error && <p className="rounded-xl border border-dashed border-slate-200 p-5 text-sm text-slate-500">Your reflections will appear here. Start with one thought above.</p>}
        </div>
        <div className="space-y-3">
          <h2 className="font-semibold text-ink">Decision log</h2>
          {loading && <div aria-hidden="true" className="h-[280px] animate-pulse rounded-2xl bg-slate-100" />}
          <VirtualizedList
            items={decisions}
            label="Decision log"
            itemHeight={280}
            keyForItem={(decision) => decision.id}
            renderItem={(decision) => (
            <article className="h-full rounded-2xl border border-slate-100 bg-white p-5">
              <h3 className="line-clamp-2 break-words font-semibold text-ink">{decision.title}</h3>
              {decision.chosen_option && <p className="mt-2 line-clamp-2 break-words text-sm"><span className="font-semibold">Chosen:</span> {decision.chosen_option}</p>}
              {decision.rationale && <p className="mt-2 line-clamp-3 break-words text-sm leading-6 text-slate-600">{decision.rationale}</p>}
              <button type="button" disabled={Boolean(busy)} onClick={() => void recordOutcome(decision)} className="mt-4 min-h-11 px-2 text-xs font-bold text-violet-700 disabled:opacity-50">
                {busy === decision.id && <LoaderCircle size={13} className="mr-1 inline animate-spin" aria-hidden="true" />}Record pending outcome
              </button>
            </article>
            )}
          />
          {!loading && decisions.length === 0 && !error && <p className="rounded-xl border border-dashed border-slate-200 p-5 text-sm text-slate-500">Record a decision above to build a useful decision log.</p>}
        </div>
      </section>
    </div>
  );
}
