// En app som bruker pakken, og en vanlig nedtrekksliste. Ingen av dem er en egen ⌘K.
import { Palett } from "@nettsmed/palett";
export const Vert = () => <Palett apen onApenEndre={() => {}} sporring="" onSporringEndre={() => {}} grupper={[]} onVelg={() => {}} />;
export const Velger = () => <div><input role="combobox" /><ul role="listbox" /></div>;
