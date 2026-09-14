import { useState } from "react";

export default function InviteBox({ leagueId }) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/l/${leagueId}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      // clipboard indisponível nesse navegador; a pessoa pode selecionar o texto manualmente
    }
  }

  return (
    <div className="invite-box">
      <h3>Convidar participantes</h3>
      <p className="invite-note">
        Envie este link. Quem abrir e entrar com Google ou Facebook passa a ver a liga
        automaticamente, no modo visualização.
      </p>
      <div className="invite-row">
        <input type="text" readOnly value={link} onFocus={(e) => e.target.select()} />
        <button className="primary-btn" onClick={copy}>
          {copied ? "Copiado!" : "Copiar link"}
        </button>
      </div>
    </div>
  );
}
