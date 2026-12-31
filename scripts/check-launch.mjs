import { storefrontConfig } from '../lib/config.mjs';

const config = storefrontConfig();
if (config.missing.length || process.env.PREORDERS_OPEN !== 'on' || !process.env.RAZORPAY_KEY_ID?.startsWith('rzp_live_')) {
  console.error('Live checkout is not ready. Review the README launch checklist.');
  for (const key of config.missing) console.error(`Missing or invalid: ${key}`);
  if (process.env.PREORDERS_OPEN !== 'on') console.error('PREORDERS_OPEN is not on.');
  if (!process.env.RAZORPAY_KEY_ID?.startsWith('rzp_live_')) console.error('A live Razorpay key is required.');
  process.exitCode = 1;
} else {
  console.log('Launch environment passes structural checks. Run the provider and fulfilment smoke tests before opening.');
}
