import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, useParams, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import { useLeague } from "./hooks/useLeague";
import { joinLeagueAsViewer } from "./lib/leagueActions";
import Home from "./components/Home";
import Login from "./components/Login";
import BottomNav from "./components/BottomNav";

// Carregados sob demanda: só quem entra numa liga, no perfil ou no fluxo de
// redefinir senha baixa esse código — a maioria das visitas fica só em
// Home/Login, que continuam no bundle principal.
const LeagueView = lazy(() => import("./components/LeagueView"));
const Profile = lazy(() => import("./components/Profile"));
const ResetPassword = lazy(() => import("./components/ResetPassword"));

function LeagueRoute() {
  const { leagueId } = useParams();
  const auth = useAuth();
  const { user, loading: authLoading } = auth;
  const [refreshTick, setRefreshTick] = useState(0);
  const { league, role, members } = useLeague(leagueId, user?.id, refreshTick);
  const joiningRef = useRef(false);

  useEffect(() => {
    if (user && league && role === null && !joiningRef.current) {
      joiningRef.current = true;
      joinLeagueAsViewer(leagueId, user)
        .then(() => setRefreshTick((t) => t + 1))
        .catch(() => {
          joiningRef.current = false;
        });
    }
  }, [user, league, role, leagueId]);

  if (authLoading || league === undefined) {
    return <p className="loading-state">Carregando…</p>;
  }
  if (!user) {
    return <Login auth={auth} note="Entre para acessar esta liga." />;
  }
  if (league === null) {
    return <p className="empty-note">Essa liga não existe ou o link está incorreto.</p>;
  }
  if (role === undefined || role === null) {
    return <p className="loading-state">Entrando na liga…</p>;
  }

  return <LeagueView league={league} role={role} members={members} leagueId={leagueId} user={user} />;
}

function AppShell() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const showNav = !!user && pathname !== "/reset";

  return (
    <div className={"duplas-app app-shell" + (showNav ? " has-bottom-nav" : "")}>
      <Suspense fallback={<p className="loading-state">Carregando…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/perfil" element={<Profile />} />
          <Route path="/reset" element={<ResetPassword />} />
          <Route path="/l/:leagueId" element={<LeagueRoute />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      {showNav && <BottomNav />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
