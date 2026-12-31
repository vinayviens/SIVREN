'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { price, products } from './catalog';

const looks = Object.entries(products);
const runwayPositions = [9, 24, 50, 76, 91];
const phonePositions = [9, 24.5, 50, 75.5, 91];
const introDelay = 300;
const rotationDelay = 2800;
const rotationDuration = 950;
const wrapIndex = index => (index + looks.length) % looks.length;
const mix = (from, to, fraction) => from + (to - from) * fraction;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function RunwayLookbook({ colour, zoomed, shopMotion, onColour, onShop }) {
  const [activated, setActivated] = useState(false);
  const [recycled, setRecycled] = useState(null);
  const [paused, setPaused] = useState(false);
  const [keyboardFocused, setKeyboardFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const floor = useRef(null);
  const caption = useRef(null);
  const incomingName = useRef(null);
  const rotationControl = useRef(null);
  const start = useRef(null);
  const pending = useRef(null);
  const lastSwipe = useRef(-Infinity);
  const motion = useRef(null);
  const settleFrame = useRef(0);
  const wheel = useRef({ travel: 0, timeout: 0 });
  const activeIndex = looks.findIndex(([slug]) => slug === colour);
  const activeLook = products[colour];
  const autoPlaying = !paused && !keyboardFocused && !reducedMotion && !shopMotion;

  useEffect(() => () => {
    clearTimeout(pending.current);
    clearTimeout(wheel.current.timeout);
    cancelAnimationFrame(settleFrame.current);
  }, []);

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    function updatePreference() { setReducedMotion(preference.matches); }
    updatePreference();
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  const advanceAutomatically = useEffectEvent(() => {
    if (!autoPlaying || start.current || motion.current || pending.current || document.querySelector('dialog[open]')) return;
    if (!activated) {
      setActivated(true);
    } else {
      beginMotion('auto');
      drawMotion(0);
      settleMotion(true, 1);
    }
  });

  useEffect(() => {
    if (!autoPlaying) return;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    let timer;
    function schedule() {
      clearTimeout(timer);
      if (document.hidden || preference.matches) return;
      timer = setTimeout(() => {
        advanceAutomatically();
        schedule();
      }, activated ? rotationDelay : introDelay);
    }
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [autoPlaying, activated, colour]);

  function cancelPendingShop() {
    clearTimeout(pending.current);
    pending.current = null;
  }

  function clearMotion() {
    start.current = null;
    cancelAnimationFrame(settleFrame.current);
    settleFrame.current = 0;
    clearTimeout(wheel.current.timeout);
    wheel.current = { travel: 0, timeout: 0 };
    const scene = motion.current;
    if (!scene) return;
    for (const { node } of scene.models) {
      for (const key of ['x', 'scale', 'y', 'opacity', 'depth']) node.style.removeProperty(`--gesture-${key}`);
    }
    const stage = floor.current;
    delete stage.dataset.tracking;
    stage.style.removeProperty('--gesture-backdrop');
    const label = caption.current;
    delete label.dataset.tracking;
    for (const key of ['mix', 'dot', 'dot-opacity']) label.style.removeProperty(`--caption-${key}`);
    incomingName.current.textContent = '';
    motion.current = null;
  }

  function select(index, recycle = null) {
    cancelPendingShop();
    clearMotion();
    setActivated(true);
    setRecycled(recycle);
    onColour(looks[index][0]);
  }

  function shop(index = activeIndex) {
    cancelPendingShop();
    clearMotion();
    if (activated && index === activeIndex) {
      setRecycled(null);
      onShop();
      return;
    }
    select(index);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) onShop();
    else pending.current = setTimeout(() => {
      pending.current = null;
      onShop();
    }, 720);
  }

  function step(direction) {
    const index = wrapIndex(activeIndex + direction);
    const recycle = activated ? { index: wrapIndex(activeIndex - 2 * direction), direction } : null;
    select(index, recycle);
  }

  function beginMotion(kind) {
    if (motion.current) return motion.current.kind === kind;
    cancelPendingShop();
    const stage = floor.current;
    const style = getComputedStyle(stage);
    const width = stage.clientWidth;
    const models = Array.from(stage.querySelectorAll('.runway-model'), node => {
      const current = getComputedStyle(node);
      const transform = new DOMMatrixReadOnly(current.transform === 'none' ? undefined : current.transform);
      return {
        node, x: parseFloat(current.left) / width * 100, y: transform.f / node.offsetHeight * 100,
        scale: transform.a, opacity: Number(current.opacity), depth: Number(current.zIndex)
      };
    });
    const positions = matchMedia('(min-width: 360px) and (max-width: 759px)').matches ? phonePositions : runwayPositions;
    motion.current = {
      kind, models, positions, distance: clamp(width * .34, 95, 275), progress: 0,
      sideScale: Number(style.getPropertyValue('--side-scale')),
      centerScale: Number(style.getPropertyValue('--center-scale')),
      centerOffset: Number(style.getPropertyValue('--center-offset')),
      backdrop: style.backgroundColor
    };
    stage.style.setProperty('--gesture-backdrop', motion.current.backdrop);
    stage.dataset.tracking = 'true';
    caption.current.dataset.tracking = 'true';
    return true;
  }

  function drawMotion(progress) {
    const scene = motion.current;
    scene.progress = progress;
    const direction = Math.sign(progress) || 1;
    const targetIndex = wrapIndex(activeIndex + direction);
    const fraction = Math.abs(progress);
    const nextBackdrop = looks[targetIndex][1].backdrop;
    let backdrop = scene.backdrop;
    if (fraction >= 1) backdrop = nextBackdrop;
    else if (fraction > 0) backdrop = `color-mix(in oklab, ${backdrop} ${(1 - fraction) * 100}%, ${nextBackdrop})`;
    floor.current.style.setProperty('--gesture-backdrop', backdrop);
    const nextName = `${looks[targetIndex][1].name} · Heavyweight Tee`;
    if (incomingName.current.textContent !== nextName) incomingName.current.textContent = nextName;
    const label = caption.current;
    let dot = mix(activeIndex, targetIndex, fraction);
    let dotOpacity = 1;
    if (Math.abs(activeIndex - targetIndex) > 1) {
      dot = fraction < .5
        ? mix(activeIndex, activeIndex + direction * .65, fraction * 2)
        : mix(targetIndex - direction * .65, targetIndex, fraction * 2 - 1);
      dotOpacity = Math.abs(fraction * 2 - 1);
    }
    label.style.setProperty('--caption-mix', String(fraction));
    label.style.setProperty('--caption-dot', String(dot));
    label.style.setProperty('--caption-dot-opacity', String(dotOpacity));
    for (const [index, model] of scene.models.entries()) {
      const slot = wrapIndex(index - targetIndex + 2);
      const featured = index === targetIndex;
      const destination = scene.positions[slot];
      let x = mix(model.x, destination, fraction);
      let opacity = mix(model.opacity, featured ? 1 : .78, fraction);
      if (Math.abs(model.x - destination) > 55) {
        if (fraction < .5) {
          const edge = direction > 0 ? -8 : 108;
          x = mix(model.x, edge, fraction * 2);
          opacity *= 1 - fraction * 2;
        } else {
          x = mix(direction > 0 ? 108 : -8, destination, fraction * 2 - 1);
          opacity *= fraction * 2 - 1;
        }
      }
      const values = {
        x, opacity,
        y: mix(model.y, featured ? scene.centerOffset : 0, fraction),
        scale: mix(model.scale, featured ? scene.centerScale : scene.sideScale, fraction),
        depth: fraction < .5 ? model.depth : featured ? 10 : 5 - Math.abs(index - targetIndex)
      };
      for (const [key, value] of Object.entries(values)) model.node.style.setProperty(`--gesture-${key}`, String(value));
    }
  }

  function settleMotion(commit, direction = Math.sign(motion.current?.progress ?? 0)) {
    const scene = motion.current;
    if (!scene || settleFrame.current) return;
    const from = scene.progress;
    const target = commit ? direction : 0;
    const finish = () => {
      if (target) {
        flushSync(() => {
          setActivated(true);
          setRecycled(null);
          onColour(looks[wrapIndex(activeIndex + target)][0]);
        });
      }
      clearMotion();
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
    const began = performance.now();
    const duration = scene.kind === 'auto' ? rotationDuration : mix(180, 460, Math.abs(target - from));
    function animate(now) {
      const fraction = clamp((now - began) / duration, 0, 1);
      drawMotion(mix(from, target, 1 - (1 - fraction) ** 3));
      if (fraction < 1) settleFrame.current = requestAnimationFrame(animate);
      else finish();
    }
    settleFrame.current = requestAnimationFrame(animate);
  }

  function trackpadSwipe(event) {
    if (zoomed || settleFrame.current || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    if (!beginMotion('wheel')) return;
    const gesture = wheel.current;
    const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? event.currentTarget.clientWidth : 1;
    gesture.travel += event.deltaX * scale;
    drawMotion(clamp(gesture.travel / motion.current.distance, -.95, .95));
    clearTimeout(gesture.timeout);
    gesture.timeout = setTimeout(() => settleMotion(Math.abs(gesture.travel) >= 35), 135);
  }

  function moveGesture(event) {
    const origin = start.current;
    if (!origin || origin.id !== event.pointerId || settleFrame.current) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (!origin.dragging) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { start.current = null; return; }
      if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy) * 1.35 || !beginMotion('pointer')) return;
      origin.dragging = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    drawMotion(clamp(-dx / motion.current.distance, -.95, .95));
  }

  function finishGesture(event) {
    const origin = start.current;
    if (origin?.id !== event.pointerId) return;
    start.current = null;
    if (origin.dragging && motion.current?.kind === 'pointer') {
      lastSwipe.current = performance.now();
      settleMotion(event.type !== 'pointercancel' && Math.abs(motion.current.progress) >= .25);
    }
  }

  return (
    <section className="runway shell" aria-labelledby="runway-title"
      onFocus={event => setKeyboardFocused(event.target !== rotationControl.current && event.target.matches(':focus-visible'))}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardFocused(false);
      }}>
      <div ref={floor} className="runway-floor" data-engaged={activated} data-zoomed={zoomed} data-shop-motion={shopMotion}
        style={{ '--look-backdrop': activeLook.backdrop }}
        onPointerDown={event => {
          if (zoomed || !event.isPrimary || event.button !== 0) return;
          if (motion.current?.kind === 'auto') clearMotion();
          if (!motion.current) start.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
        }}
        onPointerMove={moveGesture}
        onPointerUp={finishGesture}
        onPointerCancel={finishGesture}
        onPointerLeave={event => {
          if (!start.current?.dragging) finishGesture(event);
        }}
        onWheel={trackpadSwipe}
        onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          step(event.key === 'ArrowRight' ? 1 : -1);
        }}>
        <p className="runway-title" aria-hidden="true">Form in<br />motion</p>
        <div className="runway-models">
          {looks.map(([slug, look], index) => {
            const offset = index - activeIndex;
            const distance = Math.abs(offset);
            const slot = wrapIndex(offset + 2);
            const recycleDirection = recycled?.index === index ? (recycled.direction > 0 ? 'next' : 'previous') : undefined;
            return <div key={slug} className="runway-model" data-active={slug === colour} data-recycle={recycleDirection}
              onAnimationEnd={event => {
                if (event.animationName === 'runway-recycle') setRecycled(current => current?.index === index ? null : current);
              }} style={{
              '--position': `${12 + index * 19}%`,
              '--focused-position': `${runwayPositions[slot]}%`,
              '--phone-focused-position': `${phonePositions[slot]}%`,
              '--depth': 5 - distance
            }}>
              <div className="runway-figure">
                <img src={`/runway-${slug}.webp`} alt="" draggable="false" loading="eager" />
                <button className="tee-hit-area" type="button" aria-label={`Shop ${look.name}`}
                  disabled={zoomed} onClick={event => {
                    if (event.detail === 0 || performance.now() - lastSwipe.current > 350) shop(index);
                  }} />
              </div>
            </div>;
          })}
        </div>
      </div>
      <div ref={caption} className="runway-caption" style={{ '--active-dot': activeIndex }}>
        <div className="runway-product">
          <div>
            <h1 id="runway-title">First Drop</h1>
            <p className="runway-look-label">
              <span className="sr-only" aria-live={autoPlaying ? 'off' : 'polite'}>{activeLook.name} · Heavyweight Tee</span>
              <span className="runway-look-current" aria-hidden="true">{activeLook.name} · Heavyweight Tee</span>
              <span className="runway-look-incoming" aria-hidden="true" ref={incomingName} />
            </p>
          </div>
          <span className="runway-price">{price}</span>
        </div>
        <div className="runway-colours runway-dots" role="group" aria-label="T-shirt colour">
          <span className="runway-dot-indicator" aria-hidden="true" />
          {looks.map(([slug, look], index) => (
            <button key={slug} aria-label={look.name} aria-pressed={slug === colour} title={look.name}
              style={{ '--swatch': look.swatch }} onClick={() => select(index)} />
          ))}
        </div>
        <button className="primary runway-cta" onClick={() => shop()}>Shop this tee</button>
        <div className="runway-instructions">
          <p>Swipe or choose a colour. Tap the tee to shop.</p>
          {!reducedMotion && (
            <button ref={rotationControl} type="button" className="quiet runway-rotation"
              onClick={() => {
                if (!paused && motion.current?.kind === 'auto') clearMotion();
                setPaused(!paused);
              }}>
              {paused ? 'Play colour rotation' : 'Pause colour rotation'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
