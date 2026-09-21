import { groupBySlot, roundRobinComplete, bracketStatus } from "../lib/leagueLogic";
import MatchRow from "./MatchRow";
import ChampionBanner from "./ChampionBanner";

function roundLabel(index, totalRounds) {
  const remaining = totalRounds - index;
  if (remaining === 1) return "Final";
  if (remaining === 2) return "Semifinal";
  if (remaining === 3) return "Quartas de final";
  if (remaining === 4) return "Oitavas de final";
  return `Fase ${index + 1}`;
}

export default function TournamentMatchesTab({
  league,
  playersById,
  isAdmin,
  onScoreChange,
  onGenerateRoundRobin,
  onGenerateBracket,
  onAdvanceBracket,
  error,
}) {
  const mode = league.tournamentMode || "grupos";
  const hasGroupStage = mode !== "mataMata";
  const hasBracket = mode !== "grupos";
  const pairs = league.pairs || [];

  const matchesById = {};
  (league.matches || []).forEach((m) => (matchesById[m.id] = m));

  const pairName = (pairId) => {
    const pair = pairs.find((p) => p.id === pairId);
    if (!pair) return "?";
    return pair.playerIds.map((id) => playersById[id]?.name || "?").join(" & ");
  };

  const teamName = (ids) => ids.map((id) => playersById[id]?.name || "?").join(" & ");

  // Dupla que caiu naquela partida de mata-mata, pra dar um fechamento visual
  // em vez de ela só sumir das fases seguintes.
  const eliminatedNote = (match) => {
    if (match.scoreA == null || match.scoreB == null) return null;
    const loserTeam = match.scoreA > match.scoreB ? match.teamB : match.teamA;
    return `${teamName(loserTeam)} eliminada`;
  };

  const groupMatches = (league.matches || []).filter((m) => !m.isBracket);
  const groupsDrawn = groupMatches.length > 0;
  const groupsComplete = roundRobinComplete(league);

  const status = bracketStatus(league);
  // a 1ª fase já dá o tamanho da chave inteira, então dá pra saber a altura total
  const bracketRoundsTotal = status.rounds.length > 0 ? Math.log2(status.rounds[0].length * 2) : 0;

  return (
    <div className="groups-stack">
      {error && <p className="form-error" role="alert">{error}</p>}

      {hasGroupStage && (
        <section className="group-card">
          <div className="group-card-head">
            <h3 className="group-card-title">{hasBracket ? "Fase de grupos" : "Jogos"}</h3>
          </div>

          {!groupsDrawn ? (
            pairs.length < 2 ? (
              <p className="empty-note">Forme pelo menos 2 duplas na aba Duplas para gerar os jogos.</p>
            ) : isAdmin ? (
              <>
                <p className="empty-note">
                  Nada gerado ainda. Cada dupla joga uma vez contra todas as outras.
                </p>
                <button className="primary-btn" onClick={onGenerateRoundRobin}>
                  Gerar jogos
                </button>
              </>
            ) : (
              <p className="empty-note">Os jogos ainda não foram gerados.</p>
            )
          ) : (
            groupBySlot(groupMatches).map(({ slot, matches }) => (
              <div className="slot-block" key={slot}>
                <h4 className="slot-title">{slot}ª rodada</h4>
                <div className="fixtures">
                  {matches.map((m) => (
                    <MatchRow key={m.id} match={m} playersById={playersById} isAdmin={isAdmin} onScoreChange={onScoreChange} />
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {hasBracket && (
        <section className="group-card">
          <div className="group-card-head">
            <h3 className="group-card-title">Mata-mata</h3>
          </div>

          {status.rounds.length === 0 ? (
            mode === "grupos_mataMata" && !groupsComplete ? (
              <p className="empty-note">
                Lance todos os placares da fase de grupos antes de gerar o mata-mata.
              </p>
            ) : pairs.length < 2 ? (
              <p className="empty-note">Forme pelo menos 2 duplas na aba Duplas para gerar a chave.</p>
            ) : isAdmin ? (
              <button className="primary-btn" onClick={onGenerateBracket}>
                Gerar chave
              </button>
            ) : (
              <p className="empty-note">A chave ainda não foi gerada.</p>
            )
          ) : (
            <>
              {status.champion && <ChampionBanner championName={pairName(status.champion)} />}

              {status.rounds.map((round, i) => (
                <div className="slot-block" key={i}>
                  <h4 className="slot-title">{roundLabel(i, bracketRoundsTotal)}</h4>
                  <div className="fixtures">
                    {round.map((slot, idx) => {
                      if (slot.matchId) {
                        const match = matchesById[slot.matchId];
                        if (!match) return null;
                        return (
                          <MatchRow
                            key={slot.matchId}
                            match={match}
                            playersById={playersById}
                            isAdmin={isAdmin}
                            onScoreChange={onScoreChange}
                            note={eliminatedNote(match)}
                          />
                        );
                      }
                      if (slot.winner) {
                        return (
                          <p className="empty-note" key={idx}>
                            {pairName(slot.winner)} avança de bye
                          </p>
                        );
                      }
                      return (
                        <p className="empty-note" key={idx}>
                          Aguardando definição
                        </p>
                      );
                    })}
                  </div>
                </div>
              ))}

              {isAdmin && status.canAdvance && (
                <button className="primary-btn" onClick={onAdvanceBracket}>
                  Gerar próxima fase
                </button>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
