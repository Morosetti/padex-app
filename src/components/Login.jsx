import { useState } from "react";

export default function Login({ auth, note }) {
  const [mode, setMode] = useState("entrar"); // entrar | criar | esqueci
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);

  function reset(nextMode) {
    setMode(nextMode);
    setError(null);
    setInfo(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!email.trim()) return setError("Informe seu e-mail.");
    if (mode !== "esqueci" && password.length < 6)
      return setError("A senha precisa ter pelo menos 6 caracteres.");
    if (mode === "criar" && !name.trim()) return setError("Informe seu nome.");

    setBusy(true);
    try {
      if (mode === "entrar") {
        const { error } = await auth.loginEmail(email.trim(), password);
        if (error) setError("E-mail ou senha incorretos.");
      } else if (mode === "criar") {
        const { data, error } = await auth.signUpEmail(email.trim(), password, name.trim());
        if (error) {
          setError(error.message.includes("already") ? "Esse e-mail já tem conta." : "Não foi possível criar a conta.");
        } else if (!data.session) {
          setInfo("Conta criada. Confira seu e-mail para confirmar o cadastro antes de entrar.");
        }
      } else {
        const { error } = await auth.sendReset(email.trim());
        if (error) setError("Não foi possível enviar o e-mail.");
        else setInfo("Se existe uma conta com esse e-mail, o link de redefinição já está a caminho.");
      }
    } catch (err) {
      setError("Algo deu errado. Tente de novo.");
    }
    setBusy(false);
  }

  const titles = { entrar: "Entrar", criar: "Criar conta", esqueci: "Recuperar senha" };
  const buttons = { entrar: "Entrar", criar: "Criar conta", esqueci: "Enviar link" };

  return (
    <div className="auth-card">
      <div className="auth-brand">Padex</div>
      <h1>{titles[mode]}</h1>
      {note && mode === "entrar" && <p className="auth-sub">{note}</p>}

      <form onSubmit={handleSubmit} className="auth-form">
        {mode === "criar" && (
          <input
            type="text"
            placeholder="Seu nome"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        )}
        <input
          type="email"
          placeholder="E-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
        {mode !== "esqueci" && (
          <input
            type="password"
            placeholder="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "criar" ? "new-password" : "current-password"}
          />
        )}

        {error && <p className="form-error" role="alert">{error}</p>}
        {info && <p className="form-info" aria-live="polite">{info}</p>}

        <button type="submit" className="primary-btn full" disabled={busy}>
          {busy ? "Aguarde…" : buttons[mode]}
        </button>
      </form>

      <div className="auth-links">
        {mode === "entrar" && (
          <>
            <button className="link-btn" onClick={() => reset("esqueci")}>
              Esqueci minha senha
            </button>
            <button className="link-btn" onClick={() => reset("criar")}>
              Criar conta
            </button>
          </>
        )}
        {mode !== "entrar" && (
          <button className="link-btn" onClick={() => reset("entrar")}>
            ← Voltar para o login
          </button>
        )}
      </div>

      {mode === "entrar" && (
        <>
          <div className="auth-divider">
            <span>ou</span>
          </div>
          <button className="oauth-btn" onClick={auth.loginGoogle}>
            Continuar com Google
          </button>
          <button className="oauth-btn facebook" onClick={auth.loginFacebook}>
            Continuar com Facebook
          </button>
        </>
      )}
    </div>
  );
}
