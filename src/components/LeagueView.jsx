import { useState } from "react";
import { Link } from "react-router-dom";
import EditableText from "./EditableText";
import MembersPanel from "./MembersPanel";
import InviteBox from "./InviteBox";
import ClaimPlayerBox from "./ClaimPlayerBox";
import DeleteLeagueBox from "./DeleteLeagueBox";
import LeagueBoard from "./LeagueBoard";
import { persistLeague } from "../lib/leagueActions";

export default function LeagueView({ league, role, members, leagueId, user }) {
  const isAdmin = role === "admin";
  const isOwner = league.ownerUid === user.id;
  const [showMembers, setShowMembers] = useState(false);

  return (
    <div>
      <p className="back-link">
        <Link to="/">← minhas ligas</Link>
      </p>

      <header className="app-header">
        <EditableText
          tag="h1"
          value={league.name}
          editable={isAdmin}
          onSave={(name) => persistLeague(leagueId, { name })}
          className="league-name"
        />
        <button
          className={"badge " + (isAdmin ? "admin" : "viewer")}
          onClick={() => setShowMembers((s) => !s)}
        >
          {isAdmin ? "admin" : "visualização"}
        </button>
      </header>

      {showMembers && (
        <div className="panel members-block">
          {isAdmin && <InviteBox leagueId={leagueId} inviteCode={league.inviteCode} />}
          <ClaimPlayerBox leagueId={leagueId} players={league.players} currentUid={user.id} />
          <MembersPanel
            leagueId={leagueId}
            members={members}
            isAdmin={isAdmin}
            ownerUid={league.ownerUid}
            currentUid={user.id}
          />
          {isOwner && <DeleteLeagueBox leagueId={leagueId} leagueName={league.name} />}
        </div>
      )}

      <LeagueBoard league={league} isAdmin={isAdmin} leagueId={leagueId} />
    </div>
  );
}
