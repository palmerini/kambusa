import { useMemo, useState } from "react";
import { CATEGORY_LABELS } from "./categories";
import { buildPlan } from "./plan";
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
  const [people, setPeople] = useState(2);
  const plan = useMemo(() => buildPlan(products, Math.max(1, people)), [products, people]);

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
          type="number"
          inputMode="numeric"
          min={1}
          max={200}
          value={people}
          onChange={(e) => setPeople(Math.min(200, Math.max(1, Number(e.target.value) || 1)))}
        />
      </label>
      <p className="muted print-only">Piano per {people} persone</p>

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
