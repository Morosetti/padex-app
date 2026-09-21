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
  {
    id: "torneio",
    name: "Torneio",
    desc: "Duplas fixas, evento único — grupos, mata-mata, ou os dois.",
  },
];

const TOURNAMENT_MODES = [
  { id: "grupos", name: "Só grupos", desc: "Todas as duplas se enfrentam uma vez. Vence quem fizer mais pontos." },
  { id: "mataMata", name: "Só mata-mata", desc: "Eliminação direta: quem perde, sai." },
  {
    id: "grupos_mataMata",
    name: "Grupos + mata-mata",
    desc: "Todos-contra-todos define quem avança para a eliminatória.",
  },
];

const PARTNER_REPEAT_OPTIONS = [
  { id: "nunca", name: "Nunca repetir", desc: "Só repete uma dupla quando não houver nenhuma combinação nova possível." },
  { id: "evitar", name: "Evitar ao máximo", desc: "Prioriza duplas novas, mas repete quando ajuda a equilibrar os jogos." },
  { id: "livre", name: "Pode repetir", desc: "Sorteio livre, sem olhar quem já jogou com quem." },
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

  // só Torneio
  const [tournamentMode, setTournamentMode] = useState("grupos");
  const [qualifiersCount, setQualifiersCount] = useState(4);

  // só Liga tradicional
  const [groups, setGroups] = useState(["Grupo A", "Grupo B"]);
  const [promotionEnabled, setPromotionEnabled] = useState(false);
  const [promotionSpots, setPromotionSpots] = useState(3);
  const [relegationSpots, setRelegationSpots] = useState(3);

  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const navigate = useNavigate();

  const cleanGroups = groups.map((g) => g.trim()).filter(Boolean);
  const isTorneio = format === "torneio";

  // Torneio decide tudo em 2 passos (não tem calendário nem regras de acesso
  // entre grupos); os outros formatos usam os 4.
  const steps = isTorneio
    ? [
        { id: "formato", label: "Formato" },
        { id: "regras", label: "Regras" },
      ]
    : [
        { id: "formato", label: "Formato" },
        { id: "regras", label: "Regras" },
        { id: "calendario", label: "Calendário" },
        { id: "avancado", label: "Avançado" },
      ];
  const step = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;

  function toggleWeekday(day) {
    setPlayableWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  }

  function validateStep(id) {
    if (id === "formato" && !name.trim()) return "Dê um nome para a liga.";
    if (id === "regras" && !isTorneio && Number(pointsWin) <= Number(pointsLoss)) {
      return "Os pontos por vitória precisam ser maiores que os pontos por derrota.";
    }
    if (id === "calendario" && playableWeekdays.length === 0) {
      return "Marque ao menos um dia da semana jogável.";
    }
    return null;
  }

  function goNext() {
    const err = validateStep(step.id);
    if (err) return setError(err);
    setError(null);
    setStepIndex((i) => Math.min(i + 1, steps.length - 1));
  }

  function goBack() {
    setError(null);
    setStepIndex((i) => Math.max(i - 1, 0));
  }

  async function createLeagueNow() {
    if (!name.trim()) return setError("Dê um nome para a liga.");
    if (!isTorneio && Number(pointsWin) <= Number(pointsLoss)) {
      return setError("Os pontos por vitória precisam ser maiores que os pontos por derrota.");
    }

    let config;
    if (isTorneio) {
      config = {
        pointsWin: Number(pointsWin),
        pointsLoss: Number(pointsLoss),
        roundsCount: 0,
        matchesPerDay: 0,
        courtsCount: Number(courtsCount),
        playableWeekdays: [],
        startDate: null,
        progressiveUnlock: false,
        finalEnabled: false,
        partnerRepeat: "evitar",
        groupNames: [],
        promotionEnabled: false,
        promotionSpots: 0,
        relegationSpots: 0,
        tournamentMode,
        qualifiersCount: Number(qualifiersCount),
      };
    } else {
      if (playableWeekdays.length === 0) return setError("Marque ao menos um dia da semana jogável.");
      const promoOn = promotionEnabled && cleanGroups.length >= 2;
      config = {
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
    }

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
    <form
      className="wizard-form"
      // Nenhum botão aqui é type="submit" de propósito — o navegador decide
      // sozinho, a partir do próprio DOM, quando um Enter ou um clique
      // implicitamente submete o form (em campo de texto, número, ou até
      // checkbox focado), e isso já causou o form inteiro ser enviado no meio
      // de um passo do wizard. onSubmit fica só como rede de segurança: não
      // faz nada além de bloquear esse envio nativo, que nunca é intencional
      // aqui. Avançar passo e criar a liga acontecem só via onClick explícito.
      onSubmit={(e) => e.preventDefault()}
    >
      <div className="wizard-progress">
        <span className="wizard-progress-label">
          Passo {stepIndex + 1} de {steps.length} — {step.label}
        </span>
        <div className="wizard-progress-bar">
          {steps.map((s, i) => (
            <span key={s.id} className={"wizard-progress-dot" + (i <= stepIndex ? " done" : "")} />
          ))}
        </div>
      </div>

      {step.id === "formato" && (
        <>
          <label>
            Nome da liga
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Padex Clube de Padel"
              autoFocus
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
        </>
      )}

      {step.id === "regras" && (
        <>
          <div className="points-row">
            {(!isTorneio || tournamentMode !== "mataMata") && (
              <>
                <label>
                  Pontos por vitória
                  <input type="number" min="1" value={pointsWin} onChange={(e) => setPointsWin(e.target.value)} />
                </label>
                <label>
                  Pontos por derrota
                  <input type="number" min="0" value={pointsLoss} onChange={(e) => setPointsLoss(e.target.value)} />
                </label>
              </>
            )}
            {!isTorneio && (
              <label>
                Jogos por atleta em cada dia
                <input
                  type="number"
                  min="1"
                  value={matchesPerDay}
                  onChange={(e) => setMatchesPerDay(e.target.value)}
                />
              </label>
            )}
            <label>
              Quadras disponíveis
              <input type="number" min="1" value={courtsCount} onChange={(e) => setCourtsCount(e.target.value)} />
            </label>
          </div>

          {isTorneio && (
            <div>
              <span className="field-label">Como as duplas disputam</span>
              <div className="format-options">
                {TOURNAMENT_MODES.map((opt) => (
                  <button
                    type="button"
                    key={opt.id}
                    className={"format-card" + (tournamentMode === opt.id ? " selected" : "")}
                    onClick={() => setTournamentMode(opt.id)}
                  >
                    <strong>{opt.name}</strong>
                    <span>{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {isTorneio && tournamentMode === "grupos_mataMata" && (
            <label>
              Quantas duplas avançam pro mata-mata
              <input
                type="number"
                min="2"
                value={qualifiersCount}
                onChange={(e) => setQualifiersCount(e.target.value)}
              />
            </label>
          )}
        </>
      )}

      {step.id === "calendario" && (
        <>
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
                    aria-label={`Remover ${g || "grupo"}`}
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
        </>
      )}

      {step.id === "avancado" && (
        <>
          <div>
            <span className="field-label">Repetição de parceiro</span>
            <div className="format-options">
              {PARTNER_REPEAT_OPTIONS.map((opt) => (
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
        </>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="wizard-actions">
        {stepIndex > 0 && (
          <button type="button" className="link-btn" onClick={goBack}>
            Voltar
          </button>
        )}
        {isLastStep ? (
          <button type="button" className="primary-btn" disabled={saving} onClick={createLeagueNow}>
            {saving ? "Criando…" : "Criar liga"}
          </button>
        ) : (
          <button type="button" className="primary-btn" onClick={goNext}>
            Continuar
          </button>
        )}
      </div>
    </form>
  );
}
