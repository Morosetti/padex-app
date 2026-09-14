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

    signUpEmail: (email, password, name) =>
      supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name }, emailRedirectTo: window.location.origin },
      }),

    // Manda o e-mail de redefinição. O link leva pra rota /reset, onde a pessoa
    // digita a senha nova.
    sendReset: (email) =>
      supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset`,
      }),

    updatePassword: (password) => supabase.auth.updateUser({ password }),

    logout: () => supabase.auth.signOut(),
  };
}
