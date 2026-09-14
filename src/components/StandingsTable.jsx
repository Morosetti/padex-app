export default function StandingsTable({ rows, nameLabel, emptyNote, promoteCount = 0, relegateCount = 0 }) {
  if (rows.length === 0) {
    return <p className="empty-note">{emptyNote || "Ninguém cadastrado ainda."}</p>;
  }

  const total = rows.length;
  function zoneOf(i) {
    if (promoteCount > 0 && i < promoteCount) return "promote";
    // a checagem de i >= promoteCount evita que, num grupo pequeno, a mesma
    // linha caia nas duas zonas ao mesmo tempo
    if (relegateCount > 0 && i >= promoteCount && i >= total - relegateCount) return "relegate";
    return null;
  }

  return (
    <div className="table-wrap">
      <table className="standings">
        <thead>
          <tr>
            <th className="col-rank"></th>
            <th className="col-name">{nameLabel || "Dupla"}</th>
            <th>Pts</th>
            <th>V</th>
            <th>Saldo</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const zone = zoneOf(i);
            return (
              <tr key={r.entity.id} className={zone ? `zone-${zone}` : ""}>
                <td className="col-rank">{i + 1}</td>
                <td className="col-name">{r.entity.name}</td>
                <td className="num-strong">{r.pts}</td>
                <td>{r.wins}</td>
                <td className={r.saldo < 0 ? "negative" : ""}>
                  {r.saldo > 0 ? `+${r.saldo}` : r.saldo}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
