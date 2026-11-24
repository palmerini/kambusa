import { useMemo, useState } from "react";
import { CATEGORY_LABELS } from "./categories";
import { buildPlan, type PlanMode } from "./plan";
import type { Product } from "./types";

function dayLabel(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function fmt(g: number) {
  return g >= 1000 ? `${(g / 1000).toLocaleString("it-IT", { maximumFractionDigits: 2 })} kg` : `${g} g`;
}

export default function PlanView({ products, onBack }: { products: Product[]; onBack: () => void }) {
  // il testo resta libero mentre si digita (anche vuoto); il numero valido (1–200) alimenta il piano
  const [peopleText, setPeopleText] = useState("4");
  const people = Math.min(200, Math.max(1, parseInt(peopleText, 10) || 1));
  const [mode, setMode] = useState<PlanMode>("bilanciato");
  const plan = useMemo(() => buildPlan(products, people, mode), [products, people, mode]);

  return (
    <div className="plan">
      <div className="row no-print">
        <button className="secondary" onClick={onBack}>
          ← Kambusa
        </button>
        <button className="secondary" onClick={() => window.print()}>
          🖨 Stampa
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
      <p className="muted print-only">
        Piano per {people} persone · priorità: {mode === "bilanciato" ? "bilanciamento nutrizionale" : "durata delle scorte"}
      </p>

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
              {m.items.length === 0 ? (
                <p className="muted">Niente di disponibile</p>
              ) : (
                <ul>
                  {m.items.map((i, k) => (
                    <li key={k}>
                      {i.name} — <strong>{fmt(i.grams)}</strong>
                      {i.estimatedWeight && <span className="muted"> (peso stimato)</span>}
                      <span className="muted"> · {CATEGORY_LABELS[i.category]}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      ))}

      <p className="muted disclaimer">
        Piano indicativo: porzioni e calorie sono stime per categoria, non un parere nutrizionale.
      </p>
    </div>
  );
}
