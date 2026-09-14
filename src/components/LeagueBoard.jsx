import { useState } from "react";
import DaysTab from "./DaysTab";
import AthletesTab from "./AthletesTab";
import StandingsTab from "./StandingsTab";
import { genId, drawDay, drawFinal } from "../lib/leagueLogic";
import { persistLeague } from "../lib/leagueActions";
import { describeError } from "../lib/errorCodes";

export default function LeagueBoard({ league, isAdmin, leagueId }) {
  const [tab, setTab] = useState("jogos");
  const [error, setError] = useState(null);

  const playersById = {};
  (league.players || []).forEach((p) => (playersById[p.id] = p));

  function persist(partial) {
    setError(null);
    persistLeague(leagueId, partial).catch((err) => setError(describeError(err, "não foi possível salvar")));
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
    const value = rawValue === "" ? null : Math.max(0, parseInt(rawValue, 10) || 0);
    persist({ matches: league.matches.map((m) => (m.id === matchId ? { ...m, [field]: value } : m)) });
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
    persist({ players: league.players.filter((p) => p.id !== playerId), matches });
  }

  const TABS = [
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
        {tab === "jogos" && (
          <DaysTab
            league={league}
            playersById={playersById}
            isAdmin={isAdmin}
            onScoreChange={updateScore}
            onDrawDay={handleDrawDay}
            onDrawFinal={handleDrawFinal}
            error={error}
          />
        )}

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

        {tab === "tabela" && (
          <StandingsTab league={league} isAdmin={isAdmin} onCarryChange={updateCarry} />
        )}
      </div>
    </div>
  );
}
