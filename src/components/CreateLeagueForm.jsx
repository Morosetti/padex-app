import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createLeague } from "../lib/leagueActions";
import { WEEKDAY_LABELS, todayISO } from "../lib/leagueLogic";
import { describeError } from "../lib/errorCodes";

const FORMATS = [
  {
    id: "liga",
    name: "Liga tradicional",
    desc: "Temporada longa, com acesso e rebaixamento entre os grupos.",
  },
  {
    id: "americano",
    name: "Americano",
    desc: "Rodízio de parceiros sem acesso e rebaixamento. Aceita grupos também.",
  },
];

export default function CreateLeagueForm({ user, onDone }) {
  const [name, setName] = useState("");
  const [format, setFormat] = useState("liga");

  const [pointsWin, setPointsWin] = useState(3);
  const [pointsLoss, setPointsLoss] = useState(0);
  const [matchesPerDay, setMatchesPerDay] = useState(3);
  const [courtsCount, setCourtsCount] = useState(2);
  const [playableWeekdays, setPlayableWeekdays] = useState([1, 3, 5]);
  const [startDate, setStartDate] = useState(todayISO());
  const [progressiveUnlock, setProgressiveUnlock] = useState(true);
  const [finalEnabled, setFinalEnabled] = useState(false);
  const [partnerRepeat, setPartnerRepeat] = useState("evitar");

  // só Liga tradicional
  const [groups, setGroups] = useState(["Grupo A", "Grupo B"]);
  const [promotionEnabled, setPromotionEnabled] = useState(false);
  const [promotionSpots, setPromotionSpots] = useState(3);
  const [relegationSpots, setRelegationSpots] = useState(3);

  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const cleanGroups = groups.map((g) => g.trim()).filter(Boolean);

  function toggleWeekday(day) {
    setPlayableWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return setError("Dê um nome para a liga.");
    if (Number(pointsWin) <= Number(pointsLoss)) {
      return setError("Os pontos por vitória precisam ser maiores que os pontos por derrota.");
    }
    if (playableWeekdays.length === 0) return setError("Marque ao menos um dia da semana jogável.");

    const promoOn = promotionEnabled && cleanGroups.length >= 2;

    const config = {
      pointsWin: Number(pointsWin),
      pointsLoss: Number(pointsLoss),
      roundsCount: 0,
      matchesPerDay: Number(matchesPerDay),
      courtsCount: Number(courtsCount),
      playableWeekdays,
      startDate,
      progressiveUnlock,
      finalEnabled,
      partnerRepeat,
      groupNames: cleanGroups,
      promotionEnabled: promoOn,
      promotionSpots: promoOn ? Number(promotionSpots) : 0,
      relegationSpots: promoOn ? Number(relegationSpots) : 0,
    };

    setSaving(true);
    try {
      const id = await createLeague(name.trim(), format, config, user);
      onDone?.();
      navigate(`/l/${id}`);
    } catch (err) {
      setError(describeError(err, "não foi possível criar a liga"));
      setSaving(false);
    }
  }

  return (
    <form className="wizard-form" onSubmit={handleSubmit}>
      <label>
        Nome da liga
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: Padex Clube de Padel"
        />
      </label>

      <div>
        <span className="field-label">Formato</span>
        <div className="format-options">
          {FORMATS.map((f) => (
            <button
              type="button"
              key={f.id}
              className={"format-card" + (format === f.id ? " selected" : "")}
              onClick={() => setFormat(f.id)}
            >
              <strong>{f.name}</strong>
              <span>{f.desc}</span>
            </button>
          ))}
          <button type="button" className="format-card disabled" disabled>
            <strong>Mexicano</strong>
            <span>Em breve.</span>
          </button>
        </div>
      </div>

      <div className="points-row">
        <label>
          Pontos por vitória
          <input type="number" min="1" value={pointsWin} onChange={(e) => setPointsWin(e.target.value)} />
        </label>
        <label>
          Pontos por derrota
          <input type="number" min="0" value={pointsLoss} onChange={(e) => setPointsLoss(e.target.value)} />
        </label>
        <label>
          Jogos por atleta em cada dia
          <input
            type="number"
            min="1"
            value={matchesPerDay}
            onChange={(e) => setMatchesPerDay(e.target.value)}
          />
        </label>
        <label>
          Quadras disponíveis
          <input type="number" min="1" value={courtsCount} onChange={(e) => setCourtsCount(e.target.value)} />
        </label>
      </div>

      <div>
        <span className="field-label">Dias da semana jogáveis</span>
        <div className="weekday-picker">
          {WEEKDAY_LABELS.map((label, day) => (
            <button
              type="button"
              key={day}
              className={"weekday-btn" + (playableWeekdays.includes(day) ? " selected" : "")}
              onClick={() => toggleWeekday(day)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <label>
        Data de início
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
      </label>

      <div className="wizard-groups">
        <span className="field-label">Grupos</span>
        {groups.length === 0 ? (
          <p className="wizard-note">
            Sem grupos, todos os atletas jogam num pote único e há uma tabela só.
          </p>
        ) : (
          groups.map((g, i) => (
            <div className="wizard-group-row" key={i}>
              <input
                type="text"
                value={g}
                onChange={(e) => {
                  const next = [...groups];
                  next[i] = e.target.value;
                  setGroups(next);
                }}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setGroups(groups.filter((_, idx) => idx !== i))}
              >
                ×
              </button>
            </div>
          ))
        )}
        <button
          type="button"
          className="link-btn"
          onClick={() => setGroups([...groups, `Grupo ${String.fromCharCode(65 + groups.length)}`])}
        >
          + adicionar grupo
        </button>
      </div>

      <div>
        <span className="field-label">Repetição de parceiro</span>
        <div className="format-options">
          {[
            { id: "nunca", name: "Nunca repetir", desc: "Só repete uma dupla quando não houver nenhuma combinação nova possível." },
            { id: "evitar", name: "Evitar ao máximo", desc: "Prioriza duplas novas, mas repete quando ajuda a equilibrar os jogos." },
            { id: "livre", name: "Pode repetir", desc: "Sorteio livre, sem olhar quem já jogou com quem." },
          ].map((opt) => (
            <button
              type="button"
              key={opt.id}
              className={"format-card" + (partnerRepeat === opt.id ? " selected" : "")}
              onClick={() => setPartnerRepeat(opt.id)}
            >
              <strong>{opt.name}</strong>
              <span>{opt.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="toggle-block">
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={progressiveUnlock}
            onChange={(e) => setProgressiveUnlock(e.target.checked)}
          />
          <span>
            Liberar os dias um por um
            <small>
              O dia seguinte só é sorteado depois que todos os jogos do dia atual tiverem placar.
              Desmarcado, o admin sorteia qualquer dia a qualquer momento.
            </small>
          </span>
        </label>

        <label className="toggle-row">
          <input
            type="checkbox"
            checked={finalEnabled}
            onChange={(e) => setFinalEnabled(e.target.checked)}
          />
          <span>
            Final no fim de cada dia
            <small>
              Jogo extra entre a melhor dupla do dia de cada grupo, mantendo os parceiros com quem
              jogaram. Não entra na conta de jogos por atleta — quem não se classifica encerra o dia
              antes.
            </small>
          </span>
        </label>
      </div>

      <div className="toggle-block">
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={promotionEnabled}
            onChange={(e) => setPromotionEnabled(e.target.checked)}
            disabled={cleanGroups.length < 2}
          />
          <span>
            Usar acesso e rebaixamento entre os grupos
            <small>
              Marca na tabela quem sobe pro grupo de cima e quem cai pro de baixo, como nas
              divisões do futebol. Precisa de pelo menos 2 grupos.
            </small>
          </span>
        </label>

        {promotionEnabled && cleanGroups.length >= 2 && (
          <div className="points-row toggle-fields">
            <label>
              Quantos sobem
              <input
                type="number"
                min="0"
                value={promotionSpots}
                onChange={(e) => setPromotionSpots(e.target.value)}
              />
            </label>
            <label>
              Quantos caem
              <input
                type="number"
                min="0"
                value={relegationSpots}
                onChange={(e) => setRelegationSpots(e.target.value)}
              />
            </label>
          </div>
        )}
      </div>

      {error && <p className="form-error">{error}</p>}
      <button type="submit" className="primary-btn" disabled={saving}>
        {saving ? "Criando…" : "Criar liga"}
      </button>
    </form>
  );
}
