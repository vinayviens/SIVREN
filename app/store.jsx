'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { price, products, sizes } from './catalog';
import { GarmentPhoto, LookbookPhoto } from './product-grid';
import { RunwayLookbook } from './runway-lookbook';
import { FitGuide } from './fit-guide';

const StoreContext = createContext(null);
const sessionKey = 'sivren-store';

export function usePreviewStore() {
  return useContext(StoreContext);
}

function readItems(items) {
  return Array.isArray(items)
    ? items.filter(item => item && Object.hasOwn(products, item.colour) && sizes.includes(item.size))
    : [];
}

function Modal({ dialogRef, title, children, sheet = false, sideOnDesktop = false, revealed,
  onRequestClose, onTransitionEnd }) {
  const className = sheet ? `sheet${sideOnDesktop ? ' desktop-drawer' : ''}` : 'modal';
  return (
    <dialog ref={dialogRef} className={className} aria-label={title} data-revealed={revealed}
      onKeyDownCapture={onRequestClose ? event => {
        if (event.key !== 'Escape' || event.target.closest('dialog') !== event.currentTarget) return;
        event.preventDefault();
        event.stopPropagation();
        onRequestClose();
      } : undefined}
      onTransitionEnd={onTransitionEnd} onCancel={onRequestClose ? event => {
        event.preventDefault();
        onRequestClose();
      } : undefined}>
      <div className="dialog-head">
        <h2>{title}</h2>
        {onRequestClose ? (
          <button type="button" className="quiet" aria-label={`Close ${title}`} onClick={() => onRequestClose()}>Close</button>
        ) : (
          <form method="dialog"><button className="quiet" aria-label={`Close ${title}`}>Close</button></form>
        )}
      </div>
      {children}
    </dialog>
  );
}

export function PreviewProvider({ children }) {
  const [session, setSession] = useState({ bag: [], completed: [] });
  const [ready, setReady] = useState(false);
  const bagDialog = useRef(null);
  const { bag } = session;
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(sessionKey) || 'null');
      setSession({ bag: readItems(saved?.bag), completed: Array.isArray(saved?.completed) ? saved.completed : [] });
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) {
      try { sessionStorage.setItem(sessionKey, JSON.stringify(session)); } catch {}
    }
  }, [ready, session]);

  function add(colour, size) {
    setSession(current => ({ ...current, bag: [...current.bag, { colour, size }] }));
    bagDialog.current.showModal();
  }

  const completeOrder = useCallback((id, items) => {
    setSession(current => {
      if (current.completed?.includes(id)) return current;
      const counts = new Map(items.map(item => [`${item.colour}/${item.size}`, item.quantity]));
      const bag = current.bag.filter(item => {
        const key = `${item.colour}/${item.size}`;
        const count = counts.get(key);
        if (!count) return true;
        counts.set(key, count - 1);
        return false;
      });
      return { ...current, bag, completed: [...(current.completed || []), id] };
    });
  }, []);

  return (
    <StoreContext.Provider value={{ ready, bag, completeOrder, count: bag.length, add, openBag: () => bagDialog.current.showModal() }}>
      {children}
      <Modal dialogRef={bagDialog} title="Your bag" sheet>
        {bag.length === 0 ? <p>Your bag is empty.</p> : (
          <ul className="bag-list">
            {bag.map((item, index) => (
              <li key={index}>
                <div><strong>The Heavyweight Tee</strong><br />{products[item.colour].name} · {item.size} · {price}</div>
                <button className="quiet" onClick={() => setSession(current => ({
                  ...current, bag: current.bag.filter((_, itemIndex) => itemIndex !== index)
                }))}>Remove</button>
              </li>
            ))}
          </ul>
        )}
        {bag.length > 0 && <Link className="primary checkout-link" href="/checkout" onClick={() => bagDialog.current.close()}>Continue to checkout</Link>}
      </Modal>
    </StoreContext.Provider>
  );
}

export function StoreHeader() {
  const { count, openBag } = useContext(StoreContext);
  const [expanded, setExpanded] = useState(false);
  return (
    <header className="site-header">
      <div className="shell bar">
        <button className="quiet" aria-expanded={expanded} aria-controls="site-menu" onClick={() => setExpanded(!expanded)}>Menu</button>
        <Link className="wordmark" href="/" onClick={() => setExpanded(false)}>SIVREN</Link>
        <button className="quiet bag-button" onClick={openBag}>Bag <span>{count}</span></button>
      </div>
      <nav className="shell menu" id="site-menu" hidden={!expanded} aria-label="Store">
        <Link href="/" onClick={() => setExpanded(false)}>Home</Link>
        <Link href="/first-drop" onClick={() => setExpanded(false)}>First Drop</Link>
      </nav>
    </header>
  );
}

function Sizes({ selected, onSelect }) {
  return (
    <fieldset className="sizes">
      <legend>Select size</legend>
      {sizes.map(size => <button key={size} type="button" className="chip" aria-pressed={selected === size} onClick={() => onSelect(size)}>{size}</button>)}
    </fieldset>
  );
}

