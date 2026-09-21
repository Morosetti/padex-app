import { useState } from "react";

// Acima disso, a lista de quem ainda não tem dupla vira parede de nomes —
// aí vale a pena mostrar a busca pra filtrar.
const SEARCH_THRESHOLD = 8;

export default function PairsTab({ league, isAdmin, onFormPair, onUnpair, error }) {
  const players = league.players || [];
  const pairs = league.pairs || [];
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState("");

  const pairedIds = new Set(pairs.flatMap((p) => p.playerIds));
  const unpaired = players.filter((p) => !pairedIds.has(p.id));
  const visibleUnpaired = search.trim()
    ? unpaired.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()))
    : unpaired;

  function toggle(playerId) {
    setSelected((prev) => {
      if (prev.includes(playerId)) return prev.filter((id) => id !== playerId);
      if (prev.length >= 2) return prev;
      return [...prev, playerId];
    });
  }

  function form() {
    if (selected.length !== 2) return;
    onFormPair(selected[0], selected[1]);
    setSelected([]);
  }

  const playersById = {};
  players.forEach((p) => (playersById[p.id] = p));
  const pairName = (pair) => pair.playerIds.map((id) => playersById[id]?.name || "?").join(" & ");

  return (
    <div className="groups-stack">
      {error && <p className="form-error" role="alert">{error}</p>}

      <section className="group-card">
        <div className="group-card-head">
          <h3 className="group-card-title">Duplas formadas</h3>
          <span className="group-count">{pairs.length} {pairs.length === 1 ? "dupla" : "duplas"}</span>
        </div>

        {pairs.length === 0 ? (
          <p className="empty-note">Nenhuma dupla formada ainda.</p>
        ) : (
          <ul className="pairs-list">
            {pairs.map((pair) => (
              <li key={pair.id}>
                <span className="pair-name-group">{pairName(pair)}</span>
                {isAdmin && (
                  <button className="icon-btn" aria-label={`Desfazer dupla ${pairName(pair)}`} onClick={() => onUnpair(pair.id)}>
                    ×
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {isAdmin && (
        <section className="group-card">
          <div className="group-card-head">
            <h3 className="group-card-title">Formar dupla</h3>
          </div>

          {unpaired.length === 0 ? (
            <p className="empty-note">
              Todo mundo já tem dupla. Cadastre mais atletas na aba Atletas pra formar mais duplas.
            </p>
          ) : (
            <>
              <p className="empty-note">
                Escolha 2 atletas sem dupla ainda {selected.length > 0 && `(${selected.length}/2 selecionados)`}.
              </p>

              {unpaired.length > SEARCH_THRESHOLD && (
                <input
                  type="text"
                  className="player-picker-search"
                  placeholder={`Buscar entre ${unpaired.length} atletas sem dupla…`}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              )}

              {visibleUnpaired.length === 0 ? (
                <p className="empty-note">Nenhum atleta encontrado para "{search}".</p>
              ) : (
                <div className="player-picker">
                  {visibleUnpaired.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      className={"player-chip" + (selected.includes(p.id) ? " selected" : "")}
                      onClick={() => toggle(p.id)}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              )}

              <button className="link-btn" disabled={selected.length !== 2} onClick={form}>
                + formar dupla
              </button>
            </>
          )}
        </section>
      )}
    </div>
  );
}
