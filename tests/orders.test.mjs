import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import { storefrontConfig } from '../lib/config.mjs';
import { paymentMatches, signatureMatches, validateCheckout } from '../lib/orders.mjs';
import { nextStatus } from '../lib/admin.mjs';

const config = { colours: ['washed-black'], pins: ['474'], price: 1199, deliveryFee: 89 };
const input = {
  id: '2c6189fb-72b1-4b43-823b-b436bc2b538e', key: 'a'.repeat(64), method: 'pickup',
  name: 'Sample Customer', phone: '9876543210', email: 'sample@example.com',
  items: [{ colour: 'washed-black', size: 'M' }, { colour: 'washed-black', size: 'M' }],
  subtotal: 1, shipping: 1
};

test('server prices and groups variants and validates shipping coverage', () => {
  const pickup = validateCheckout(input, config);
  assert.deepEqual(pickup.items, [{ colour: 'washed-black', size: 'M', quantity: 2, unit: 119900 }]);
  assert.equal(pickup.subtotal, 239800);
  assert.equal(pickup.shipping, 0);
  assert.throws(() => validateCheckout({ ...input, items: [{ colour: 'soft-sage', size: 'M' }] }, config));
  const delivery = { ...input, method: 'delivery', city: 'Gwalior', state: 'MP', address: 'Sample street', pin: '474010' };
  assert.equal(validateCheckout(delivery, config).shipping, 8900);
  assert.throws(() => validateCheckout({ ...delivery, pin: '110001' }, config));
});

test('verifies authentic signatures and checks actual gateway order amounts', () => {
  const payload = '{"event":"order.paid"}';
  const signature = createHmac('sha256', 'sandbox-test').update(payload).digest('hex');
  assert.equal(signatureMatches(payload, signature, 'sandbox-test'), true);
  assert.equal(signatureMatches(payload + ' ', signature, 'sandbox-test'), false);
  const order = { gateway_order: 'order_A', subtotal: 119900, shipping: 0 };
  const payment = { id: 'pay_B', order_id: 'order_A', amount: 119900, currency: 'INR' };
  assert.equal(paymentMatches(order, payment), true);
  assert.equal(paymentMatches(order, { ...payment, amount: 1 }), false);
  assert.equal(paymentMatches(order, { ...payment, order_id: 'order_C' }), false);
});

test('missing config keeps checkout and robots closed, and unpaid orders cannot fulfil', () => {
  assert.equal(storefrontConfig({ PREORDERS_OPEN: 'on', SEARCH_INDEXING: 'on' }).open, false);
  assert.equal(storefrontConfig({ SEARCH_INDEXING: 'on' }).index, false);
  assert.equal(nextStatus('awaiting_payment', 'delivery'), null);
  assert.equal(nextStatus('processing', 'delivery'), 'shipped');
  assert.equal(nextStatus('processing', 'pickup'), 'ready_for_pickup');
});
