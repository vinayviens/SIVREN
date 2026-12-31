import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { database } from './db.mjs';

export class RequestError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const accessKey = /^[a-z0-9]{64}$/i;
export const digest = value => createHash('sha256').update(value).digest('hex');
export function equal(left, right) {
  const a = Buffer.from(String(left)), b = Buffer.from(String(right));
  return a.length === b.length && timingSafeEqual(a, b);
}
export function signatureMatches(payload, signature, secret) {
  return Boolean(secret && /^[0-9a-f]{64}$/.test(signature || '') &&
    equal(createHmac('sha256', secret).update(payload).digest('hex'), signature));
}

function field(value, max, label) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new RequestError(`Enter a valid ${label}.`);
  return value.trim();
}

export function validateCheckout(payload, config) {
  const input = payload || {};
  if (!uuid.test(input.id) || !accessKey.test(input.key)) throw new RequestError('Refresh checkout and try again.');
  if (!Array.isArray(input.items) || !input.items.length || input.items.length > 10) throw new RequestError('Choose between 1 and 10 tees.');
  const counts = new Map();
  for (const item of input.items) {
    if (!item || !config.colours.includes(item.colour) || !['S', 'M', 'L', 'XL'].includes(item.size)) {
      throw new RequestError('A tee in your bag is unavailable. Remove it and try again.');
    }
    const key = `${item.colour}/${item.size}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const items = [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([key, quantity]) => {
    const [colour, size] = key.split('/');
    return { colour, size, quantity, unit: config.price * 100 };
  });
  if (!['pickup', 'delivery'].includes(input.method)) throw new RequestError('Choose pickup or delivery.');
  const customer = {
    name: field(input.name, 80, 'name'),
    email: field(input.email, 120, 'email').toLowerCase(),
    phone: field(input.phone, 18, 'phone number').replace(/[\s-]/g, '')
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) || !/^(?:\+91)?[6-9]\d{9}$/.test(customer.phone)) {
    throw new RequestError('Enter a valid email and Indian mobile number.');
  }
  if (input.method === 'delivery') {
    customer.address = field(input.address, 180, 'address');
    customer.city = field(input.city, 60, 'city');
    customer.state = field(input.state, 60, 'state');
    customer.pin = field(input.pin, 6, 'PIN code');
    if (!/^[1-9]\d{5}$/.test(customer.pin) || !config.pins.some(pin => pin === '*' || customer.pin.startsWith(pin))) {
      throw new RequestError('Delivery is currently unavailable for this PIN code.');
    }
  }
  const subtotal = input.items.length * config.price * 100;
  const shipping = input.method === 'delivery' ? config.deliveryFee * 100 : 0;
  return { id: input.id, key: input.key, method: input.method, items, customer, subtotal, shipping };
}

export async function razorpay(path, options = {}) {
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = process.env;
  if (!id || !secret) throw new RequestError('Payment service is unavailable.', 503);
  const result = await fetch(`https://api.razorpay.com/v1${path}`, {
    ...options, cache: 'no-store', signal: AbortSignal.timeout(10000),
    headers: { authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`, 'content-type': 'application/json' }
  });
  if (!result.ok) throw new RequestError('Payment service is temporarily unavailable.', 502);
  return result.json();
}

export async function createOrder(order) {
  const sql = database();
  const { id, key, ...details } = order;
  const { items, customer, method, subtotal, shipping } = details;
  const hash = digest(JSON.stringify(details));
  const access = digest(key);
  const inserted = await sql`
    INSERT INTO storefront_orders (id,access_hash,request_hash,status,method,customer,items,subtotal,shipping)
    VALUES (${id},${access},${hash},'awaiting_payment',${method},${sql.json(customer)},${sql.json(items)},${subtotal},${shipping})
    ON CONFLICT (id) DO NOTHING RETURNING id`;
  if (inserted.length) {
    // One gateway creation attempt per checkout ID, including when a gateway timeout is ambiguous.
    const gateway = await razorpay('/orders', {
      method: 'POST', body: JSON.stringify({ amount: subtotal + shipping, currency: 'INR', receipt: id })
    });
    await sql`UPDATE storefront_orders SET gateway_order=${gateway.id}, updated_at=now() WHERE id=${id}`;
    return gateway.id;
  }
  const [existing] = await sql`SELECT access_hash,request_hash,gateway_order,status FROM storefront_orders WHERE id=${id}`;
  if (!existing || !equal(existing.access_hash, access) || !equal(existing.request_hash, hash)) throw new RequestError('Restart checkout to edit the order.', 409);
  if (!existing.gateway_order || existing.status !== 'awaiting_payment') throw new RequestError('Check your order status before starting another payment.', 409);
  return existing.gateway_order;
}

export async function authorisedOrder(id, key) {
  if (!uuid.test(id || '') || !accessKey.test(key || '')) throw new RequestError('Order not found.', 404);
  const [order] = await database()`SELECT * FROM storefront_orders WHERE id=${id} AND access_hash=${digest(key)}`;
  if (!order) throw new RequestError('Order not found.', 404);
  return order;
}

export function paymentMatches(order, payment) {
  return payment?.order_id === order.gateway_order && payment.currency === 'INR' &&
    payment.amount === order.subtotal + order.shipping && /^pay_[a-z0-9]+$/i.test(payment.id || '');
}

export async function applyPayment(order, payment) {
  if (!paymentMatches(order, payment)) throw new RequestError('Payment details did not match the order.');
  const sql = database();
  if (['captured', 'refunded'].includes(payment.status)) {
    const fullRefund = Number.isSafeInteger(payment.amount_refunded) && payment.amount_refunded === payment.amount;
    await sql`
      UPDATE storefront_orders SET gateway_payment=${payment.id}, status=${fullRefund ? 'refunded' : 'paid'},
        paid_at=COALESCE(paid_at,now()),updated_at=now()
      WHERE id=${order.id} AND status='awaiting_payment'
        AND (gateway_payment IS NULL OR gateway_payment=${payment.id})`;
  }
  const amountRefunded = payment.amount_refunded;
  if (Number.isSafeInteger(amountRefunded) && amountRefunded > 0 && amountRefunded <= payment.amount) {
    await sql`
      UPDATE storefront_orders SET gateway_refunded=GREATEST(gateway_refunded,${amountRefunded}),
        status=CASE WHEN ${amountRefunded} >= subtotal+shipping THEN 'refunded' ELSE status END,updated_at=now()
      WHERE id=${order.id} AND gateway_payment=${payment.id}`;
  }
}

export function publicOrder(order) {
  const { id, status, method, items, subtotal, shipping } = order;
  return { id, status, method, items, subtotal, shipping };
}

export async function readJson(request, limit = 16000) {
  const reader = request.body?.getReader();
  if (!reader) throw new RequestError('Invalid request.');
  const decoder = new TextDecoder();
  let length = 0, raw = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) { await reader.cancel(); throw new RequestError('Request too large.', 413); }
    raw += decoder.decode(value, { stream: true });
  }
  raw += decoder.decode();
  try { return { raw, json: JSON.parse(raw) }; } catch { throw new RequestError('Invalid request.'); }
}

export function errorResponse(error) {
  if (error instanceof RequestError) return Response.json({ error: error.message }, { status: error.status });
  console.error('Storefront operation failed', error?.code || error?.name);
  return Response.json({ error: 'Service temporarily unavailable.' }, { status: 503 });
}
