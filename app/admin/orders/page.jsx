import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { products, formatPrice } from '../../catalog';
import { adminAllowed, nextStatus } from '../../../lib/admin.mjs';
import { database } from '../../../lib/db.mjs';

export const metadata = { title: 'Order operations', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminOrders({ searchParams }) {
  if (!adminAllowed((await headers()).get('authorization'))) notFound();
  const page = Number((await searchParams).page || 1);
  const offset = Number.isSafeInteger(page) && page > 0 && page <= 10000 ? (page - 1) * 50 : 0;
  const rows = await database()`SELECT * FROM storefront_orders ORDER BY created_at DESC, id DESC LIMIT 51 OFFSET ${offset}`;
  return <section className="shell checkout orders-dashboard">
    <div className="checkout-heading"><h1>Orders</h1>
      <p>Paid orders enter production. Use Razorpay for refunds.</p>
      <a className="primary" href="/api/admin/printer">Download printer CSV</a></div>
    {!rows.length && <p>No orders on this page.</p>}
    <ul className="preorder-history">{rows.slice(0, 50).map(order => {
      const next = order.gateway_refunded ? null : nextStatus(order.status, order.method);
      return <li key={order.id} className="checkout-card">
        <div className="preorder-row"><strong>{order.id}</strong><span>{order.status.replaceAll('_', ' ')}</span></div>
        <p>{order.method === 'pickup' ? 'Gwalior pickup' : 'Delivery'} · {formatPrice((order.subtotal + order.shipping) / 100)}</p>
        <p>{order.customer.name} · {order.customer.email} · {order.customer.phone}</p>
        {order.method === 'delivery' && <p>{order.customer.address}, {order.customer.city}, {order.customer.state} {order.customer.pin}</p>}
        {order.gateway_refunded > 0 && <p>Refunded {formatPrice(order.gateway_refunded / 100)}</p>}
        <ul className="preorder-variants">{order.items.map(item => (
          <li key={`${item.colour}/${item.size}`}><span>{products[item.colour]?.name || item.colour} · Size {item.size}</span><strong>×{item.quantity}</strong></li>
        ))}</ul>
        {next && <form method="post" action="/api/admin/orders">
          <input type="hidden" name="id" value={order.id} /><input type="hidden" name="expected" value={order.status} />
          <button className="chip" type="submit">Mark {next.replaceAll('_', ' ')}</button>
        </form>}
      </li>;
    })}</ul>
    {offset > 0 && <a className="back" href={`?page=${offset / 50}`}>Previous page</a>}
    {rows.length === 51 && <a className="back" href={`?page=${offset / 50 + 2}`}>Next page</a>}
  </section>;
}
