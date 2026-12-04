import { KpiField, Chip } from "@nettsmed/data-ui";

// A comment line: the line numbers below must survive blank and comment lines.
export const Fields = ({ c }: { c: never }) => (
  <>
    <KpiField label="a" value="1" ariaLabel="a" />
    <KpiField label="b" when="p" value="1" ariaLabel="b" />
    <KpiField label="c" value="1" chip={<Chip {...c} compare="året før" />} ariaLabel="c" />
    <KpiField
      label="d" when="p" value="1" ariaLabel="d" />
    <div className="kpi"><span>e</span></div>
  </>
);
