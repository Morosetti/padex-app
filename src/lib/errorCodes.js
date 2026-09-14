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
