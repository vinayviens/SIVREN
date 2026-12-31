export function storefrontConfig(env = process.env) {
  const rawUrl = env.NEXT_PUBLIC_SITE_URL || '';
  let siteUrl = null;
  try {
    const url = new URL(rawUrl);
    if (url.protocol === 'https:' && url.origin === rawUrl.replace(/\/$/, '') && !url.hostname.endsWith('.example')) siteUrl = url.origin;
  } catch {}
  const price = Number(env.NEXT_PUBLIC_TEE_PRICE_INR);
  const deliveryFee = env.DELIVERY_FEE_INR?.trim() ? Number(env.DELIVERY_FEE_INR) : NaN;
  const colours = (env.SELLABLE_COLOURS || '').split(',').map(value => value.trim()).filter(Boolean);
  const pins = (env.DELIVERY_PIN_PREFIXES || '').split(',').map(value => value.trim()).filter(Boolean);
  const known = new Set(['soft-sage', 'washed-black', 'chalk-white', 'dusty-taupe', 'slate']);
  const required = ['DATABASE_URL', 'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET',
    'ADMIN_PASSWORD', 'SUPPORT_EMAIL', 'SELLER_NAME', 'SELLER_ADDRESS', 'PICKUP_ADDRESS', 'DISPATCH_ESTIMATE',
    'RETURNS_POLICY', 'PRIVACY_POLICY', 'TERMS_POLICY'];
  const missing = required.filter(key => !env[key]?.trim());
  if (env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.length < 24) missing.push('ADMIN_PASSWORD (at least 24 characters)');
  if (!siteUrl) missing.push('NEXT_PUBLIC_SITE_URL (public HTTPS origin)');
  if (!Number.isSafeInteger(price) || price < 1 || price > 100000) missing.push('NEXT_PUBLIC_TEE_PRICE_INR');
  if (!Number.isSafeInteger(deliveryFee) || deliveryFee < 0 || deliveryFee > 100000) missing.push('DELIVERY_FEE_INR');
  if (!colours.length || colours.some(colour => !known.has(colour))) missing.push('SELLABLE_COLOURS');
  if (!pins.length || pins.some(pin => pin !== '*' && !/^[1-9]\d{0,5}$/.test(pin))) missing.push('DELIVERY_PIN_PREFIXES');
  const open = env.PREORDERS_OPEN === 'on' && missing.length === 0;
  const index = open && env.SEARCH_INDEXING === 'on' && env.RAZORPAY_KEY_ID?.startsWith('rzp_live_');
  return { siteUrl, price, deliveryFee, colours, pins, missing, open, index };
}

export function checkoutSettings() {
  const config = storefrontConfig();
  return {
    open: config.open, colours: config.colours,
    price: Number.isFinite(config.price) ? config.price : 1199,
    deliveryFee: Number.isFinite(config.deliveryFee) ? config.deliveryFee : 0,
    pickup: process.env.PICKUP_ADDRESS || '', dispatch: process.env.DISPATCH_ESTIMATE || ''
  };
}
