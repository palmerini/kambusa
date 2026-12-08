import { useMemo, useState } from "react";
import { Icon } from "./icons";
import { buildPlan, type Plan, type PlanMode } from "./plan";
import type { Product } from "./types";

function dayLabel(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function fmt(g: number) {
  return g >= 1000
    ? `${(g / 1000).toLocaleString("it-IT", { maximumFractionDigits: 2 })} kg`
    : `${g.toLocaleString("it-IT", { maximumFractionDigits: 1 })} g`;
}

const STAT_LABELS: [keyof Plan["stats"], string][] = [
  ["legumi", "legumi"],
  ["pesce", "pesce"],
  ["uova", "uova"],
  ["carne", "carne"],
  ["salume", "salumi"],
  ["formaggio", "formaggi"],
];

export default function PlanView({ products, defaultPeople, onBack }: { products: Product[]; defaultPeople: number; onBack: () => void }) {
  // il testo resta libero mentre si digita (anche vuoto); il numero valido (1–200) alimenta il piano
  const [peopleText, setPeopleText] = useState(String(defaultPeople));
  const people = Math.min(200, Math.max(1, parseInt(peopleText, 10) || 1));
  const [mode, setMode] = useState<PlanMode>("bilanciato");
  // il piano si ricalcola solo premendo "Rigenera il piano"
  const [applied, setApplied] = useState<{ people: number; mode: PlanMode }>({ people: defaultPeople, mode: "bilanciato" });
  const plan = useMemo(() => buildPlan(products, applied.people, applied.mode), [products, applied]);
  const dirty = applied.people !== people || applied.mode !== mode;

  function regenerate() {
    (document.activeElement as HTMLElement | null)?.blur(); // chiude il tastierino
    setPeopleText(String(people));
    setApplied({ people, mode });
  }

  return (
    <div className="plan">
      <div className="row no-print">
        <button className="secondary" onClick={onBack}>
          <Icon name="back" size={18} /> Cibo
        </button>
        <button className="secondary" onClick={() => window.print()}>
          <Icon name="print" size={18} /> Stampa
        </button>
      </div>
      <h2>Piano utilizzo scorte</h2>

      <label className="no-print">
        Numero di persone
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={3}
          value={peopleText}
          onChange={(e) => setPeopleText(e.target.value.replace(/\D/g, ""))}
          onFocus={(e) => e.target.select()}
          onBlur={() => setPeopleText(String(people))}
        />
      </label>
      <fieldset className="no-print modes">
        <legend>Priorità</legend>
        <label className="radio">
          <input type="radio" name="mode" checked={mode === "bilanciato"} onChange={() => setMode("bilanciato")} />
          <span>
            <strong>Bilanciamento nutrizionale</strong>
            <span className="muted"> — ogni pranzo e cena con energia, proteine e vegetali; il piano si ferma quando non è più possibile</span>
          </span>
        </label>
        <label className="radio">
          <input type="radio" name="mode" checked={mode === "durata"} onChange={() => setMode("durata")} />
          <span>
            <strong>Durata delle scorte</strong>
            <span className="muted"> — usa tutto ciò che c'è e riduce le porzioni per coprire più giornate</span>
          </span>
        </label>
      </fieldset>
      <button type="button" className="no-print" onClick={regenerate}>
        🔄 Rigenera il piano
      </button>
      {dirty && (
        <p className="warning no-print">Hai cambiato le impostazioni: premi “Rigenera il piano” per aggiornare.</p>
      )}
      <p className="muted">
        Dosi per <strong>{applied.people}</strong> {applied.people === 1 ? "persona" : "persone"} · priorità:{" "}
        {applied.mode === "bilanciato" ? "bilanciamento nutrizionale" : "durata delle scorte"}
      </p>

      {plan.days.length >= 3 && (
        <p className="muted">
          Nel piano: {STAT_LABELS.map(([k, l]) => `${l} ${plan.stats[k]}×`).join(" · ")}
        </p>
      )}

      {plan.warnings.map((w) => (
        <p key={w} className="warning">
          {w}
        </p>
      ))}

      {plan.days.map((day) => (
        <section key={day.index} className="day">
          <h3>
            Giorno {day.index} <span className="muted">· {dayLabel(day.date)}</span>
          </h3>
          {day.meals.map((m) => (
            <div key={m.name} className="meal">
              <div className="meal-head">
                <strong>{m.name}</strong>
                <span className="badges">
                  <span className={m.groups.energia ? "ok" : "no"}>energia</span>
                  <span className={m.groups.proteine ? "ok" : "no"}>proteine</span>
                  <span className={m.groups.vegetali ? "ok" : "no"}>vegetali</span>
                  <span className="muted">≈ {m.kcalPerPerson} kcal/pers.</span>
                </span>
              </div>
              {m.dishes.length === 0 ? (
                <p className="muted">Niente di disponibile</p>
              ) : (
                m.dishes.map((dish, di) => (
                  <div key={di} className="dish">
                    {dish.course !== m.name && (
                      <div className="dish-head">
                        <span className="course">{dish.course}</span>
                        {dish.title && <span> · {dish.title}</span>}
                      </div>
                    )}
                    <ul>
                      {dish.items.map((i, k) => (
                        <li key={k}>
                          {i.name} — <strong>{fmt(i.grams)}</strong>
                          <span className="muted"> ({fmt(i.perPerson)} a persona)</span>
                          {i.estimatedWeight && <span className="muted"> · peso stimato</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </div>
          ))}
        </section>
      ))}

      <p className="muted disclaimer">
        Piano indicativo, ispirato alla dieta mediterranea: quantità totali per {applied.people}{" "}
        {applied.people === 1 ? "persona" : "persone"} (tra parentesi la dose a persona); porzioni e calorie sono stime, non un parere nutrizionale.
      </p>
    </div>
  );
}
