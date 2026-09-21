import { useState } from "react";
import EditableText from "./EditableText";
import { poolsOf } from "../lib/leagueLogic";

export default function AthletesTab({
  league,
  isAdmin,
  onAddAthlete,
  onRemoveAthlete,
  onRenameAthlete,
  onAddGroup,
  onRemoveGroup,
  onRenameGroup,
  error,
}) {
  const pools = poolsOf(league);
  const hasGroups = (league.groups || []).length > 0;
  const [drafts, setDrafts] = useState({});
  const [newGroupName, setNewGroupName] = useState("");

  function draftKey(poolId) {
    return poolId ?? "_all";
  }

  function submit(poolId) {
    const key = draftKey(poolId);
    const name = (drafts[key] || "").trim();
    if (!name) return;
    onAddAthlete(poolId, name);
    setDrafts((prev) => ({ ...prev, [key]: "" }));
  }

  return (
    <div className="groups-stack">
      {error && <p className="form-error" role="alert">{error}</p>}

      {hasGroups && pools.length === 0 && (
        <p className="empty-note">Nenhum grupo criado ainda.</p>
      )}

      {pools.map((pool, i) => {
        const key = draftKey(pool.id);
        return (
          <section className="group-card" key={pool.id ?? "all"}>
            {hasGroups && (
              <div className="group-card-head">
                <EditableText
                  tag="h3"
                  value={pool.name}
                  editable={isAdmin}
                  onSave={(name) => onRenameGroup(pool.id, name)}
                  className="group-card-title"
                />
                <span className="group-count">
                  {pool.players.length} {pool.players.length === 1 ? "atleta" : "atletas"}
                  {i === 0 && pools.length > 1 ? " · divisão principal" : ""}
                </span>
                {isAdmin && (
                  <button className="link-btn danger" onClick={() => onRemoveGroup(pool.id)}>
                    excluir grupo
                  </button>
                )}
              </div>
            )}

            {pool.players.length === 0 ? (
              <p className="empty-note">Nenhum atleta {hasGroups ? "neste grupo" : "cadastrado"} ainda.</p>
            ) : (
              <ul className="pairs-list">
                {pool.players.map((p) => (
                  <li key={p.id}>
                    <span className="pair-name-group">
                      <EditableText
                        value={p.name}
                        editable={isAdmin}
                        onSave={(name) => onRenameAthlete(p.id, name)}
                      />
                      {p.uid && <span className="linked-tag">conta vinculada</span>}
                    </span>
                    {isAdmin && (
                      <button className="icon-btn" aria-label={`Remover ${p.name}`} onClick={() => onRemoveAthlete(p.id)}>
                        ×
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {isAdmin && (
              <div className="add-pair">
                <input
                  type="text"
                  placeholder="Nome do atleta"
                  value={drafts[key] || ""}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [key]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") submit(pool.id);
                  }}
                />
                <button className="link-btn" onClick={() => submit(pool.id)}>
                  + adicionar atleta
                </button>
              </div>
            )}
          </section>
        );
      })}

      {isAdmin && (
        <div className="add-pair add-group-row">
          <input
            type="text"
            placeholder="Nome do novo grupo"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                onAddGroup(newGroupName);
                setNewGroupName("");
              }
            }}
          />
          <button
            className="link-btn"
            onClick={() => {
              onAddGroup(newGroupName);
              setNewGroupName("");
            }}
          >
            + adicionar grupo
          </button>
        </div>
      )}
    </div>
  );
}
