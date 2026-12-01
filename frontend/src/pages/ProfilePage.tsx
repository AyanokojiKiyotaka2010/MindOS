import { useEffect, useMemo, useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { getMe, updateProfile, type Profile } from "../services/api";
import { useAuth } from "../auth/AuthContext";
import { useUnsavedChangesWarning } from "../hooks/useUnsavedChangesWarning";
import { submitOnModifierEnter } from "../utils/formHandlers";

export default function ProfilePage() {
  const { refresh } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [savedProfile, setSavedProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const isDirty = useMemo(() => Boolean(profile && savedProfile && (
    profile.display_name !== savedProfile.display_name
    || profile.username !== savedProfile.username
    || profile.bio !== savedProfile.bio
  )), [profile, savedProfile]);
  useUnsavedChangesWarning(isDirty);

  const loadProfile = async () => {
    setLoading(true);
    setError("");
    try {
      const nextProfile = await getMe();
      setProfile(nextProfile);
      setSavedProfile(nextProfile);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
  }, []);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!profile) return;
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const nextProfile = await updateProfile({
        display_name: profile.display_name || "",
        username: profile.username || undefined,
        bio: profile.bio || "",
      });
      setProfile(nextProfile);
      setSavedProfile(nextProfile);
      await refresh();
      setMessage("Saved");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save profile");
    } finally {
      setSaving(false);
    }
  };

  if (!profile) return error
    ? (
      <section className="mx-auto max-w-3xl rounded-3xl border border-rose-200 bg-rose-50 p-7 md:p-10">
        <p role="alert" aria-live="assertive" className="text-sm text-rose-700">{error}</p>
        <button type="button" onClick={() => void loadProfile()} className="mt-4 min-h-11 rounded-lg px-3 text-sm font-bold text-rose-800 underline underline-offset-2">Try loading profile again</button>
      </section>
    )
    : (
      <div role="status" aria-live="polite" aria-busy={loading} className="mx-auto max-w-3xl space-y-5 rounded-3xl border border-slate-100 bg-white p-7 md:p-10">
        <span className="sr-only">Loading profile…</span>
        <div aria-hidden="true" className="h-4 w-20 animate-pulse rounded bg-slate-100" />
        <div aria-hidden="true" className="h-9 w-48 animate-pulse rounded bg-slate-100" />
        <div className="grid gap-5 md:grid-cols-2">
          {[0, 1, 2].map((item) => <div key={item} aria-hidden="true" className={`animate-pulse rounded-xl bg-slate-100 ${item === 2 ? "h-28 md:col-span-2" : "h-16"}`} />)}
        </div>
        <div aria-hidden="true" className="h-11 w-36 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );

  return (
    <form onSubmit={save} className="mx-auto max-w-3xl rounded-3xl border border-slate-100 bg-white p-7 md:p-10">
      <p className="section-label">Account</p>
      <h1 className="mt-2 text-3xl font-semibold text-ink">My Profile</h1>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <label className="text-xs font-semibold text-slate-600">Display name
          <input name="display_name" autoComplete="name" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" value={profile.display_name || ""} onChange={(event) => setProfile({ ...profile, display_name: event.target.value })} />
        </label>
        <label className="text-xs font-semibold text-slate-600">Username
          <input name="username" autoComplete="username" spellCheck={false} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" value={profile.username || ""} onChange={(event) => setProfile({ ...profile, username: event.target.value })} />
        </label>
        <label className="md:col-span-2 text-xs font-semibold text-slate-600">Bio
          <textarea name="bio" maxLength={500} className="mt-2 min-h-28 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" value={profile.bio || ""} onKeyDown={submitOnModifierEnter} onChange={(event) => setProfile({ ...profile, bio: event.target.value })} />
        </label>
      </div>
      {message && <p role="status" aria-live="polite" className="mt-5 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{message}</p>}
      {error && <p role="alert" aria-live="assertive" className="mt-5 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
      <button disabled={saving} aria-busy={saving} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-60">
        {saving && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />} Save changes
      </button>
    </form>
  );
}
