import { useEffect, useState } from "react";
import { supabase } from "../supabase";
import { computeStandings } from "../lib/leagueLogic";

// Estatísticas da pessoa logada, por liga: só existem pras ligas onde a conta
// está vinculada a um atleta (veja ClaimPlayerBox / claim_player no banco).
// Não usa nome pra "adivinhar" — só conta o que foi vinculado de propósito.
export function useProfileStats(uid) {
  const [state, setState] = useState({ loading: true, leagues: [], totals: null });

  useEffect(() => {
    if (!uid) {
      setState({ loading: false, leagues: [], totals: null });
      return;
    }
    let active = true;

    async function load() {
      const { data, error } = await supabase
        .from("league_members")
        .select("league_id, role, joined_at, leagues(name, format, players, matches, points_win, points_loss)")
        .eq("uid", uid)
        .order("joined_at", { ascending: false });
      if (!active) return;
      if (error) {
        setState({ loading: false, leagues: [], totals: null });
        return;
      }

      const rows = (data || []).map((row) => {
        const league = row.leagues;
        if (!league) {
          return { id: row.league_id, name: "(liga removida)", role: row.role, linked: false };
        }
        const players = league.players || [];
        const me = players.find((p) => p.uid === uid);
        if (!me) {
          return { id: row.league_id, name: league.name, format: league.format, role: row.role, linked: false };
        }
        const standings = computeStandings(players, league.matches, league.points_win, league.points_loss);
        const mine = standings.find((s) => s.entity.id === me.id);
        return {
          id: row.league_id,
          name: league.name,
          format: league.format,
          role: row.role,
          linked: true,
          stats: mine,
        };
      });

      const totals = rows.reduce(
        (acc, r) => {
          if (!r.linked || !r.stats) return acc;
          return {
            played: acc.played + r.stats.played,
            wins: acc.wins + r.stats.wins,
            losses: acc.losses + r.stats.losses,
            pf: acc.pf + r.stats.pf,
            pa: acc.pa + r.stats.pa,
          };
        },
        { played: 0, wins: 0, losses: 0, pf: 0, pa: 0 }
      );

      if (!active) return;
      setState({ loading: false, leagues: rows, totals });
    }

    load();
    return () => {
      active = false;
    };
  }, [uid]);

  return state;
}
