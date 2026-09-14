import { useMemo, useState } from "react";
import { formatDateLabel, leagueProgress, poolsOf } from "../lib/leagueLogic";

function MatchRow({ match, playersById, groupName, isAdmin, onScoreChange }) {
  const names = (ids) => ids.map((id) => playersById[id]?.name || "?").join(" & ");
  const isPlayed = match.scoreA != null && match.scoreB != null;

  return (
    <div className={"match-row" + (isPlayed ? " played" : "")}>
      <div className="match-meta">
        <span className="sched-tag">Quadra {match.court}</span>
        {match.isFinal ? (
          <span className="final-tag">Final do dia</span>
        ) : (
          groupName && <span className="round-tag">{groupName}</span>
        )}
      </div>
      <div className="match-body">
        <div className="match-name left">{names(match.teamA)}</div>
        {isAdmin ? (
          <div className="match-score-input">
            <input
              type="number"
              min="0"
              inputMode="numeric"
              defaultValue={match.scoreA ?? ""}
              onBlur={(e) => onScoreChange(match.id, "scoreA", e.target.value)}
            />
            <span className="x">×</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              defaultValue={match.scoreB ?? ""}
              onBlur={(e) => onScoreChange(match.id, "scoreB", e.target.value)}
            />
          </div>
        ) : (
          <div className="match-score">
            {isPlayed ? `${match.scoreA} × ${match.scoreB}` : <span className="pending">a definir</span>}
          </div>
        )}
        <div className="match-name right">{names(match.teamB)}</div>
      </div>
    </div>
  );
}

// Agrupa as partidas pelas rodadas do dia (cada rodada ocupa as quadras ao
// mesmo tempo). Partidas antigas, salvas antes das rodadas existirem, caem
// todas numa rodada só.
function slotsOf(matches) {
  const bySlot = {};
  matches.forEach((m) => {
    const slot = m.slot || 1;
    (bySlot[slot] = bySlot[slot] || []).push(m);
  });
  return Object.keys(bySlot)
    .map(Number)
    .sort((a, b) => a - b)
    .map((slot) => ({ slot, matches: bySlot[slot].sort((a, b) => a.court - b.court) }));
}

export default function DaysTab({ league, playersById, isAdmin, onScoreChange, onDrawDay, onDrawFinal, error }) {
  const prog = useMemo(() => leagueProgress(league), [league]);
  const poolNames = {};
  poolsOf(league).forEach((p) => (poolNames[p.id] = p.name));

  const initialDay = prog.currentDay > 0 ? prog.currentDay : 1;
  const [selected, setSelected] = useState(initialDay);
  const day = prog.days.find((d) => d.day === selected) || prog.days[0];

  // um dia está trancado quando o anterior ainda não terminou (modo progressivo)
  const isLocked = (d) => prog.lockedFrom != null && d.day >= prog.lockedFrom && !d.drawn;

  return (
    <div>
      <div className="date-chips">
        {prog.days.map((d) => (
          <button
            key={d.day}
            className={
              "date-chip" +
              (d.day === day.day ? " active" : "") +
              (d.complete ? " done" : "") +
              (isLocked(d) ? " locked" : "")
            }
            onClick={() => setSelected(d.day)}
          >
            {isLocked(d) && <span className="lock">🔒</span>}
            Dia {d.day}
            {d.date && <span className="chip-date">{formatDateLabel(d.date)}</span>}
          </button>
        ))}
      </div>

      {error && <p className="form-error">{error}</p>}

      {!day.drawn ? (
        <div className="day-empty">
          {isLocked(day) ? (
            <p className="empty-note">
              Dia trancado. Ele abre quando todos os jogos do dia {prog.lockedFrom - 1} tiverem
              placar lançado.
            </p>
          ) : isAdmin && prog.canDrawNextDay && day.day === prog.nextDay ? (
            <>
              <p className="empty-note">
                Nada sorteado ainda para este dia. O Padex monta as duplas variando parceiros e
                adversários em relação aos dias anteriores.
              </p>
              <button className="primary-btn" onClick={() => onDrawDay(day.day)}>
                Sortear dia {day.day}
              </button>
            </>
          ) : (
            <p className="empty-note">Este dia ainda não foi sorteado.</p>
          )}
        </div>
      ) : (
        <>
          {slotsOf(day.regular).map(({ slot, matches }) => (
            <section className="slot-block" key={slot}>
              <h4 className="slot-title">{slot}ª rodada do dia</h4>
              <div className="fixtures">
                {matches.map((m) => (
                  <MatchRow
                    key={m.id}
                    match={m}
                    playersById={playersById}
                    groupName={poolNames[m.groupId]}
                    isAdmin={isAdmin}
                    onScoreChange={onScoreChange}
                  />
                ))}
              </div>
            </section>
          ))}

          {league.finalEnabled && (
            <div className="final-block">
              {day.final ? (
                <MatchRow
                  match={day.final}
                  playersById={playersById}
                  isAdmin={isAdmin}
                  onScoreChange={onScoreChange}
                />
              ) : day.canDrawFinal ? (
                isAdmin ? (
                  <button className="primary-btn" onClick={() => onDrawFinal(day.day)}>
                    Sortear final do dia
                  </button>
                ) : (
                  <p className="empty-note">A final do dia ainda não foi sorteada.</p>
                )
              ) : (
                <p className="empty-note">
                  A final do dia é sorteada depois que todos os jogos acima tiverem placar — ela
                  coloca a melhor dupla do dia de cada grupo frente a frente.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
