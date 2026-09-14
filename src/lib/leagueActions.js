import { supabase } from "../supabase";
import { genId, drawDay, drawFinal } from "./leagueLogic";

function profileFrom(user) {
  const meta = user.user_metadata || {};
  return {
    displayName: meta.full_name || meta.name || user.email || "Sem nome",
    photoURL: meta.avatar_url || meta.picture || null,
  };
}

// Cria a liga inteira (linha em `leagues` + o criador como admin em
// `league_members`) numa função do banco (create_league), que roda como uma
// transação só — evita qualquer condição de corrida entre as duas tabelas.
export async function createLeague(name, format, config, user) {
  const { displayName, photoURL } = profileFrom(user);
  const groups = (config.groupNames || []).map((n) => ({ id: genId(), name: n }));

  const { data, error } = await supabase.rpc("create_league", {
    p_name: name,
    p_format: format,
    p_points_win: config.pointsWin,
    p_points_loss: config.pointsLoss,
    p_rounds_count: config.roundsCount,
    p_courts_count: config.courtsCount,
    p_matches_per_day: config.matchesPerDay,
    p_playable_weekdays: config.playableWeekdays,
    p_start_date: config.startDate,
    p_groups: groups,
    p_display_name: displayName,
    p_photo_url: photoURL,
    p_promotion_enabled: !!config.promotionEnabled,
    p_promotion_spots: config.promotionSpots || 0,
    p_relegation_spots: config.relegationSpots || 0,
    p_progressive_unlock: !!config.progressiveUnlock,
    p_final_enabled: !!config.finalEnabled,
  });
  if (error) throw error;

  // Gravado num segundo passo, de propósito: assim a função create_league do
  // banco não precisa mudar de assinatura a cada campo novo.
  if (config.partnerRepeat && config.partnerRepeat !== "evitar") {
    await persistLeague(data, { partnerRepeat: config.partnerRepeat });
  }
  return data;
}

// Entrar como visualizador é só um insert simples — a política de segurança
// do banco permite que qualquer pessoa logada se adicione como "viewer"
// (o link em si funciona como o convite).
export async function joinLeagueAsViewer(leagueId, user) {
  const { displayName, photoURL } = profileFrom(user);
  const { error } = await supabase.from("league_members").insert({
    league_id: leagueId,
    uid: user.id,
    role: "viewer",
    display_name: displayName,
    photo_url: photoURL,
  });
  if (error) throw error;
}

// Traduz as chaves usadas pelos componentes (camelCase) pras colunas do banco
// (snake_case). Coluna nova precisa entrar aqui E em mapLeague (useLeague.js).
const COLUMN_MAP = {
  name: "name",
  groups: "groups",
  players: "players",
  matches: "matches",
  pointsWin: "points_win",
  pointsLoss: "points_loss",
  roundsCount: "rounds_count",
  courtsCount: "courts_count",
  matchesPerDay: "matches_per_day",
  playableWeekdays: "playable_weekdays",
  startDate: "start_date",
  promotionEnabled: "promotion_enabled",
  promotionSpots: "promotion_spots",
  relegationSpots: "relegation_spots",
  progressiveUnlock: "progressive_unlock",
  finalEnabled: "final_enabled",
  partnerRepeat: "partner_repeat",
};

export async function persistLeague(leagueId, partial) {
  const dbPartial = {};
  Object.entries(partial).forEach(([key, value]) => {
    dbPartial[COLUMN_MAP[key] || key] = value;
  });
  dbPartial.updated_at = new Date().toISOString();
  const { error } = await supabase.from("leagues").update(dbPartial).eq("id", leagueId);
  if (error) throw error;
}

export async function setMemberRole(leagueId, uid, role) {
  const { error } = await supabase
    .from("league_members")
    .update({ role })
    .eq("league_id", leagueId)
    .eq("uid", uid);
  if (error) throw error;
}

export async function removeMember(leagueId, uid) {
  const { error } = await supabase.from("league_members").delete().eq("league_id", leagueId).eq("uid", uid);
  if (error) throw error;
}

// Exclui a liga inteira. Os membros somem junto (a tabela league_members tem
// "on delete cascade"). Só o criador consegue — a política do banco garante
// isso mesmo que alguém chame por fora do app.
export async function deleteLeague(leagueId) {
  const { error } = await supabase.from("leagues").delete().eq("id", leagueId);
  if (error) throw error;
}

// Re-exporta os sorteios: funções puras, sem tocar no banco. Quem chama decide
// quando persistir o resultado com persistLeague({ matches }).
export { drawDay, drawFinal };
