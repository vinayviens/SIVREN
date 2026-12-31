'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { formatPrice, products } from '../catalog';
import { GarmentPhoto } from '../product-grid';
import { usePreviewStore } from '../store';

const attemptKey = 'sivren-payment-attempt';

function getAttempt() {
  try {
    const value = JSON.parse(sessionStorage.getItem(attemptKey) || 'null');
    return value && /^[0-9a-f-]{36}$/i.test(value.id) && /^[0-9a-f]{64}$/i.test(value.key) ? value : null;
  } catch { return null; }
}

let gatewayScript;
function loadGateway() {
  if (window.Razorpay) return Promise.resolve();
  gatewayScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = resolve;
    script.onerror = () => { gatewayScript = null; script.remove(); reject(new Error('Payment checkout could not load.')); };
    document.head.append(script);
  });
  return gatewayScript;
}

async function api(path, options) {
  const response = await fetch(path, { ...options, cache: 'no-store' });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Please try again.');
  return result;
}

function Summary({ items, subtotal, shipping }) {
  return <section className="checkout-card order-summary"><h2>Order summary</h2>
    <ul className="order-items">{items.map((item, index) => (
      <li key={`${item.colour}-${item.size}-${index}`}>
        <GarmentPhoto colour={item.colour} compact />
        <div><strong>The Heavyweight Tee</strong><p>{products[item.colour].name} · Size {item.size}{item.quantity > 1 ? ` × ${item.quantity}` : ''}</p></div>
        <span>{formatPrice(item.unit * item.quantity / 100)}</span>
      </li>
    ))}</ul>
    <p className="order-subtotal"><span>Delivery</span><span>{formatPrice(shipping / 100)}</span></p>
    <p className="order-subtotal"><strong>Total</strong><strong>{formatPrice((subtotal + shipping) / 100)}</strong></p>
  </section>;
}

export function LiveCheckout({ settings }) {
  const { ready, bag } = usePreviewStore();
  const router = useRouter();
  const [method, setMethod] = useState('pickup');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null);
  const submitting = useRef(false);
  useEffect(() => { setPending(getAttempt()); }, []);
  const unsupported = bag.some(item => !settings.colours.includes(item.colour));

  async function pay(event) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true); setError('');
    const person = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const details = { ...person, method, items: bag };
      const fingerprint = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(details)));
      const hash = Array.from(new Uint8Array(fingerprint), byte => byte.toString(16).padStart(2, '0')).join('');
      const previous = getAttempt();
      const attempt = previous?.hash === hash ? previous : {
        id: crypto.randomUUID(), key: (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, ''), hash
      };
      await loadGateway();
      sessionStorage.setItem(attemptKey, JSON.stringify(attempt));
      setPending(attempt);
      const order = await api('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...details, id: attempt.id, key: attempt.key })
      });
      new window.Razorpay({
        key: order.keyId, order_id: order.gatewayOrder, amount: order.amount, currency: order.currency,
        name: 'SIVREN', description: 'The Heavyweight Tee preorder', theme: { color: '#344437' },
        prefill: { name: person.name, email: person.email, contact: person.phone },
        handler: async (payment) => {
          await api('/api/orders/verify', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'x-order-access': attempt.key },
            body: JSON.stringify({ ...payment, id: attempt.id })
          }).catch(() => {});
          router.push('/checkout/confirmation');
        },
        modal: { ondismiss: () => { submitting.current = false; setBusy(false); } }
      }).open();
    } catch (error) {
      setError(error.message); submitting.current = false; setBusy(false);
    }
  }

  return <section className="shell checkout">
    <Link href="/first-drop" className="back">← First Drop</Link>
    <div className="checkout-heading"><h1>Checkout</h1><p>The Heavyweight Tee preorder</p></div>
    {pending && <p><Link href="/checkout/confirmation">Check your latest order status</Link></p>}
    {!ready ? <p role="status">Loading bag…</p> : !settings.open ? (
      <div className="checkout-card"><h2>Preorders are closed</h2><p><Link href="/first-drop">Explore First Drop</Link></p></div>
    ) : !bag.length ? (
      <div className="checkout-card"><h2>Your bag is empty</h2><Link className="primary checkout-link" href="/first-drop">Explore First Drop</Link></div>
    ) : <div className="checkout-grid">
      <form className="checkout-card checkout-form" onSubmit={pay}>
        <h2>Contact</h2>
        <div className="checkout-fields">
          <label>Name<input name="name" autoComplete="name" required maxLength={80} /></label>
          <label>Email<input name="email" type="email" autoComplete="email" required maxLength={120} /></label>
          <label>Mobile number<input name="phone" type="tel" autoComplete="tel" required maxLength={18} /></label>
        </div>
        <fieldset className="fulfilment"><legend>Fulfilment</legend>
          <label className="fulfilment-option"><input type="radio" name="fulfilment" checked={method === 'pickup'} onChange={() => setMethod('pickup')} />
            <span><strong>Gwalior store pickup</strong><small>{settings.pickup}</small></span></label>
          <label className="fulfilment-option"><input type="radio" name="fulfilment" checked={method === 'delivery'} onChange={() => setMethod('delivery')} />
            <span><strong>Delivery</strong><small>{formatPrice(settings.deliveryFee)}</small></span></label>
        </fieldset>
        {method === 'delivery' && <div className="checkout-fields">
          <label>Street address<input name="address" autoComplete="street-address" required maxLength={180} /></label>
          <div className="delivery-inputs"><label>City<input name="city" autoComplete="address-level2" required maxLength={60} /></label>
            <label>PIN code<input name="pin" autoComplete="postal-code" inputMode="numeric" pattern="[1-9][0-9]{5}" required maxLength={6} /></label></div>
          <label>State or union territory<input name="state" autoComplete="address-level1" required maxLength={60} /></label>
        </div>}
        <p>{settings.dispatch}</p>
        {unsupported && <p role="status">Remove unavailable colours from your bag to continue.</p>}
        {error && <p role="alert" className="status">{error}</p>}
        <p className="small"><Link href="/policies">Read the store terms, returns and privacy policies</Link></p>
        <button className="primary" type="submit" disabled={busy || unsupported || bag.length>10}>{busy ? 'Opening secure checkout…' : 'Continue to payment'}</button>
        {bag.length>10 && <p role="status">A preorder can include up to 10 tees.</p>}
      </form>
      <Summary items={bag.map(item => ({ ...item, unit: settings.price * 100, quantity: 1 }))}
        subtotal={bag.length * settings.price * 100} shipping={method === 'delivery' ? settings.deliveryFee * 100 : 0} />
    </div>}
  </section>;
}

