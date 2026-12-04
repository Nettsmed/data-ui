export const A = (n: number) => n.toLocaleString("nb-NO");
export const B = (n: number) => new Intl.NumberFormat("nb-NO").format(n);
export const C = (n: number) => n.toFixed(2);
export const D = (n: number) => n.toPrecision(3);
