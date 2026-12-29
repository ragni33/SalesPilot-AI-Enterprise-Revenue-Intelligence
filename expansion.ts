import type { Account, Deal } from '../types';
import { products } from '../data/company';
import { isOpen } from './pipeline';
import { accountHealth } from './risk';

export interface WhiteSpace { accountId: string; productId: string; potential: number; fit: number; reason: string }

/**
 * Products that suit the industry and that the account neither owns nor is already discussing.
 * Potential = typical contract value × size factor. Fit is a transparent score, not a prediction.
 */
export function whiteSpace(account: Account, deals: Deal[]): WhiteSpace[] {
  const active = new Set(deals.filter((d) => d.accountId === account.id && isOpen(d)).flatMap((d) => d.products));
  const won = new Set(deals.filter((d) => d.accountId === account.id && d.stage === 'won').flatMap((d) => d.products));
  const size = account.employees > 7000 ? 1.2 : account.employees > 3000 ? 1 : 0.7;
  const health = accountHealth(account);
  return products
    .filter((p) => p.fits.includes(account.industry) && !account.products.includes(p.id) && !active.has(p.id) && !won.has(p.id))
    .map((p) => {
      const sameUnit = account.products.some((id) => products.find((x) => x.id === id)?.unit === p.unit);
      return {
        accountId: account.id, productId: p.id, potential: Math.round((p.typicalValue * size) / 10_000) * 10_000,
        fit: Math.min(100, Math.round(40 + health * 0.4 + (sameUnit ? 15 : 0))),
        reason: `${p.name} fits ${account.industry.toLowerCase()} and is not in use. Account health is ${health}${sameUnit ? ', and the customer already uses a product from the same business unit' : ''}.`,
      };
    })
    .sort((a, b) => b.fit - a.fit || b.potential - a.potential);
}