export function LiveConfirmation({ settings }) {
  const { ready, completeOrder } = usePreviewStore();
  const [order, setOrder] = useState(null);
  const [message, setMessage] = useState('Checking your preorder…');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const attempt = getAttempt();
    if (!attempt) { setMessage('No order was started in this browser session.'); return; }
    let cancelled = false;
    let timer;
    async function check(remaining) {
      try {
        const result = await api(`/api/orders?id=${attempt.id}`, { headers: { 'x-order-access': attempt.key } });
        if (cancelled) return;
        setOrder(result); setMessage('');
        if (result.status === 'awaiting_payment' && remaining > 0) timer = setTimeout(() => check(remaining - 1), 2500);
      } catch (error) { if (!cancelled) setMessage(error.message); }
    }
    check(8);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [refresh]);
  useEffect(() => {
    if (ready && order && order.status !== 'awaiting_payment') completeOrder(order.id, order.items);
  }, [ready, order, completeOrder]);
  return <section className="shell checkout">
    <div className="checkout-heading">
      <h1>{order?.status === 'awaiting_payment' ? 'Awaiting payment' : order?.status === 'refunded' ? 'Preorder refunded' : order ? 'Preorder confirmed' : 'Preorder status'}</h1>
      {order && <p>Reference <strong>{order.id}</strong></p>}
      <p role="status">{message}</p>
      {!order && <Link href="/checkout">Return to checkout</Link>}
    </div>
    {order && <div className="checkout-grid">
      <section className="checkout-card confirmation-info">
        <h2>{order.method === 'pickup' ? 'Gwalior store pickup' : 'Delivery'}</h2>
        {order.method === 'pickup' && <p>{settings.pickup}</p>}
        <p>{order.status.replaceAll('_', ' ')}</p>
        {order.status === 'awaiting_payment' && <button className="primary checkout-link" onClick={() => setRefresh(n => n + 1)}>Check payment status</button>}
        <Link className="detail-link" href="/first-drop">Back to First Drop</Link>
      </section>
      <Summary items={order.items} subtotal={order.subtotal} shipping={order.shipping} />
    </div>}
  </section>;
}
