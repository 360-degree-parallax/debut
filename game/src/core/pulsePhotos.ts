import catalog from '../../data/pulse-photos.json';
export interface Cut {
  id: string;
  member: string;
  name: string;
  title: string;
  afterDebut?: boolean;
  partner?: string;
  fixed?: string;
  caption: string;
  alt: string;
  preview: string;
  frames?: string[];
  paid: boolean;
  // Only free media may have a public original.
  original?: string;
  product?: string;
}
export interface Shelf {
  count: number;
  history: string[];
}
export function chooseCut(s: Shelf, member: string, cuts: Cut[], interval: number) {
  if (!Number.isInteger(interval) || interval < 1 || (s.count + 1) % interval !== 0) return;
  const paid = s.history.length % 2 === 1 && cuts.some(c => c.paid);
  return cuts.find(
    (c) =>
      c.member === member &&
      c.paid === paid &&
      !s.history.includes(c.id) &&
      c.preview &&
      (paid ? c.product && !c.original : c.original),
  );
}
export interface Purchase {
  // Connected store verifies account, product and receipt before delivering an original.
  list(): Promise<string[]>;
  quote(product: string): Promise<string>;
  buy(product: string): Promise<'cancelled' | 'pending' | 'confirmed'>;
  original(product: string): Promise<string>;
}
export const address = (c: Cut) => 'pic.pulse.example/' + c.id;

export const cuts: Cut[] = catalog.cuts;
export const cutById = (id?: string) => (id ? cuts.find((c) => c.id === id) : undefined);

// Published shots for this playthrough + owned shots from other playthroughs.
export function visibleCuts(all: Cut[], history: string[], products: string[], saved: string[]) {
  return all.filter(
    (c) =>
      history.includes(c.id) || (c.paid ? !!c.product && products.includes(c.product) : saved.includes(c.id)),
  );
}
