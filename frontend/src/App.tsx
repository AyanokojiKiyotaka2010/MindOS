import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import DashboardPage from "./pages/DashboardPage";
import AuthPage from "./pages/AuthPage";
import ProfilePage from "./pages/ProfilePage";
import VaultPage from "./pages/VaultPage";
import LearningPage from "./pages/LearningPage";
import MindtracePage from "./pages/MindtracePage";
import CommunityPage from "./pages/CommunityPage";
import { useAuth } from "./auth/AuthContext";

const GraphPage = lazy(() => import("./pages/GraphPage"));
const ImportPage = lazy(() => import("./pages/ImportPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return <main role="status" aria-live="polite" aria-busy="true" className="flex min-h-screen items-center justify-center bg-canvas text-sm text-slate-500">Loading MINDOS…</main>;
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <AuthPage mode="login" />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <AuthPage mode="register" />} />
      {user && (
        <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="settings" element={<Suspense fallback={<div role="status" aria-live="polite" aria-busy="true" className="mx-auto max-w-5xl space-y-7"><span className="sr-only">Loading settings…</span><div aria-hidden="true" className="h-20 animate-pulse rounded-2xl bg-slate-100" /><div aria-hidden="true" className="h-56 animate-pulse rounded-3xl bg-slate-100" /><div aria-hidden="true" className="h-72 animate-pulse rounded-3xl bg-slate-100" /></div>}><SettingsPage /></Suspense>} />
        <Route path="vault" element={<VaultPage />} />
        <Route path="import" element={<Suspense fallback={<div role="status" aria-live="polite" aria-busy="true" className="mx-auto max-w-6xl space-y-6"><span className="sr-only">Preparing your import tools…</span><div aria-hidden="true" className="h-24 animate-pulse rounded-2xl bg-slate-100" /><div className="grid gap-5 lg:grid-cols-[1fr_0.85fr]"><div aria-hidden="true" className="h-[480px] animate-pulse rounded-3xl bg-slate-100" /><div aria-hidden="true" className="h-72 animate-pulse rounded-3xl bg-slate-100" /></div></div>}><ImportPage /></Suspense>} />
        <Route path="graph" element={<Suspense fallback={<div role="status" aria-live="polite" aria-busy="true" className="mx-auto max-w-[1500px] space-y-6"><span className="sr-only">Arranging your knowledge graph…</span><div aria-hidden="true" className="h-24 animate-pulse rounded-2xl bg-slate-100" /><div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]"><div aria-hidden="true" className="h-[580px] animate-pulse rounded-3xl bg-[#111321]" /><div aria-hidden="true" className="h-96 animate-pulse rounded-3xl bg-slate-100" /></div></div>}><GraphPage /></Suspense>} />
        <Route path="learning" element={<LearningPage />} />
        <Route path="mindtrace" element={<MindtracePage />} />
        <Route path="community" element={<CommunityPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      )}
      {!user && <Route path="*" element={<Navigate to="/login" replace />} />}
    </Routes>
  );
}
