/** Series form by age, newest first: filled, outline, light fill (lines: solid, solid grey, dashed). */
export const yearForm = (i: number, n: number) => (i === n - 1 ? "cur" : i === n - 2 ? "pri" : "old");
