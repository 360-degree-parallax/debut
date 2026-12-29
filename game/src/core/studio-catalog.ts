import original from '../../data/songs.json';
import stock from '../../data/costume-products.json';
import live from '../../config/studio-live.json';
import type { CostumeProduct } from './costumes';

type Demo = {
  kind: 'song';
  id: string;
  template: string;
  title: string;
  line: string;
  art: string;
  artRevised: string;
};
type Outfit = CostumeProduct & { kind: 'product'; art: string };
type Entry = Demo | Outfit;

export function buildCatalog(entries: Entry[]) {
  const songs = [...original.songs];
  const products: CostumeProduct[] = [...stock.products];
  for (const entry of entries) {
    if (entry.kind === 'product') {
      if (entry.approved && entry.artMatched && !products.some((p) => p.id === entry.id))
        products.push(entry);
      continue;
    }
    const template = original.songs.find((s) => s.id === entry.template);
    if (!template || songs.some((s) => s.id === entry.id)) continue;
    const { id, title, line, art, artRevised } = entry;
    songs.push({ ...template, id, title, line, art, artRevised, audio: null });
  }
  return { demos: { ...original, songs }, stock: { products } };
}
export const { demos, stock: catalogStock } = buildCatalog(Object.values(live) as Entry[]);
export { catalogStock as stock };
