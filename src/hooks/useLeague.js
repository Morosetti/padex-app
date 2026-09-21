import { useEffect, useState } from "react";
import { supabase } from "../supabase";

function mapLeague(row) {
  return {
    id: row.id,
    name: row.name,
    ownerUid: row.owner_uid,
    inviteCode: row.invite_code,
    format: row.format,
    pointsWin: row.points_win,
    pointsLoss: row.points_loss,
    roundsCount: row.rounds_count,
    courtsCount: row.courts_count,
    matchesPerDay: row.matches_per_day,
    playableWeekdays: row.playable_weekdays,
    startDate: row.start_date,
    promotionEnabled: row.promotion_enabled ?? false,
    promotionSpots: row.promotion_spots ?? 0,
    relegationSpots: row.relegation_spots ?? 0,
    progressiveUnlock: row.progressive_unlock ?? true,
    finalEnabled: row.final_enabled ?? false,
    updatedAt: row.updated_at,
    partnerRepeat: row.partner_repeat ?? "evitar",
    tournamentMode: row.tournament_mode ?? "grupos",
    qualifiersCount: row.qualifiers_count ?? 4,
    groups: row.groups || [],
    pairs: row.pairs || [],
    players: row.players || [],
    matches: row.matches || [],
    bracket: row.bracket || {},
    byes: row.byes || {},
  };
}

function mapMember(row) {
  return {
    uid: row.uid,
    role: row.role,
    displayName: row.display_name,
    photoURL: row.photo_url,
    joinedAt: row.joined_at,
  };
}

// `refreshTick`: muda esse número (de fora) pra forçar uma releitura imediata
// dos membros — usado logo depois que a pessoa acabou de entrar na liga, sem
// precisar esperar o realtime confirmar a própria inserção.
export function useLeague(leagueId, uid, refreshTick) {
  const [league, setLeague] = useState(undefined); // undefined = carregando, null = não existe
  const [members, setMembers] = useState(undefined); // undefined = carregando

  useEffect(() => {
    if (!leagueId) return;
    let active = true;

    async function loadLeague() {
      const { data, error } = await supabase.from("leagues").select("*").eq("id", leagueId).maybeSingle();
      if (!active) return;
      setLeague(error || !data ? null : mapLeague(data));
    }
    loadLeague();

    const channel = supabase
      .channel(`league-${leagueId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "leagues", filter: `id=eq.${leagueId}` },
        loadLeague
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [leagueId]);

  useEffect(() => {
    if (!leagueId) return;
    let active = true;

    async function loadMembers() {
      const { data, error } = await supabase.from("league_members").select("*").eq("league_id", leagueId);
      if (!active) return;
      setMembers(error ? [] : (data || []).map(mapMember));
    }
    loadMembers();

    const channel = supabase
      .channel(`members-${leagueId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "league_members", filter: `league_id=eq.${leagueId}` },
        loadMembers
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [leagueId, refreshTick]);

  const role = !uid || members === undefined ? undefined : members.find((m) => m.uid === uid)?.role ?? null;

  return { league, role, members: members || [] };
}
