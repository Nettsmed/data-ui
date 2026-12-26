// One line per pattern: danger on a change, a tone from the sign, a hidden arrow or sign.
export const A = () => <span className="text-danger">change</span>;
export const B = (amount: number) => (amount > 0 ? "good" : "bad");
export const C = () => <Chip change={c} compare="året før" hideArrow />;
