export function Balance({ value, text }: { value: number; text: string }) {
  return <span className={value < 0 ? "text-danger" : ""}>{text}</span>;
}
