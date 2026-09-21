import { useState } from "react";
import DaysTab from "./DaysTab";
import AthletesTab from "./AthletesTab";
import StandingsTab from "./StandingsTab";
import PairsTab from "./PairsTab";
import TournamentMatchesTab from "./TournamentMatchesTab";
import TournamentStandingsTab from "./TournamentStandingsTab";
import {
  genId,
  drawDay,
  drawFinal,
  pairKey,
  pairStandings,
  generateRoundRobin,
  generateBracket,
  advanceBracket,
  shuffled,
} from "../lib/leagueLogic";
import { persistLeague } from "../lib/leagueActions";
import { describeError } from "../lib/errorCodes";

export default function LeagueBoard({ league, isAdmin, leagueId }) {
  const [tab, setTab] = useState("jogos");
  const [error, setError] = useState(null);

  const playersById = {};
  (league.players || []).forEach((p) => (playersById[p.id] = p));

  function persist(partial) {
    setError(null);
    persistLeague(leagueId, partial, { expectedUpdatedAt: league.updatedAt }).catch((err) =>
      setError(describeError(err, "não foi possível salvar"))
    );
  }

  // Como persist(), mas devolve a promise (rejeitada em caso de erro) pra quem
  // precisa saber se a escrita deu certo — hoje só o placar, que mostra um
  // indicador de salvo/erro por jogo.
  function persistAndReport(partial) {
    setError(null);
    return persistLeague(leagueId, partial, { expectedUpdatedAt: league.updatedAt }).catch((err) => {
      setError(describeError(err, "não foi possível salvar"));
      throw err;
    });
  }

  function handleDrawDay(day) {
    const { matches, error: err } = drawDay(league, day);
    if (err) return setError(err);
    persist({ matches });
  }

  function handleDrawFinal(day) {
    const { matches, error: err } = drawFinal(league, day);
    if (err) return setError(err);
    persist({ matches });
  }

  function updateScore(matchId, field, rawValue) {
    const value = rawValue === "" ? null : Math.max(0, Math.min(99, parseInt(rawValue, 10) || 0));
    return persistAndReport({
      matches: league.matches.map((m) => (m.id === matchId ? { ...m, [field]: value } : m)),
    });
  }

  // Ajuste manual de um atleta na tabela (pontos que vieram de fora do app).
  function updateCarry(playerId, field, rawValue) {
    const value = rawValue === "" ? 0 : parseInt(rawValue, 10) || 0;
    persist({
      players: league.players.map((p) =>
        p.id === playerId ? { ...p, carry: { ...(p.carry || {}), [field]: value } } : p
      ),
    });
  }

  function addAthlete(groupId, name) {
    const athlete = { id: genId(), name };
    if (groupId) athlete.groupId = groupId;
    persist({ players: [...(league.players || []), athlete] });
  }

  function removeAthlete(playerId) {
    // tira o atleta das partidas ainda não jogadas também, senão o dia fica com
    // uma vaga fantasma; dias já disputados ficam como estão, preservando o histórico
    const matches = (league.matches || []).filter((m) => {
      const envolvido = [...m.teamA, ...m.teamB].includes(playerId);
      const jogado = m.scoreA != null && m.scoreB != null;
      return !envolvido || jogado;
    });

    if (isTorneio) {
      const pair = (league.pairs || []).find((p) => p.playerIds.includes(playerId));
      if (pair) {
        const key = pairKey(pair.playerIds[0], pair.playerIds[1]);
        const hasPlayedMatches = (league.matches || []).some(
          (m) =>
            m.scoreA != null &&
            m.scoreB != null &&
            (pairKey(m.teamA[0], m.teamA[1]) === key || pairKey(m.teamB[0], m.teamB[1]) === key)
        );
        if (hasPlayedMatches) {
          setError("Esse atleta faz dupla com jogos já pontuados — desfaça a dupla antes de remover.");
          return;
        }
      }
      persist({
        players: league.players.filter((p) => p.id !== playerId),
        pairs: (league.pairs || []).filter((p) => !p.playerIds.includes(playerId)),
        matches,
      });
      return;
    }

    persist({ players: league.players.filter((p) => p.id !== playerId), matches });
  }

  // ------------------------------------------------------------------
  // Torneio: duplas fixas, evento único
  // ------------------------------------------------------------------

  function formPair(id1, id2) {
    persist({ pairs: [...(league.pairs || []), { id: genId(), playerIds: [id1, id2] }] });
  }

  function unpair(pairId) {
    const pair = (league.pairs || []).find((p) => p.id === pairId);
    if (!pair) return;
    const key = pairKey(pair.playerIds[0], pair.playerIds[1]);
    const hasPlayedMatches = (league.matches || []).some(
      (m) =>
        m.scoreA != null &&
        m.scoreB != null &&
        (pairKey(m.teamA[0], m.teamA[1]) === key || pairKey(m.teamB[0], m.teamB[1]) === key)
    );
    if (hasPlayedMatches) {
      setError("Essa dupla já tem jogos com placar lançado — não dá pra desfazer.");
      return;
    }
    const matches = (league.matches || []).filter(
      (m) => pairKey(m.teamA[0], m.teamA[1]) !== key && pairKey(m.teamB[0], m.teamB[1]) !== key
    );
    persist({ pairs: league.pairs.filter((p) => p.id !== pairId), matches });
  }

  function handleGenerateRoundRobin() {
    const { matches, error: err } = generateRoundRobin(league);
    if (err) return setError(err);
    persist({ matches });
  }

  function handleGenerateBracket() {
    const mode = league.tournamentMode || "grupos";
    const seedIds =
      mode === "grupos_mataMata"
        ? pairStandings(league, playersById)
            .slice(0, league.qualifiersCount || 4)
            .map((r) => r.entity.id)
        : shuffled((league.pairs || []).map((p) => p.id));
    const { bracket, matches, error: err } = generateBracket(league, seedIds);
    if (err) return setError(err);
    persist({ bracket, matches });
  }

  function handleAdvanceBracket() {
    const { bracket, matches, error: err } = advanceBracket(league);
    if (err) return setError(err);
    persist({ bracket, matches });
  }

  const isTorneio = league.format === "torneio";

  const TABS = isTorneio
    ? [
        { id: "atletas", label: "Atletas" },
        { id: "duplas", label: "Duplas" },
        { id: "jogos", label: "Jogos" },
        { id: "tabela", label: "Tabela" },
      ]
    : [
        { id: "jogos", label: "Jogos" },
        { id: "atletas", label: (league.groups || []).length > 0 ? "Grupos" : "Atletas" },
        { id: "tabela", label: "Tabela" },
      ];

  return (
    <div>
      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={"tab" + (tab === t.id ? " active" : "")}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="panel">
        {tab === "jogos" &&
          (isTorneio ? (
            <TournamentMatchesTab
              league={league}
              playersById={playersById}
              isAdmin={isAdmin}
              onScoreChange={updateScore}
              onGenerateRoundRobin={handleGenerateRoundRobin}
              onGenerateBracket={handleGenerateBracket}
              onAdvanceBracket={handleAdvanceBracket}
              error={error}
            />
          ) : (
            <DaysTab
              league={league}
              playersById={playersById}
              isAdmin={isAdmin}
              onScoreChange={updateScore}
              onDrawDay={handleDrawDay}
              onDrawFinal={handleDrawFinal}
              error={error}
            />
          ))}

        {tab === "atletas" && (
          <AthletesTab
            league={league}
            isAdmin={isAdmin}
            error={error}
            onAddAthlete={addAthlete}
            onRemoveAthlete={removeAthlete}
            onRenameAthlete={(id, name) =>
              persist({ players: league.players.map((p) => (p.id === id ? { ...p, name } : p)) })
            }
            onAddGroup={(rawName) => {
              const name = (rawName || "").trim();
              if (name) persist({ groups: [...league.groups, { id: genId(), name }] });
            }}
            onRemoveGroup={(groupId) => {
              if ((league.players || []).some((p) => p.groupId === groupId)) {
                setError("Remova os atletas desse grupo antes de excluí-lo.");
                return;
              }
              persist({ groups: league.groups.filter((g) => g.id !== groupId) });
            }}
            onRenameGroup={(groupId, name) =>
              persist({ groups: league.groups.map((g) => (g.id === groupId ? { ...g, name } : g)) })
            }
          />
        )}

        {tab === "duplas" && isTorneio && (
          <PairsTab league={league} isAdmin={isAdmin} onFormPair={formPair} onUnpair={unpair} error={error} />
        )}

        {tab === "tabela" &&
          (isTorneio ? (
            <TournamentStandingsTab league={league} playersById={playersById} />
          ) : (
            <StandingsTab league={league} isAdmin={isAdmin} onCarryChange={updateCarry} />
          ))}
      </div>
    </div>
  );
}
