import { setMemberRole, removeMember } from "../lib/leagueActions";

export default function MembersPanel({ leagueId, members, isAdmin, ownerUid, currentUid }) {
  return (
    <div className="members-panel">
      <h3>Membros</h3>
      <ul className="members-list">
        {members.map((m) => (
          <li key={m.uid}>
            <span className="member-name">
              {m.displayName}
              {m.uid === currentUid ? " (você)" : ""}
            </span>
            <span className={"role-tag " + m.role}>
              {m.role === "admin" ? "admin" : "visualização"}
            </span>
            {m.uid === ownerUid ? (
              <span className="owner-tag">criador(a)</span>
            ) : (
              isAdmin && (
                <span className="member-actions">
                  {m.role === "admin" ? (
                    <button
                      className="link-btn"
                      onClick={() => setMemberRole(leagueId, m.uid, "viewer")}
                    >
                      tornar visualizador
                    </button>
                  ) : (
                    <button
                      className="link-btn"
                      onClick={() => setMemberRole(leagueId, m.uid, "admin")}
                    >
                      tornar admin
                    </button>
                  )}
                  <button
                    className="link-btn danger"
                    onClick={() => removeMember(leagueId, m.uid)}
                  >
                    remover
                  </button>
                </span>
              )
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
