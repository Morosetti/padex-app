import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useLeagueList } from "../hooks/useLeagueList";
import { joinLeagueByCode } from "../lib/leagueActions";
import { describeError } from "../lib/errorCodes";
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
  const [joiningOpen, setJoiningOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState(null);
  const navigate = useNavigate();

  if (loading) return <p className="loading-state">Carregando…</p>;
  if (!user) return <Login auth={auth} />;

  async function handleJoin() {
    const code = joinCode.trim();
    if (!code) return;
    setJoining(true);
    setJoinError(null);
    try {
      const leagueId = await joinLeagueByCode(code, user);
      navigate(`/l/${leagueId}`);
    } catch (err) {
      setJoinError(describeError(err, "código inválido ou expirado"));
    } finally {
      setJoining(false);
    }
  }

  function closeJoin() {
    setJoiningOpen(false);
    setJoinCode("");
    setJoinError(null);
  }

  const showChoices = !creating && !joiningOpen;

  return (
    <div>
      <header className="app-header">
        <h1 className="league-name">Minhas ligas</h1>
        <div className="header-actions">
          <Link className="badge viewer" to="/perfil">
            {displayName(user)} · perfil
          </Link>
          <button className="badge danger" onClick={logout}>
            sair
          </button>
        </div>
      </header>

      {leagues === null ? (
        <p className="loading-state">Carregando…</p>
      ) : leagues.length === 0 ? (
        <p className="empty-note">
          Você ainda não participa de nenhuma liga. Crie a primeira ou entre com um
          código de convite que alguém te mandou.
        </p>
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

      {showChoices && (
        <div className="home-actions">
          <button className="primary-btn" onClick={() => setCreating(true)}>
            + Criar nova liga
          </button>
          <button className="secondary-btn" onClick={() => setJoiningOpen(true)}>
            Entrar com código de convite
          </button>
        </div>
      )}

      {creating && <CreateLeagueForm user={user} onDone={() => setCreating(false)} />}

      {joiningOpen && (
        <div className="join-card">
          <h3>Entrar em uma liga</h3>
          <p className="invite-note">
            Peça o código de convite pra quem administra a liga e digite abaixo.
          </p>
          <div className="add-pair">
            <input
              type="text"
              placeholder="Código de convite"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleJoin();
              }}
              autoFocus
              maxLength={6}
            />
            <button className="primary-btn" onClick={handleJoin} disabled={joining || !joinCode.trim()}>
              {joining ? "entrando…" : "Entrar"}
            </button>
          </div>
          {joinError && <p className="form-error" role="alert">{joinError}</p>}
          <button className="link-btn" onClick={closeJoin}>
            cancelar
          </button>
        </div>
      )}
    </div>
  );
}
