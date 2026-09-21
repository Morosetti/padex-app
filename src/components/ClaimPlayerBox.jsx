import { useState } from "react";
import { claimPlayer } from "../lib/leagueActions";
import { describeError } from "../lib/errorCodes";

// Pra quando alguém que já jogava na liga (cadastrado só pelo nome, sem
// conta) acaba de entrar. Deixa a pessoa vincular a própria conta àquele
// atleta — o histórico de jogos e a classificação continuam exatamente como
// estavam, só passam a "pertencer" a essa conta dali pra frente.
export default function ClaimPlayerBox({ leagueId, players, currentUid }) {
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);
  const [claimedName, setClaimedName] = useState(null);

  const alreadyLinked = (players || []).some((p) => p.uid === currentUid);
  const unclaimed = (players || []).filter((p) => !p.uid);

  if (claimedName) {
    return (
      <p className="form-info" aria-live="polite">
        Pronto! Sua conta agora está vinculada a "{claimedName}".
      </p>
    );
  }
  if (alreadyLinked || unclaimed.length === 0) return null;

  async function handleClaim(player) {
    setBusyId(player.id);
    setError(null);
    try {
      await claimPlayer(leagueId, player.id);
      setClaimedName(player.name);
    } catch (err) {
      setError(describeError(err, "não foi possível vincular esse atleta"));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="claim-box">
      <h3>Você já jogou nesta liga?</h3>
      <p className="invite-note">
        Se o seu nome já está cadastrado como atleta, vincule sua conta a ele — o
        histórico de jogos e a classificação continuam exatamente como estão.
      </p>
      <ul className="claim-list">
        {unclaimed.map((p) => (
          <li key={p.id}>
            <span>{p.name}</span>
            <button className="link-btn" disabled={busyId === p.id} onClick={() => handleClaim(p)}>
              {busyId === p.id ? "vinculando…" : "sou eu"}
            </button>
          </li>
        ))}
      </ul>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
