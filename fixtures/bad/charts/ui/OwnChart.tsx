import { LineChart, Line } from "recharts";

export function RevenueChart({ points }: { points: number[] }) {
  return (
    <svg viewBox="0 0 100 40">
      <polyline points={points.map((p, i) => `${i * 10},${40 - p}`).join(" ")} />
    </svg>
  );
}
