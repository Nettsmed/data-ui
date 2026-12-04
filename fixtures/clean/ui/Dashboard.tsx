// A dashboard that follows every rule: it draws with data-ui, formats with the format file, colours are tokens.
import { Chart, Chip, KpiField } from "@nettsmed/data-ui";
import { kr } from "../format";

export function Dashboard({ revenue }: { revenue: { value: number; change: number; direction: "good" | "bad" } }) {
  return (
    <section style={{ color: "var(--ink)", borderTop: "1px solid var(--line)" }}>
      <KpiField label="Omsetning" when="Per 30.11.2026" value={kr(revenue.value)} ariaLabel="Omsetning"
        chip={{ change: { amount: revenue.change, ratio: null, direction: revenue.direction }, compare: "året før" }} />
      <KpiField label="Kostnader" when="Per 30.11.2026" value={kr(0)} ariaLabel="Kostnader"
        chip={<Chip change={{ amount: 0, ratio: null, direction: "good" }} compare={null} />} />
      <Chart points={[]} />
      <p role="alert" className="error" style={{ color: "var(--danger)" }}>Noe gikk galt</p>
    </section>
  );
}
