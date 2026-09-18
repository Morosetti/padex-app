import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useProfileStats } from "../hooks/useProfileStats";
import Login from "./Login";

function displayName(user) {
  const meta = user.user_metadata || {};
  return meta.full_name || meta.name || user.email || "Sem nome";
}

function photoUrl(user) {
  const meta = user.user_metadata || {};
  return meta.avatar_url || meta.picture || null;
}

export default function Profile() {
  const auth = useAuth();
  const { user, loading } = auth;
  const { loading: statsLoading, leagues, totals } = useProfileStats(user?.id);

  if (loading) return <p className="loading-state">Carregando…</p>;
  if (!user) return <Login auth={auth} />;

  const name = displayName(user);
  const photo = photoUrl(user);
  const linkedLeagues = leagues.filter((l) => l.linked);
  const winRate = totals && totals.played > 0 ? Math.round((totals.wins / totals.played) * 100) : null;
  const saldo = totals ? totals.pf - totals.pa : 0;

  return (
    <div>
      <p className="back-link">
        <Link to="/">← minhas ligas</Link>
      </p>

      <header className="profile-header">
        {photo ? (
          <img className="profile-avatar" src={photo} alt={name} />
        ) : (
          <div className="profile-avatar placeholder">{name.charAt(0).toUpperCase()}</div>
        )}
        <div>
          <h1 className="league-name">{name}</h1>
          <p className="profile-email">{user.email}</p>
        </div>
      </header>

      <section className="panel">
        <h3 className="panel-title">Estatísticas</h3>

        {statsLoading ? (
          <p className="empty-note">Carregando estatísticas…</p>
        ) : !totals || totals.played === 0 ? (
          <p className="empty-note">
            Suas estatísticas aparecem aqui assim que sua conta estiver vinculada a um
            atleta em alguma liga (peça pro admin te mandar o convite, ou vincule na aba
            de membros da liga).
          </p>
        ) : (
          <>
            <div className="stat-grid">
              <div className="stat-card">
                <span className="stat-value">{totals.played}</span>
                <span className="stat-label">jogos</span>
              </div>
              <div className="stat-card">
                <span className="stat-value">{totals.wins}</span>
                <span className="stat-label">vitórias</span>
              </div>
              <div className="stat-card">
                <span className="stat-value">{totals.losses}</span>
                <span className="stat-label">derrotas</span>
              </div>
              <div className="stat-card">
                <span className="stat-value">{winRate}%</span>
                <span className="stat-label">aproveitamento</span>
              </div>
              <div className="stat-card">
                <span className={"stat-value" + (saldo < 0 ? " negative" : "")}>
                  {saldo > 0 ? "+" : ""}
                  {saldo}
                </span>
                <span className="stat-label">saldo de games</span>
              </div>
            </div>

            {linkedLeagues.length > 0 && (
              <div className="table-wrap">
                <table className="standings">
                  <thead>
                    <tr>
                      <th>Liga</th>
                      <th>J</th>
                      <th>V</th>
                      <th>D</th>
                      <th>Saldo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {linkedLeagues.map((l) => (
                      <tr key={l.id}>
                        <td className="col-name">
                          <Link to={`/l/${l.id}`}>{l.name}</Link>
                        </td>
                        <td>{l.stats.played}</td>
                        <td>{l.stats.wins}</td>
                        <td>{l.stats.losses}</td>
                        <td className={l.stats.saldo < 0 ? "negative" : ""}>{l.stats.saldo}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      <section className="panel">
        <h3 className="panel-title">Em breve</h3>
        <p className="empty-note">
          Mais novidades vão aparecer aqui — histórico de confrontos, conquistas e outras
          informações do seu perfil.
        </p>
      </section>
    </div>
  );
}
