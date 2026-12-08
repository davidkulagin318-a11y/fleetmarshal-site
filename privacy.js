// privacy.html: the contact comes from the server when it can (the page is complete without it).
import { billing, fillSupport } from './shared.js';

try {
  fillSupport((await billing('prices')).support);
} catch {
  // The plain-HTML email stands.
}
