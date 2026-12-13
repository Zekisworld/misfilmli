import Stripe from 'stripe';
import { env } from './config';

let s: Stripe | null = null;
export function stripe() {
  if (!s) s = new Stripe(env('STRIPE_SECRET_KEY'));
  return s;
}
