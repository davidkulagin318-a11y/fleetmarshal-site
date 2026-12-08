// terms.html: the price lines read the live prices (the page is complete without them).
import { billing, fillSupport, money } from './shared.js';

try {
  const p = await billing('prices');
  if (p.subscription.amount != null) {
    document.querySelectorAll('[data-price-sub]').forEach((n) => (n.textContent = money(p.subscription.amount, p.subscription.currency)));
  }
  if (p.initiation.amount != null) {
    document.querySelectorAll('[data-price-fee]').forEach((n) => (n.textContent = money(p.initiation.amount, p.initiation.currency)));
  }
  fillSupport(p.support);
} catch {
  // The plain-text prices and contact stand.
}
