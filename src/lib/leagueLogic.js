export function genId() {
  return Math.random().toString(36).slice(2, 10);
}

export function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const WEEKDAY_LABELS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

// Data de hoje no fuso local ("AAAA-MM-DD"). toISOString() direto daria UTC,
// que no Brasil pode estar um dia à frente.
export function todayISO() {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

// "2026-09-12" -> "sáb 12/09"
export function formatDateLabel(iso) {
  if (!iso) return "";
  const [, m, d] = iso.split("-");
  const weekday = WEEKDAY_LABELS[new Date(`${iso}T00:00:00`).getDay()];
  return `${weekday} ${d}/${m}`;
}

/* ------------------------------------------------------------------ */
/*  Datas dos dias de jogo                                             */
/* ------------------------------------------------------------------ */

// Lista as datas jogáveis a partir de startDate, respeitando os dias da semana
// escolhidos. O dia 1 é a primeira data jogável, o dia 2 a seguinte, etc.
export function playableDates(startDate, playableWeekdays, count) {
  if (!startDate || !playableWeekdays || playableWeekdays.length === 0) return [];
  const dates = [];
  const cursor = new Date(`${startDate}T00:00:00`);
  let safety = 0;
  while (dates.length < count && safety < 2000) {
    safety++;
    if (playableWeekdays.includes(cursor.getDay())) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

export function dateForDay(league, dayNumber) {
  const dates = playableDates(league.startDate, league.playableWeekdays, dayNumber);
  return dates[dayNumber - 1] || null;
}

/* ------------------------------------------------------------------ */
/*  Pools: grupos (Liga tradicional) ou todos juntos (Americano)       */
/* ------------------------------------------------------------------ */

// Grupos valem para os dois formatos. Sem nenhum grupo criado, todo mundo joga
// num pote único.
export function poolsOf(league) {
  const players = league.players || [];
  const groups = league.groups || [];
  if (groups.length === 0) {
    return [{ id: null, name: null, players }];
  }
  return groups.map((g) => ({
    id: g.id,
    name: g.name,
    players: players.filter((p) => p.groupId === g.id),
  }));
}

/* ------------------------------------------------------------------ */
/*  Classificação individual                                           */
/* ------------------------------------------------------------------ */

// Soma os pontos de cada atleta em todas as partidas que ele disputou, não
// importa com quem fez dupla. A final conta normalmente: é um jogo com vencedor.
export function computeStandings(players, matches, pointsWin, pointsLoss, upToDay) {
  const stats = {};
  players.forEach((p) => {
    stats[p.id] = { entity: p, played: 0, wins: 0, losses: 0, pf: 0, pa: 0, pts: 0 };
  });

  (matches || []).forEach((m) => {
    if (m.scoreA == null || m.scoreB == null) return;
    if (upToDay != null && m.day > upToDay) return;
    const aWon = m.scoreA > m.scoreB;
    const bWon = m.scoreB > m.scoreA;

    const apply = (ids, own, other, won) =>
      ids.forEach((pid) => {
        const s = stats[pid];
        if (!s) return;
        s.played += 1;
        s.pf += own;
        s.pa += other;
        if (won) {
          s.wins += 1;
          s.pts += pointsWin;
        } else if (own !== other) {
          s.losses += 1;
          s.pts += pointsLoss;
        }
        // placar igual não pontua: no padel não existe empate
      });

    apply(m.teamA, m.scoreA, m.scoreB, aWon);
    apply(m.teamB, m.scoreB, m.scoreA, bWon);
  });

  // "carry": valores que o admin lançou à mão, pra quando a liga já estava em
  // andamento fora do app. Somam ao que foi calculado a partir das partidas.
  return Object.values(stats)
    .map((s) => {
      const carry = s.entity.carry || {};
      return {
        ...s,
        played: s.played + (carry.played || 0),
        wins: s.wins + (carry.wins || 0),
        pts: s.pts + (carry.pts || 0),
        saldo: s.pf - s.pa + (carry.saldo || 0),
      };
    })
    .sort(
      (x, y) =>
        y.pts - x.pts ||
        y.saldo - x.saldo ||
        y.pf - x.pf ||
        x.entity.name.localeCompare(y.entity.name)
    );
}

export function standingsForPool(league, pool, upToDay) {
  return computeStandings(pool.players, league.matches, league.pointsWin, league.pointsLoss, upToDay);
}

// Quantas duplas sobem e caem em cada grupo (posição na pirâmide de divisões).
export function zonesForGroup(league, groupIndex, groupCount) {
  if (!league.promotionEnabled || groupCount < 2) {
    return { promoteCount: 0, relegateCount: 0 };
  }
  return {
    promoteCount: groupIndex === 0 ? 0 : league.promotionSpots || 0,
    relegateCount: groupIndex === groupCount - 1 ? 0 : league.relegationSpots || 0,
  };
}

/* ------------------------------------------------------------------ */
/*  Estado dos dias: o que está liberado, travado ou concluído         */
/* ------------------------------------------------------------------ */

function matchesOfDay(league, day) {
  return (league.matches || []).filter((m) => m.day === day);
}

export function dayStatus(league, day) {
  const all = matchesOfDay(league, day);
  const regular = all.filter((m) => !m.isFinal);
  const final = all.find((m) => m.isFinal) || null;
  const scored = (m) => m.scoreA != null && m.scoreB != null;

  const drawn = regular.length > 0;
  const regularComplete = drawn && regular.every(scored);
  const needsFinal = !!league.finalEnabled;
  const finalComplete = !needsFinal || (final ? scored(final) : false);

  return {
    day,
    date: dateForDay(league, day),
    drawn,
    regular,
    final,
    regularComplete,
    // a final só é sorteada depois dos jogos normais, porque ela usa a
    // classificação do dia pra escolher os melhores
    canDrawFinal: needsFinal && regularComplete && !final,
    complete: drawn && regularComplete && finalComplete,
    untouched: drawn && regular.every((m) => !scored(m)) && !final,
  };
}

// A liga não tem um número fixo de dias: o admin vai sorteando enquanto quiser.
// A lista mostra os dias já sorteados mais o próximo, que fica visível (e
// trancado, se o dia atual ainda não terminou).
export function leagueProgress(league) {
  const drawnDays = [...new Set((league.matches || []).map((m) => m.day))].sort((a, b) => a - b);
  const currentDay = drawnDays.length ? drawnDays[drawnDays.length - 1] : 0;

  const days = [];
  for (let d = 1; d <= currentDay; d++) days.push(dayStatus(league, d));

  const progressive = league.progressiveUnlock !== false;
  const last = days[days.length - 1];
  const currentComplete = last ? last.complete : true;
  const nextDay = currentDay + 1;

  days.push(dayStatus(league, nextDay));

  return {
    days,
    currentDay,
    nextDay,
    progressive,
    currentComplete,
    canDrawNextDay: !progressive || currentComplete,
    lockedFrom: progressive && !currentComplete ? nextDay : null,
  };
}

/* ------------------------------------------------------------------ */
/*  Sorteio                                                            */
/* ------------------------------------------------------------------ */

export function pairKey(a, b) {
  return [a, b].sort().join("|");
}

// Histórico do que já foi jogado, pra evitar repetir parceiros e adversários.
function buildHistory(players, matches) {
  const partnerCount = {};
  const opponentCount = {};
  const gamesPlayed = {};
  players.forEach((p) => (gamesPlayed[p.id] = 0));

  (matches || []).forEach((m) => {
    const kA = pairKey(m.teamA[0], m.teamA[1]);
    const kB = pairKey(m.teamB[0], m.teamB[1]);
    partnerCount[kA] = (partnerCount[kA] || 0) + 1;
    partnerCount[kB] = (partnerCount[kB] || 0) + 1;
    m.teamA.forEach((x) =>
      m.teamB.forEach((y) => {
        const k = pairKey(x, y);
        opponentCount[k] = (opponentCount[k] || 0) + 1;
      })
    );
    [...m.teamA, ...m.teamB].forEach((id) => {
      if (gamesPlayed[id] != null) gamesPlayed[id] += 1;
    });
  });

  return { partnerCount, opponentCount, gamesPlayed };
}

// Escolhe os 4 atletas de uma partida e como eles se dividem em duplas.
//
// Entre os candidatos ainda disponíveis no dia, prioriza quem jogou menos
// (primeiro no dia, depois na liga inteira) e, dentro disso, a combinação que
// menos repete parceiros e adversários já usados.
function pickMatch(eligible, history, todayCount, partnerRepeat) {
  if (eligible.length < 4) return null;

  const ordered = [...eligible].sort(
    (a, b) =>
      todayCount[a] - todayCount[b] ||
      (history.gamesPlayed[a] || 0) - (history.gamesPlayed[b] || 0) ||
      Math.random() - 0.5
  );
  // janela dos mais "atrasados": dá opção de variar duplas sem explodir o
  // número de combinações a avaliar
  const window = ordered.slice(0, Math.min(8, ordered.length));

  let best = null;
  let bestCost = Infinity;

  for (let i = 0; i < window.length - 3; i++) {
    for (let j = i + 1; j < window.length - 2; j++) {
      for (let k = j + 1; k < window.length - 1; k++) {
        for (let l = k + 1; l < window.length; l++) {
          const quad = [window[i], window[j], window[k], window[l]];
          // penaliza puxar quem já jogou mais, pra não furar a fila
          const fairness = quad.reduce(
            (s, id) => s + todayCount[id] * 100 + (history.gamesPlayed[id] || 0) * 10,
            0
          );
          const splits = [
            [[quad[0], quad[1]], [quad[2], quad[3]]],
            [[quad[0], quad[2]], [quad[1], quad[3]]],
            [[quad[0], quad[3]], [quad[1], quad[2]]],
          ];
          splits.forEach(([t1, t2]) => {
            const partnerRepeats =
              (history.partnerCount[pairKey(t1[0], t1[1])] || 0) +
              (history.partnerCount[pairKey(t2[0], t2[1])] || 0);
            const opponentRepeats = t1.reduce(
              (sum, x) =>
                sum + t2.reduce((s2, y) => s2 + (history.opponentCount[pairKey(x, y)] || 0), 0),
              0
            );
            // "nunca": só aceita repetir parceiro se não houver alternativa
            // "livre": ignora o histórico de parcerias
            // "evitar" (padrão): repete só quando compensa pela justiça dos jogos
            const pesoParceria =
              partnerRepeat === "livre" ? 0 : partnerRepeat === "nunca" ? 100000 : 30;
            const cost = fairness + partnerRepeats * pesoParceria + opponentRepeats * 10;
            if (cost < bestCost) {
              bestCost = cost;
              best = [t1, t2];
            }
          });
        }
      }
    }
  }

  return best;
}

// Registra no histórico corrente a partida recém-montada, pra que as próximas
// partidas do mesmo dia já evitem repetir essas duplas.
function recordInHistory(history, teamA, teamB) {
  const kA = pairKey(teamA[0], teamA[1]);
  const kB = pairKey(teamB[0], teamB[1]);
  history.partnerCount[kA] = (history.partnerCount[kA] || 0) + 1;
  history.partnerCount[kB] = (history.partnerCount[kB] || 0) + 1;
  teamA.forEach((x) =>
    teamB.forEach((y) => {
      const k = pairKey(x, y);
      history.opponentCount[k] = (history.opponentCount[k] || 0) + 1;
    })
  );
  [...teamA, ...teamB].forEach((id) => {
    history.gamesPlayed[id] = (history.gamesPlayed[id] || 0) + 1;
  });
}

// Monta as partidas de um grupo num dia.
//
// `gamesPerPlayer` é quantos jogos CADA atleta faz no dia — não o total de
// partidas. O total sai do tamanho do grupo: 8 atletas jogando 3 vezes dão
// 8*3/4 = 6 partidas. Quando a conta não fecha redondo, sobra gente com um jogo
// a menos naquele dia, e a ordenação por jogos acumulados compensa isso nos
// dias seguintes.
function drawPoolDay(poolPlayers, poolMatches, gamesPerPlayer, partnerRepeat) {
  const n = poolPlayers.length;
  if (n < 4) return [];

  const target = Math.max(1, gamesPerPlayer || 1);
  const matchCount = Math.floor((n * target) / 4);
  if (matchCount === 0) return [];

  const history = buildHistory(poolPlayers, poolMatches);
  const todayCount = {};
  poolPlayers.forEach((p) => (todayCount[p.id] = 0));

  const result = [];
  for (let i = 0; i < matchCount; i++) {
    const eligible = poolPlayers.map((p) => p.id).filter((id) => todayCount[id] < target);
    const split = pickMatch(eligible, history, todayCount, partnerRepeat);
    if (!split) break;
    const [teamA, teamB] = split;
    [...teamA, ...teamB].forEach((id) => (todayCount[id] += 1));
    recordInHistory(history, teamA, teamB);
    result.push({ teamA, teamB });
  }
  return result;
}

// Organiza as partidas do dia em rodadas: cada rodada ocupa as quadras
// disponíveis ao mesmo tempo, e ninguém aparece em duas partidas da mesma
// rodada (ninguém consegue jogar em duas quadras de uma vez). Com 2 quadras e
// 12 partidas, saem 6 rodadas de 2 jogos.
function scheduleIntoSlots(matches, courts) {
  const remaining = [...matches];
  const scheduled = [];
  let slot = 1;

  while (remaining.length > 0) {
    const busy = new Set();
    let court = 1;
    let i = 0;
    while (i < remaining.length && court <= courts) {
      const m = remaining[i];
      const involved = [...m.teamA, ...m.teamB];
      if (involved.some((id) => busy.has(id))) {
        i++;
        continue;
      }
      involved.forEach((id) => busy.add(id));
      scheduled.push({ ...m, slot, court });
      remaining.splice(i, 1);
      court++;
    }
    slot++;
  }

  return scheduled;
}

// Agrupa partidas pela rodada em que caem (mesmo slot = jogadas ao mesmo
// tempo, em quadras diferentes). Partidas antigas, salvas antes das rodadas
// existirem, caem todas numa rodada só.
export function groupBySlot(matches) {
  const bySlot = {};
  matches.forEach((m) => {
    const slot = m.slot || 1;
    (bySlot[slot] = bySlot[slot] || []).push(m);
  });
  return Object.keys(bySlot)
    .map(Number)
    .sort((a, b) => a - b)
    .map((slot) => ({ slot, matches: bySlot[slot].sort((a, b) => a.court - b.court) }));
}

// Sorteia os jogos normais de um dia. A final é sorteada depois, por drawFinal.
export function drawDay(league, day) {
  const pools = poolsOf(league);
  const playable = pools.filter((p) => p.players.length >= 4);

  if (playable.length === 0) {
    return {
      matches: null,
      error:
        (league.groups || []).length > 0
          ? "É preciso pelo menos 4 atletas em algum grupo para sortear o dia."
          : "É preciso pelo menos 4 atletas para sortear o dia.",
    };
  }

  const courts = Math.max(1, league.courtsCount || 1);
  const previous = (league.matches || []).filter((m) => m.day !== day);

  const porGrupo = playable.map((pool) => {
    const poolMatches = previous.filter((m) =>
      pool.players.some((p) => [...m.teamA, ...m.teamB].includes(p.id))
    );
    return drawPoolDay(pool.players, poolMatches, league.matchesPerDay, league.partnerRepeat).map((split) => ({
      id: genId(),
      day,
      groupId: pool.id,
      slot: 0, // definido por scheduleIntoSlots
      court: 0,
      teamA: split.teamA,
      teamB: split.teamB,
      scoreA: null,
      scoreB: null,
      isFinal: false,
    }));
  });

  // Intercala os grupos antes de montar as rodadas: assim o Grupo A não joga
  // tudo primeiro enquanto o B espera — os dois entram em quadra desde a
  // primeira rodada do dia.
  const drawn = [];
  const maior = Math.max(0, ...porGrupo.map((lista) => lista.length));
  for (let i = 0; i < maior; i++) {
    porGrupo.forEach((lista) => {
      if (lista[i]) drawn.push(lista[i]);
    });
  }

  if (drawn.length === 0) {
    return { matches: null, error: "Não foi possível montar as duplas com os atletas disponíveis." };
  }

  return { matches: [...previous, ...scheduleIntoSlots(drawn, courts)], error: null };
}

// Desempenho de cada dupla que realmente jogou junta num dia, dentro de um
// grupo. A "melhor dupla do dia" sai daqui: mais vitórias, depois melhor saldo,
// depois mais pontos feitos.
function dayPairRanking(league, day, poolPlayers) {
  const ids = new Set(poolPlayers.map((p) => p.id));
  const stats = {};

  (league.matches || [])
    .filter((m) => m.day === day && !m.isFinal)
    .forEach((m) => {
      if (m.scoreA == null || m.scoreB == null) return;
      [
        [m.teamA, m.scoreA, m.scoreB],
        [m.teamB, m.scoreB, m.scoreA],
      ].forEach(([team, own, other]) => {
        if (!team.every((id) => ids.has(id))) return;
        const key = pairKey(team[0], team[1]);
        if (!stats[key]) stats[key] = { players: [...team], played: 0, wins: 0, pf: 0, pa: 0 };
        const s = stats[key];
        s.played += 1;
        s.pf += own;
        s.pa += other;
        if (own > other) s.wins += 1;
      });
    });

  return Object.values(stats)
    .map((s) => ({ ...s, saldo: s.pf - s.pa }))
    .sort((x, y) => y.wins - x.wins || y.saldo - x.saldo || y.pf - x.pf);
}

// Sorteia a final do dia: a melhor dupla do dia de cada grupo se enfrenta,
// mantendo os parceiros com quem jogaram. Com um grupo só (Americano), são as
// duas melhores duplas do dia, sem atleta repetido entre elas.
// A final não entra na conta de jogos por atleta — quem não classifica encerra
// o dia nos jogos normais.
export function drawFinal(league, day) {
  const status = dayStatus(league, day);
  if (!league.finalEnabled) return { matches: null, error: "A final não está ativada nesta liga." };
  if (!status.regularComplete) {
    return { matches: null, error: "Lance todos os placares do dia antes de sortear a final." };
  }
  if (status.final) return { matches: null, error: "A final deste dia já foi sorteada." };

  const pools = poolsOf(league);
  const cmp = (x, y) => y.wins - x.wins || y.saldo - x.saldo || y.pf - x.pf;
  let finalists;

  if (pools.length >= 2) {
    // a melhor dupla de cada grupo; se houver mais de dois grupos, as duas
    // melhores entre essas vão pra final
    const bestPerPool = pools
      .map((pool) => dayPairRanking(league, day, pool.players)[0])
      .filter(Boolean)
      .sort(cmp);
    finalists = bestPerPool.slice(0, 2);
  } else {
    // grupo único: as duas melhores duplas, sem compartilhar atleta
    const ranking = dayPairRanking(league, day, pools[0].players);
    const first = ranking[0];
    const second = first
      ? ranking.slice(1).find((r) => !r.players.some((id) => first.players.includes(id)))
      : null;
    finalists = [first, second].filter(Boolean);
  }

  if (finalists.length < 2) {
    return {
      matches: null,
      error: "Não há duplas suficientes com jogos disputados neste dia para formar a final.",
    };
  }

  const lastSlot = status.regular.reduce((max, m) => Math.max(max, m.slot || 0), 0);
  const finalMatch = {
    id: genId(),
    day,
    groupId: null,
    slot: lastSlot + 1,
    court: 1,
    teamA: finalists[0].players,
    teamB: finalists[1].players,
    scoreA: null,
    scoreB: null,
    isFinal: true,
  };

  return { matches: [...(league.matches || []), finalMatch], error: null };
}

/* ------------------------------------------------------------------ */
/*  Torneio: duplas fixas, evento único (grupos e/ou mata-mata)        */
/* ------------------------------------------------------------------ */

// Trata cada dupla como uma "entidade" pra reaproveitar computeStandings
// sem duplicar a lógica de pontuação.
export function pairsAsEntities(pairs, playersById) {
  return (pairs || []).map((p) => ({
    id: p.id,
    name: p.playerIds.map((id) => playersById[id]?.name || "?").join(" & "),
    carry: p.carry,
  }));
}

// Reescreve teamA/teamB das partidas (hoje, 2 playerIds da dupla) pro id da
// própria dupla, no formato de time que computeStandings espera ([id]).
export function toPairMatches(pairs, matches) {
  const idOf = (teamIds) => {
    const key = pairKey(teamIds[0], teamIds[1]);
    return (pairs || []).find((p) => pairKey(p.playerIds[0], p.playerIds[1]) === key)?.id;
  };
  return (matches || [])
    .map((m) => {
      const a = idOf(m.teamA);
      const b = idOf(m.teamB);
      return a && b ? { ...m, teamA: [a], teamB: [b] } : null;
    })
    .filter(Boolean);
}

// Classificação da fase de grupos do Torneio (ignora partidas de mata-mata).
export function pairStandings(league, playersById) {
  const pairs = league.pairs || [];
  const entities = pairsAsEntities(pairs, playersById);
  const matches = toPairMatches(pairs, (league.matches || []).filter((m) => !m.isBracket));
  return computeStandings(entities, matches, league.pointsWin, league.pointsLoss);
}

// Todo mundo já jogou contra todo mundo e tem placar lançado.
export function roundRobinComplete(league) {
  const matches = (league.matches || []).filter((m) => !m.isBracket);
  return matches.length > 0 && matches.every((m) => m.scoreA != null && m.scoreB != null);
}

// Sorteia os jogos de todos-contra-todos entre as duplas fixas (método do
// círculo: fixa a primeira dupla e roda as demais a cada rodada, garantindo
// que cada uma enfrenta as outras exatamente uma vez). Evento único: substitui
// os jogos de grupo de uma vez só, mantendo os de mata-mata já gerados.
export function generateRoundRobin(league) {
  const pairs = league.pairs || [];
  if (pairs.length < 2) {
    return { matches: null, error: "É preciso pelo menos 2 duplas para gerar os jogos." };
  }

  const byPairId = {};
  pairs.forEach((p) => (byPairId[p.id] = p));

  const list = pairs.map((p) => p.id);
  if (list.length % 2 !== 0) list.push(null); // dupla de folga na rodada, se for número ímpar
  const n = list.length;

  const flat = [];
  for (let round = 0; round < n - 1; round++) {
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a != null && b != null) {
        flat.push({
          id: genId(),
          day: 1,
          groupId: null,
          slot: 0,
          court: 0,
          teamA: byPairId[a].playerIds,
          teamB: byPairId[b].playerIds,
          scoreA: null,
          scoreB: null,
          isFinal: false,
        });
      }
    }
    list.splice(1, 0, list.pop()); // roda todo mundo, menos a primeira posição
  }

  const courts = Math.max(1, league.courtsCount || 1);
  const bracketMatches = (league.matches || []).filter((m) => m.isBracket);
  return { matches: [...bracketMatches, ...scheduleIntoSlots(flat, courts)], error: null };
}

function nextPowerOf2(n) {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

// Ordem de semeadura padrão de chave (1 encontra o pior colocado, evitando
// que os favoritos se cruzem cedo). Ex.: tamanho 4 -> [1,4,2,3].
function seedOrder(size) {
  let seeds = [1];
  while (seeds.length < size) {
    const n = seeds.length * 2;
    const next = [];
    seeds.forEach((s) => next.push(s, n + 1 - s));
    seeds = next;
  }
  return seeds;
}

// Monta uma fase da chave a partir dos slots {a, b} (ids de dupla, ou null
// pra bye). Cria uma partida de verdade só quando os dois lados existem —
// bye já sai com o vencedor definido, sem jogo.
function buildBracketRound(byPairId, slots, round, courts) {
  const real = [];
  const withMatch = slots.map((slot) => {
    if (slot.a != null && slot.b != null) {
      const match = {
        id: genId(),
        day: 1,
        groupId: null,
        slot: 0,
        court: 0,
        teamA: byPairId[slot.a].playerIds,
        teamB: byPairId[slot.b].playerIds,
        scoreA: null,
        scoreB: null,
        isFinal: false,
        isBracket: true,
        round,
      };
      real.push(match);
      return { a: slot.a, b: slot.b, matchId: match.id, winner: null, _matchRef: match.id };
    }
    return { a: slot.a, b: slot.b, matchId: null, winner: slot.a ?? slot.b ?? null };
  });

  const scheduledById = {};
  scheduleIntoSlots(real, courts).forEach((m) => (scheduledById[m.id] = m));

  const finalSlots = withMatch.map(({ _matchRef, ...rest }) => rest);
  const finalMatches = withMatch.filter((s) => s._matchRef).map((s) => scheduledById[s._matchRef]);
  return { slots: finalSlots, matches: finalMatches };
}

// Gera a chave de mata-mata a partir da ordem de semeadura recebida (aleatória
// pro modo só mata-mata, ou pela classificação de grupos no modo combinado).
// Substitui qualquer chave/jogos de mata-mata anteriores.
export function generateBracket(league, seededPairIds) {
  if (!seededPairIds || seededPairIds.length < 2) {
    return { bracket: null, matches: null, error: "É preciso pelo menos 2 duplas para gerar a chave." };
  }

  const byPairId = {};
  (league.pairs || []).forEach((p) => (byPairId[p.id] = p));

  const size = nextPowerOf2(seededPairIds.length);
  const positions = seedOrder(size).map((seedNum) =>
    seedNum <= seededPairIds.length ? seededPairIds[seedNum - 1] : null
  );

  const slots = [];
  for (let i = 0; i < positions.length; i += 2) {
    slots.push({ a: positions[i], b: positions[i + 1] ?? null });
  }

  const courts = Math.max(1, league.courtsCount || 1);
  const { slots: round1Slots, matches: round1Matches } = buildBracketRound(byPairId, slots, 1, courts);

  const bracket = { rounds: [round1Slots] };
  const matches = [...(league.matches || []).filter((m) => !m.isBracket), ...round1Matches];
  return { bracket, matches, error: null };
}

// Lê a chave gravada e resolve os vencedores de cada slot a partir do placar
// das partidas — sem persistir nada. Serve pra exibir a chave (inclusive
// vencedores ainda não "avançados" oficialmente) e pra decidir se dá pra
// liberar o botão de gerar a próxima fase.
export function bracketStatus(league) {
  const bracket = league.bracket;
  if (!bracket || !bracket.rounds || bracket.rounds.length === 0) {
    return { rounds: [], champion: null, canAdvance: false };
  }

  const matchesById = {};
  (league.matches || []).forEach((m) => (matchesById[m.id] = m));

  const rounds = bracket.rounds.map((round) =>
    round.map((slot) => {
      if (slot.winner || !slot.matchId) return slot;
      const m = matchesById[slot.matchId];
      if (!m || m.scoreA == null || m.scoreB == null) return slot;
      const winnerTeam = m.scoreA > m.scoreB ? m.teamA : m.teamB;
      const key = pairKey(winnerTeam[0], winnerTeam[1]);
      const pair = (league.pairs || []).find((p) => pairKey(p.playerIds[0], p.playerIds[1]) === key);
      return pair ? { ...slot, winner: pair.id } : slot;
    })
  );

  const last = rounds[rounds.length - 1];
  const lastComplete = last.every((s) => s.winner);
  return {
    rounds,
    champion: last.length === 1 && lastComplete ? last[0].winner : null,
    canAdvance: lastComplete && last.length > 1,
  };
}

// Junta os vencedores da fase atual dois a dois e monta a fase seguinte.
export function advanceBracket(league) {
  const status = bracketStatus(league);
  if (status.rounds.length === 0) {
    return { bracket: null, matches: null, error: "Gere a chave antes de avançar de fase." };
  }
  if (!status.canAdvance) {
    return {
      bracket: null,
      matches: null,
      error: status.champion
        ? "O campeão já foi decidido."
        : "Lance o placar de todos os jogos da fase atual antes de avançar.",
    };
  }

  const current = status.rounds[status.rounds.length - 1];
  const winners = current.map((s) => s.winner);
  const nextSlots = [];
  for (let i = 0; i < winners.length; i += 2) {
    nextSlots.push({ a: winners[i], b: winners[i + 1] ?? null });
  }

  const byPairId = {};
  (league.pairs || []).forEach((p) => (byPairId[p.id] = p));
  const courts = Math.max(1, league.courtsCount || 1);
  const nextRound = status.rounds.length + 1;
  const { slots: builtSlots, matches: newMatches } = buildBracketRound(byPairId, nextSlots, nextRound, courts);

  return {
    bracket: { rounds: [...status.rounds, builtSlots] },
    matches: [...(league.matches || []), ...newMatches],
    error: null,
  };
}