export function Campaign({ settings }) {
  const [colour, setColour] = useState('chalk-white');
  const [shopPhase, setShopPhase] = useState('closed');
  const [size, setSize] = useState('');
  const [error, setError] = useState(false);
  const available = settings.open && settings.colours.includes(colour);
  const sheet = useRef(null);
  const pendingClose = useRef(null);
  const router = useRouter();
  const { add } = useContext(StoreContext);

  useEffect(() => () => clearTimeout(pendingClose.current?.timer), []);

  function openShop() {
    if (sheet.current.open) return;
    setSize('');
    setError(false);
    sheet.current.showModal();
    // Let the browser resolve the offscreen starting position before moving both views.
    sheet.current.getBoundingClientRect();
    setShopPhase('open');
  }

  function finishClose() {
    const close = pendingClose.current;
    if (!close) return;
    pendingClose.current = null;
    clearTimeout(close.timer);
    setShopPhase('closed');
    sheet.current.close();
    close.after?.();
  }

  function closeShop(after) {
    if (!sheet.current.open || pendingClose.current) return;
    pendingClose.current = { after };
    setShopPhase('closing');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishClose();
    } else {
      pendingClose.current.timer = setTimeout(finishClose, 760);
    }
  }

  return (
    <>
      <RunwayLookbook colour={colour} zoomed={shopPhase === 'open'} shopMotion={shopPhase !== 'closed'} onColour={setColour} onShop={openShop} />
      <Modal dialogRef={sheet} title="The Heavyweight Tee" sheet sideOnDesktop revealed={shopPhase === 'open'}
        onRequestClose={() => closeShop()}
        onTransitionEnd={event => {
          if (event.target === sheet.current && !event.pseudoElement && event.propertyName === 'transform') finishClose();
        }}>
        <div className="sheet-summary">
          <GarmentPhoto colour={colour} compact />
          <div><p>{products[colour].name}</p><strong className="price">{price}</strong></div>
        </div>
        <div className="size-picker">
          <Sizes selected={size} onSelect={value => { setSize(value); setError(false); }} />
          <FitGuide />
        </div>
        <p className="status" role="status">{error ? 'Choose a size to continue.' : ''}</p>
        <button className="primary" disabled={!available} onClick={() => {
          if (!size) { setError(true); sheet.current.querySelector('.sizes button').focus(); return; }
          closeShop(() => add(colour, size));
        }}>{available ? 'Preorder' : 'Preorder unavailable'}</button>
        <Link className="detail-link" href={`/product/${colour}`} onNavigate={event => {
          event.preventDefault();
          closeShop(() => router.push(`/product/${colour}`));
        }}>View full product details</Link>
      </Modal>
    </>
  );
}

export function ProductView({ colour, settings }) {
  const [view, setView] = useState('garment');
  const [size, setSize] = useState('');
  const [error, setError] = useState(false);
  const details = useRef(null);
  const { add } = useContext(StoreContext);
  const available = settings.open && settings.colours.includes(colour);

  return (
    <>
      <div className="shell">
        <Link href="/first-drop" className="back">← First Drop</Link>
        <section className="product-layout product-refined">
          <div>
            {view === 'model' ? <LookbookPhoto colour={colour} /> : <GarmentPhoto colour={colour} view={view} />}
            <div className="chips gallery-views" role="group" aria-label="Product photo view">
              {[['garment', 'Tee'], ['model', 'On model'], ['detail', 'Tee close-up']].map(([id, label]) => <button className="chip" key={id} aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}
            </div>
          </div>
          <div className="product-copy" ref={details}>
            <span className="badge">{available ? 'Preorder' : 'First Drop'}</span>
            <h1>The Heavyweight Tee</h1>
            <strong className="price">{price}</strong>
            <p>240 GSM combed cotton · Boxy fit · Made in India</p>
            <strong>Colour · {products[colour].name}</strong>
            <div className="runway-colours product-colours" aria-label="Available colours">
              {Object.entries(products).map(([slug, { name, swatch }]) => (
                <Link className="colour-option" key={slug} href={`/product/${slug}`} style={{ '--swatch': swatch }}
                  aria-label={name} title={name} aria-current={colour === slug ? 'page' : undefined} />
              ))}
            </div>
            <div className="size-picker">
              <Sizes selected={size} onSelect={value => { setSize(value); setError(false); }} />
              <FitGuide />
            </div>
            <p className="status" role="status">{error ? 'Choose a size to continue.' : ''}</p>
            <p className="notice">{available ? settings.dispatch : 'Preorders for this colour are currently closed.'}</p>
            <details><summary>Delivery, pickup &amp; exchanges</summary><p><Link href="/policies">View store policies</Link></p></details>
          </div>
        </section>
      </div>
      <div className="sticky"><div className="shell buy-bar">
        <div><strong className="price">{price}</strong><p className="buy-colour">{products[colour].name}{size ? ` · ${size}` : ''}</p></div>
        <button className="primary" disabled={!available} onClick={() => {
          if (!size) { setError(true); details.current.querySelector('.sizes button').focus(); return; }
          add(colour, size);
        }}>{available ? 'Preorder' : 'Preorder unavailable'}</button>
      </div></div>
    </>
  );
}
