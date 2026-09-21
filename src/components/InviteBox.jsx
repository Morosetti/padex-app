import { useEffect, useState } from "react";
import { resetInviteCode } from "../lib/leagueActions";
import { describeError } from "../lib/errorCodes";

export default function InviteBox({ leagueId, inviteCode }) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [code, setCode] = useState(inviteCode);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState(null);
  const link = `${window.location.origin}/l/${leagueId}`;

  // Sincroniza se o código mudar por fora (outra aba, outro admin) — o realtime
  // já traz o valor novo pro objeto da liga.
  useEffect(() => setCode(inviteCode), [inviteCode]);

  async function copy(text, setFlag) {
    try {
      await navigator.clipboard.writeText(text);
      setFlag(true);
      setTimeout(() => setFlag(false), 2000);
    } catch (e) {
      // clipboard indisponível nesse navegador; a pessoa pode selecionar o texto manualmente
    }
  }

  async function handleReset() {
    setResetting(true);
    setError(null);
    try {
      const newCode = await resetInviteCode(leagueId);
      setCode(newCode);
    } catch (err) {
      setError(describeError(err, "não foi possível gerar um novo código"));
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="invite-box">
      <h3>Convidar participantes</h3>
      <p className="invite-note">
        Envie o link ou o código abaixo. Quem entrar com Google ou Facebook passa a ver a
        liga automaticamente, no modo visualização. Se a pessoa já tem um nome cadastrado
        como atleta, ela pode vincular a conta a ele na aba de membros, sem perder o
        histórico de jogos.
      </p>

      <div className="invite-row">
        <input type="text" readOnly aria-label="Link de convite" value={link} onFocus={(e) => e.target.select()} />
        <button className="primary-btn" onClick={() => copy(link, setCopiedLink)}>
          {copiedLink ? "Copiado!" : "Copiar link"}
        </button>
      </div>

      <div className="invite-code-block">
        <span className="invite-code-label">ou código de acesso</span>
        <div className="invite-row">
          <input
            type="text"
            readOnly
            aria-label="Código de acesso"
            value={code || ""}
            className="invite-code-input"
            onFocus={(e) => e.target.select()}
          />
          <button className="primary-btn" onClick={() => copy(code, setCopiedCode)}>
            {copiedCode ? "Copiado!" : "Copiar código"}
          </button>
          <button className="link-btn" onClick={handleReset} disabled={resetting}>
            {resetting ? "gerando…" : "gerar novo código"}
          </button>
        </div>
        <p className="invite-note">
          Ao gerar um novo código, o anterior deixa de funcionar. Quem já entrou na liga
          continua com acesso normal.
        </p>
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
    </div>
  );
}
