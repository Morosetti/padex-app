import StandingsTable from "./StandingsTable";
import ChampionBanner from "./ChampionBanner";
import { pairStandings, bracketStatus } from "../lib/leagueLogic";

export default function TournamentStandingsTab({ league, playersById }) {
  const mode = league.tournamentMode || "grupos";
  const hasGroupStage = mode !== "mataMata";

  if (hasGroupStage) {
    const rows = pairStandings(league, playersById);
    return (
      <div className="groups-stack">
        <section className="group-card">
          <StandingsTable rows={rows} nameLabel="Dupla" emptyNote="Nenhuma dupla formada ainda." />
        </section>
      </div>
    );
  }

  const status = bracketStatus(league);
  const pairs = league.pairs || [];
  const pairName = (pairId) => {
    const pair = pairs.find((p) => p.id === pairId);
    if (!pair) return "?";
    return pair.playerIds.map((id) => playersById[id]?.name || "?").join(" & ");
  };

  if (status.rounds.length === 0) {
    return <p className="empty-note">A classificação aparece depois que a chave for gerada, na aba Jogos.</p>;
  }

  const final = status.rounds[status.rounds.length - 1][0];
  const runnerUp = final
    ? [final.a, final.b].find((id) => id != null && id !== status.champion)
    : null;

  return (
    <div className="groups-stack">
      <section className="group-card">
        {status.champion ? (
          <ChampionBanner
            championName={pairName(status.champion)}
            runnerUpName={runnerUp ? pairName(runnerUp) : null}
          />
        ) : (
          <p className="empty-note">A final ainda não tem resultado.</p>
        )}
      </section>
    </div>
  );
}
