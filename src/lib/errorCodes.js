// Catálogo de erros do Padex.
//
// A ideia: em vez de jogar a mensagem crua do Supabase na tela (que costuma ser
// um parágrafo técnico), cada erro conhecido ganha um número curto. A mensagem
// completa continua indo pro console do navegador (F12), pra diagnóstico.
//
// Ao descobrir um erro novo, adicione uma entrada aqui com o próximo número.

const ERRORS = [
  {
    code: "01",
    label: "banco desatualizado — rode o SQL de migração mais recente no SQL Editor",
    match: (msg) =>
      msg.includes("create_league") &&
      (msg.includes("could not find the function") || msg.includes("is not unique")),
  },
  {
    code: "02",
    label: "coluna faltando no banco — rode o SQL de migração mais recente",
    match: (msg) => msg.includes("column") && (msg.includes("does not exist") || msg.includes("schema cache")),
  },
  {
    code: "03",
    label: "sem permissão para esta ação (só admins editam a liga)",
    match: (msg) => msg.includes("row-level security") || msg.includes("violates row level"),
  },
  {
    code: "04",
    label: "código de convite inválido — confira se digitou certo ou peça um código novo",
    match: (msg) => msg.includes("invalid_invite_code"),
  },
  {
    code: "05",
    label: "você já está vinculado a outro atleta nesta liga",
    match: (msg) => msg.includes("already_claimed"),
  },
  {
    code: "06",
    label: "esse atleta não está mais disponível — talvez já tenha sido vinculado a outra conta",
    match: (msg) => msg.includes("player_unavailable"),
  },
  {
    code: "07",
    label: "entre na liga antes de vincular sua conta a um atleta",
    match: (msg) => msg.includes("not_a_member"),
  },
];

// Devolve "Erro NN — explicação curta" para erros catalogados, ou "Erro 00"
// para qualquer coisa ainda não mapeada.
export function describeError(err, fallback = "falha inesperada") {
  const raw = err?.message || err?.hint || String(err || "");
  console.error("[Padex] erro:", raw, err);

  const hit = ERRORS.find((e) => e.match(raw.toLowerCase()));
  if (hit) return `Erro ${hit.code} — ${hit.label}`;
  return `Erro 00 — ${fallback} (detalhes no console, tecla F12)`;
}
