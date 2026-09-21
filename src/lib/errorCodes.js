// Catálogo de erros do Padex.
//
// Ideia: em vez de jogar a mensagem crua do Supabase na tela (um parágrafo
// técnico), cada erro conhecido vira uma frase curta que diz o que aconteceu
// e o que fazer a respeito. O erro técnico completo continua indo pro console
// do navegador, para quem for investigar — nunca aparece pro usuário.
//
// Ao descobrir um erro novo, adicione uma entrada aqui.

const ERRORS = [
  {
    code: "banco-desatualizado",
    label: "O app precisa de uma atualização antes de continuar. Avise quem administra esta liga.",
    match: (msg) =>
      msg.includes("create_league") &&
      (msg.includes("could not find the function") || msg.includes("is not unique")),
  },
  {
    code: "coluna-faltando",
    label: "O app precisa de uma atualização antes de continuar. Avise quem administra esta liga.",
    match: (msg) => msg.includes("column") && (msg.includes("does not exist") || msg.includes("schema cache")),
  },
  {
    code: "sem-permissao",
    label: "Você não tem permissão para fazer isso — só admins editam a liga.",
    match: (msg) => msg.includes("row-level security") || msg.includes("violates row level"),
  },
  {
    code: "convite-invalido",
    label: "Esse código de convite não é válido. Confira se digitou certo ou peça um código novo.",
    match: (msg) => msg.includes("invalid_invite_code"),
  },
  {
    code: "ja-vinculado",
    label: "Você já está vinculado a outro atleta nesta liga.",
    match: (msg) => msg.includes("already_claimed"),
  },
  {
    code: "atleta-indisponivel",
    label: "Esse atleta não está mais disponível — talvez já tenha sido vinculado a outra conta.",
    match: (msg) => msg.includes("player_unavailable"),
  },
  {
    code: "nao-e-membro",
    label: "Entre na liga antes de vincular sua conta a um atleta.",
    match: (msg) => msg.includes("not_a_member"),
  },
  {
    code: "conflito-concorrencia",
    label: "Alguém mais salvou uma mudança nesta liga agora há pouco. A tela já foi atualizada com a versão mais recente — confira e lance de novo.",
    match: (msg) => msg.includes("stale_write"),
  },
];

// Devolve uma mensagem curta e acionável para erros catalogados, ou o texto de
// fallback do chamador (completado com uma sugestão de próximo passo) para
// qualquer coisa ainda não mapeada.
export function describeError(err, fallback = "Algo deu errado") {
  const raw = err?.message || err?.hint || String(err || "");
  console.error("[Padex] erro:", raw, err);

  const hit = ERRORS.find((e) => e.match(raw.toLowerCase()));
  if (hit) return hit.label;
  const sentence = fallback.charAt(0).toUpperCase() + fallback.slice(1);
  return `${sentence}. Tente novamente em instantes.`;
}
