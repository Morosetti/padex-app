import { useState } from "react";
import StandingsTable from "./StandingsTable";
import { poolsOf, standingsForPool, zonesForGroup } from "../lib/leagueLogic";

// Linha de ajuste de um atleta: valores que o admin lança à mão pra quando a
// liga já estava rolando fora do app. Eles somam ao que o Padex calcula das
// partidas — não substituem.
function CarryRow({ player, onChange }) {
  const carry = player.carry || {};
  const field = (key, label) => (
    <label className="carry-field">
      <span>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        defaultValue={carry[key] ?? ""}
        placeholder="0"
        onBlur={(e) => onChange(player.id, key, e.target.value)}
      />
    </label>
  );

  return (
    <div className="carry-row">
      <span className="carry-name">{player.name}</span>
      {field("pts", "Pts")}
      {field("wins", "V")}
      {field("saldo", "Saldo")}
    </div>
  );
}

export default function StandingsTab({ league, isAdmin, onCarryChange }) {
  const [editing, setEditing] = useState(false);
  const pools = poolsOf(league);
  const hasGroups = (league.groups || []).length > 0;

  if (pools.length === 0) {
    return <p className="empty-note">Nenhum grupo criado ainda.</p>;
  }

  return (
    <div className="groups-stack">
      {pools.map((pool, i) => {
        const rows = standingsForPool(league, pool);
        const { promoteCount, relegateCount } = hasGroups
          ? zonesForGroup(league, i, pools.length)
          : { promoteCount: 0, relegateCount: 0 };
        const acima = pools[i - 1];
        const abaixo = pools[i + 1];

        return (
          <section className="group-card" key={pool.id ?? "all"}>
            {hasGroups && (
              <div className="group-card-head">
                <h3 className="group-card-title">{pool.name}</h3>
              </div>
            )}

            <StandingsTable
              rows={rows}
              nameLabel="Atleta"
              emptyNote={`Nenhum atleta ${hasGroups ? "neste grupo" : "cadastrado"} ainda.`}
              promoteCount={promoteCount}
              relegateCount={relegateCount}
            />

            {(promoteCount > 0 || relegateCount > 0) && (
              <div className="zone-legend">
                {promoteCount > 0 && (
                  <span>
                    <i className="dot promote" />
                    {promoteCount === 1 ? "sobe" : `${promoteCount} sobem`} para {acima.name}
                  </span>
                )}
                {relegateCount > 0 && (
                  <span>
                    <i className="dot relegate" />
                    {relegateCount === 1 ? "cai" : `${relegateCount} caem`} para {abaixo.name}
                  </span>
                )}
              </div>
            )}

            {editing && (
              <div className="carry-block">
                {pool.players.map((p) => (
                  <CarryRow key={p.id} player={p} onChange={onCarryChange} />
                ))}
              </div>
            )}
          </section>
        );
      })}

      {isAdmin && (
        <div className="carry-toggle">
          <button className="link-btn" onClick={() => setEditing((v) => !v)}>
            {editing ? "concluir ajustes" : "ajustar pontos manualmente"}
          </button>
          {editing && (
            <p className="carry-note">
              Use para trazer o que já foi jogado fora do app. Estes valores são somados ao que o
              Padex calcula das partidas lançadas aqui — deixe em branco ou zero se não houver nada a
              trazer.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
