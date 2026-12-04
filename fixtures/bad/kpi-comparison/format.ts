// The repo's one formatting file: numbers are formatted here and nowhere else.
export const kr = (øre: number) => `${new Intl.NumberFormat("nb-NO").format(øre / 100)} kr`;
export const oneDecimal = (n: number) => n.toFixed(1);
