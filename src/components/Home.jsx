import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useLeagueList } from "../hooks/useLeagueList";
import Login from "./Login";
import CreateLeagueForm from "./CreateLeagueForm";

function displayName(user) {
  const meta = user.user_metadata || {};
  return meta.full_name || meta.name || user.email || "sair";
}

export default function Home() {
  const auth = useAuth();
  const { user, loading, logout } = auth;
  const leagues = useLeagueList(user?.id);
  const [creating, setCreating] = useState(false);

  if (loading) return <p className="loading-state">Carregando…</p>;
  if (!user) return <Login auth={auth} />;

  return (
    <div>
      <header className="app-header">
        <h1 className="league-name">Minhas ligas</h1>
        <button className="badge viewer" onClick={logout}>
          {displayName(user)} · sair
        </button>
      </header>

      {leagues === null ? (
        <p className="loading-state">Carregando…</p>
      ) : leagues.length === 0 ? (
        <p className="empty-note">Você ainda não participa de nenhuma liga.</p>
      ) : (
        <ul className="league-list">
          {leagues.map((l) => (
            <li key={l.id}>
              <Link to={`/l/${l.id}`}>{l.name}</Link>
              <span className={"role-tag " + l.role}>
                {l.role === "admin" ? "admin" : "visualização"}
              </span>
            </li>
          ))}
        </ul>
      )}

      {creating ? (
        <CreateLeagueForm user={user} onDone={() => setCreating(false)} />
      ) : (
        <button className="primary-btn" onClick={() => setCreating(true)}>
          + Criar nova liga
        </button>
      )}
    </div>
  );
}
