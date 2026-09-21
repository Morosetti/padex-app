import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteLeague } from "../lib/leagueActions";

export default function DeleteLeagueBox({ leagueId, leagueName }) {
  // fechado -> aviso -> confirmacao (dois "sim" separados, cada um mais explícito)
  const [step, setStep] = useState("fechado");
  const [typed, setTyped] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function handleDelete() {
    setBusy(true);
    try {
      await deleteLeague(leagueId);
      navigate("/");
    } catch (err) {
      setError("Não foi possível excluir. Só quem criou a liga pode fazer isso.");
      setBusy(false);
    }
  }

  if (step === "fechado") {
    return (
      <div className="danger-zone">
        <button className="danger-btn-outline" onClick={() => setStep("aviso")}>
          Excluir esta liga
        </button>
      </div>
    );
  }

  return (
    <div className="danger-zone open">
      <div className="danger-banner">
        <strong>ATENÇÃO: ESTA AÇÃO É PERMANENTE</strong>
        <p>
          Excluir a liga apaga <b>para sempre</b> todos os grupos, duplas, jogadores, rodadas,
          placares e a lista de participantes. <b>Não existe desfazer</b>, não existe lixeira, e
          nem você nem o suporte conseguem recuperar depois. Todo mundo que acompanha a liga
          perde o acesso na hora.
        </p>
      </div>

      {step === "aviso" && (
        <>
          <p className="danger-question">Tem certeza de que quer excluir "{leagueName}"?</p>
          <div className="danger-actions">
            <button className="primary-btn" onClick={() => setStep("fechado")}>
              Não, cancelar
            </button>
            <button className="danger-btn-outline" onClick={() => setStep("confirmacao")}>
              Sim, quero excluir
            </button>
          </div>
        </>
      )}

      {step === "confirmacao" && (
        <>
          <p className="danger-question">
            Última confirmação. Digite <b>EXCLUIR</b> no campo abaixo para liberar o botão.
          </p>
          <input
            className="danger-input"
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="EXCLUIR"
            autoFocus
          />
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="danger-actions">
            <button className="primary-btn" onClick={() => setStep("fechado")}>
              Não, cancelar
            </button>
            <button
              className="danger-btn-solid"
              disabled={typed.trim().toUpperCase() !== "EXCLUIR" || busy}
              onClick={handleDelete}
            >
              {busy ? "Excluindo…" : "Excluir permanentemente"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
