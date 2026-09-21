import { Trophy } from "lucide-react";

export default function ChampionBanner({ championName, runnerUpName }) {
  return (
    <div className="champion-banner">
      <Trophy className="champion-banner-icon" size={30} strokeWidth={1.75} aria-hidden="true" />
      <div className="champion-banner-text">
        <p className="champion-banner-title">Campeã: {championName}</p>
        {runnerUpName && <p className="champion-banner-runner-up">Vice-campeã: {runnerUpName}</p>}
      </div>
    </div>
  );
}
