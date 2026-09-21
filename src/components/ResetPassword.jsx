import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

// Só aceita um caminho relativo interno (ex: "/l/abc123") — nunca uma URL
// completa, pra não virar um redirect aberto pra fora do app.
function safeNext(next) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export default function ResetPassword() {
  const { user, loading, updatePassword } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get("next"));

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) return setError("A senha precisa ter pelo menos 6 caracteres.");
    if (password !== confirm) return setError("As senhas não são iguais.");

    setBusy(true);
    const { error } = await updatePassword(password);
    setBusy(false);
    if (error) {
      setError("Não foi possível salvar. O link pode ter expirado — peça um novo.");
      return;
    }
    // Volta pra onde a pessoa estava (ex: a liga do convite) em vez da Home —
    // assim quem esqueceu a senha no meio de um convite não perde o lugar.
    navigate(next);
  }

  if (loading) return <p className="loading-state">Carregando…</p>;

  // Sem sessão aqui significa que o link não foi aberto (ou já expirou): o
  // Supabase só autentica a pessoa quando ela chega pelo e-mail de recuperação.
  if (!user) {
    return (
      <div className="auth-card">
        <div className="auth-brand">Padex</div>
        <h1>Link inválido</h1>
        <p className="auth-sub">
          Esse link de redefinição expirou ou já foi usado. Volte ao login e peça um novo em
          "Esqueci minha senha".
        </p>
        <button className="primary-btn full" onClick={() => navigate(next)}>
          Voltar ao login
        </button>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <div className="auth-brand">Padex</div>
      <h1>Nova senha</h1>
      <p className="auth-sub">Defina a senha que você vai usar de agora em diante.</p>
      <form onSubmit={handleSubmit} className="auth-form">
        <input
          type="password"
          placeholder="Nova senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
        />
        <input
          type="password"
          placeholder="Repita a senha"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
        />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="primary-btn full" disabled={busy}>
          {busy ? "Salvando…" : "Salvar senha"}
        </button>
      </form>
    </div>
  );
}
