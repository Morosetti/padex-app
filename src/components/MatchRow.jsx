import { useRef, useState } from "react";

export default function MatchRow({ match, playersById, groupName, isAdmin, onScoreChange, note }) {
  const names = (ids) => ids.map((id) => playersById[id]?.name || "?").join(" & ");
  const isPlayed = match.scoreA != null && match.scoreB != null;

  const inputRefs = { scoreA: useRef(null), scoreB: useRef(null) };
  const [status, setStatus] = useState({});
  const [confirming, setConfirming] = useState(null); // { field, value }

  function commit(field, value) {
    setStatus((s) => ({ ...s, [field]: "saving" }));
    Promise.resolve(onScoreChange(match.id, field, value))
      .then(() => {
        setStatus((s) => ({ ...s, [field]: "saved" }));
        setTimeout(() => setStatus((s) => ({ ...s, [field]: undefined })), 1500);
      })
      .catch(() => setStatus((s) => ({ ...s, [field]: "error" })));
  }

  function handleBlur(field, e) {
    const raw = e.target.value;
    const original = match[field];
    const parsed = raw === "" ? null : Number(raw);
    if (parsed === original) return; // nada mudou, não precisa salvar de novo
    // já tinha placar lançado: confirma antes de sobrescrever
    if (original != null) {
      setConfirming({ field, value: raw });
      return;
    }
    commit(field, raw);
  }

  function confirmOverwrite() {
    commit(confirming.field, confirming.value);
    setConfirming(null);
  }

  function cancelOverwrite() {
    const ref = inputRefs[confirming.field];
    if (ref.current) ref.current.value = match[confirming.field] ?? "";
    setConfirming(null);
  }

  function statusNote(field) {
    if (confirming?.field === field) return null;
    if (status[field] === "saving") return <span className="score-status saving" aria-live="polite">salvando…</span>;
    if (status[field] === "saved") return <span className="score-status saved" aria-live="polite">✓ salvo</span>;
    if (status[field] === "error")
      return (
        <span className="score-status error" role="alert">
          não salvou, tente de novo
        </span>
      );
    return null;
  }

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
            <div className="score-field">
              <input
                ref={inputRefs.scoreA}
                type="number"
                min="0"
                max="99"
                inputMode="numeric"
                aria-label={`Placar de ${names(match.teamA)}`}
                defaultValue={match.scoreA ?? ""}
                onBlur={(e) => handleBlur("scoreA", e)}
              />
              {statusNote("scoreA")}
            </div>
            <span className="x">×</span>
            <div className="score-field">
              <input
                ref={inputRefs.scoreB}
                type="number"
                min="0"
                max="99"
                inputMode="numeric"
                aria-label={`Placar de ${names(match.teamB)}`}
                defaultValue={match.scoreB ?? ""}
                onBlur={(e) => handleBlur("scoreB", e)}
              />
              {statusNote("scoreB")}
            </div>
          </div>
        ) : (
          <div className="match-score">
            {isPlayed ? `${match.scoreA} × ${match.scoreB}` : <span className="pending">a definir</span>}
          </div>
        )}
        <div className="match-name right">{names(match.teamB)}</div>
      </div>
      {note && <p className="match-note">{note}</p>}
      {confirming && (
        <div className="score-overwrite-confirm">
          <span>
            Esse jogo já tinha placar lançado.{" "}
            {confirming.value === "" ? "Apagar o placar?" : `Trocar para ${confirming.value}?`}
          </span>
          <button type="button" className="link-btn" onClick={confirmOverwrite}>
            Sim, trocar placar
          </button>
          <button type="button" className="link-btn" onClick={cancelOverwrite}>
            Manter placar antigo
          </button>
        </div>
      )}
    </div>
  );
}
