import type { Purchase } from '../../core/pulsePhotos';

// A server-hosted checkout handles payment and receipt verification. Never
// grant access from URL parameters, save data, or a client purchase callback.
export function createStore(root: string): Purchase {
  const quotes = new Map<string, string>();
  async function request(path: string, body?: object) {
    const res = await fetch(root + path, {
      credentials: 'same-origin',
      cache: 'no-store',
      ...(body && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
    if (!res.ok) throw Error('PULSE store unavailable');
    return res.json();
  }
  return {
    async list() {
      const { products } = await request('/owned');
      if (!Array.isArray(products) || products.some((p) => typeof p !== 'string'))
        throw Error('Invalid album');
      return products;
    },
    async quote(product) {
      const q = await request('/quote', { product });
      if (q.product !== product || !q.id || typeof q.priceLabel !== 'string') throw Error('Invalid quote');
      quotes.set(product, q.id);
      return q.priceLabel;
    },
    async buy(product) {
      const id = quotes.get(product);
      if (!id) throw Error('Missing quote');
      quotes.delete(product);
      const order = await request('/checkout', { product, quote: id });
      if (order.status === 'owned') return 'confirmed';
      if (order.status === 'cancelled') return 'cancelled';
      if (order.checkoutPath) {
        const url = new URL(order.checkoutPath, location.origin);
        if (url.origin !== location.origin || !url.pathname.startsWith(root + '/pay/'))
          throw Error('Invalid checkout');
        location.assign(url.href);
      }
      return 'pending';
    },
    async original(product) {
      return root + '/original/' + encodeURIComponent(product);
    },
  };
}
export const store = import.meta.env.VITE_PULSE_STORE === 'enabled' ? createStore('/api/pulse') : undefined;
