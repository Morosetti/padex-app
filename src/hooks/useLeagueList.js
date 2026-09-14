import { useEffect, useState } from "react";
import { supabase } from "../supabase";

export function useLeagueList(uid) {
  const [leagues, setLeagues] = useState(null);

  useEffect(() => {
    if (!uid) {
      setLeagues(null);
      return;
    }
    let active = true;

    async function load() {
      const { data, error } = await supabase
        .from("league_members")
        .select("league_id, role, joined_at, leagues(name, format)")
        .eq("uid", uid)
        .order("joined_at", { ascending: false });
      if (!active) return;
      if (error) {
        setLeagues([]);
        return;
      }
      setLeagues(
        (data || []).map((row) => ({
          id: row.league_id,
          role: row.role,
          name: row.leagues?.name ?? "(liga removida)",
          format: row.leagues?.format,
        }))
      );
    }

    load();

    const channel = supabase
      .channel(`memberships-${uid}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "league_members", filter: `uid=eq.${uid}` },
        load
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [uid]);

  return leagues;
}
