import { useEffect, useState } from "react";
import { supabase } from "../supabase";

export function useAuth() {
  // undefined = ainda carregando, null = deslogado, objeto = logado
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // O login social do Supabase é por redirecionamento (a página sai e volta).
  // redirectTo mantém a pessoa na mesma URL de onde saiu — importante pra quem
  // clica num link de convite e ainda não está logado.
  function loginWith(provider) {
    return supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.href },
    });
  }

  return {
    user,
    loading: user === undefined,

    loginGoogle: () => loginWith("google"),
    loginFacebook: () => loginWith("facebook"),

    loginEmail: (email, password) => supabase.auth.signInWithPassword({ email, password }),

    // emailRedirectTo mantém a pessoa na mesma URL de onde saiu — mesmo motivo
    // do OAuth acima. Se o cadastro exigir confirmação por e-mail, o link de
    // confirmação abre de novo em /l/:leagueId (ou onde a pessoa estava) e a
    // sessão é detectada automaticamente, sem precisar clicar no convite de novo.
    signUpEmail: (email, password, name) =>
      supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name }, emailRedirectTo: window.location.href },
      }),

    // Manda o e-mail de redefinição. O link sempre leva pra rota /reset (é a
    // única forma de capturar o token de recuperação), mas carrega em "next"
    // pra onde a pessoa estava — importante pra quem esqueceu a senha no meio
    // de um convite: depois de trocar a senha ela volta pra liga, não pra Home.
    sendReset: (email) =>
      supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset?next=${encodeURIComponent(
          window.location.pathname + window.location.search
        )}`,
      }),

    updatePassword: (password) => supabase.auth.updateUser({ password }),

    logout: () => supabase.auth.signOut(),
  };
}
