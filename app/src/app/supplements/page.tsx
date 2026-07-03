import { SUPPLEMENTS } from "@/data/supplements";

const PRIORITY_COLOURS: Record<string, string> = {
  HIGH: "var(--lime)",
  MEDIUM: "var(--blue)",
  "AS NEEDED": "var(--muted)",
};

export default function SupplementsPage() {
  return (
    <div className="p-4 space-y-4">
      <h1 style={{ fontFamily: "var(--font-syne)", fontSize: 24, fontWeight: 800 }}>Supplements</h1>
      <p style={{ color: "var(--muted)", fontSize: 13 }}>
        Hydrolysed Collagen must be taken 45 min before training. Set a phone reminder.
      </p>

      <div className="space-y-3">
        {SUPPLEMENTS.map((supp) => (
          <div
            key={supp.name}
            className="rounded-2xl p-4"
            style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
          >
            <div className="flex justify-between items-start">
              <p style={{ fontWeight: 700, fontSize: 15, flex: 1, marginRight: 8 }}>{supp.name}</p>
              <span
                className="rounded-md px-2 py-0.5 text-xs font-semibold shrink-0"
                style={{
                  background: `${PRIORITY_COLOURS[supp.priority]}22`,
                  color: PRIORITY_COLOURS[supp.priority],
                }}
              >
                {supp.priority}
              </span>
            </div>
            <p style={{ color: "var(--lime)", fontWeight: 600, fontSize: 13, marginTop: 4 }}>{supp.dose}</p>
            <p style={{ color: "var(--muted)", fontSize: 13 }}>⏱ {supp.timing}</p>
            <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 2 }}>{supp.purpose}</p>
            {supp.note && (
              <p style={{ color: "var(--text)", fontSize: 13, marginTop: 6, lineHeight: 1.5 }}>{supp.note}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
