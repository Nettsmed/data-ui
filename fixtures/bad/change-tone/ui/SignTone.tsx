export function Change({ amount }: { amount: number }) {
  const tone = amount > 0 ? "good" : "bad";
  return <span className={`chip ${tone}`} style={{ color: tone === "bad" ? "var(--danger)" : "var(--success)" }}>{amount}</span>;
}
