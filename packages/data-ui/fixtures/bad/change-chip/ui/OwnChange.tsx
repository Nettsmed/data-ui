// One line per pattern: className chip/delta, an arrow as text, a `.delta` property, an own Chip, an own pill.
export const A = () => <span className="delta">5 %</span>;
export const B = () => <p>▲ 5 %</p>;
export const C = (row: { delta: number }) => row.delta;
function Chip() { return null; }
export const D = () => <span className="pill">change</span>;
