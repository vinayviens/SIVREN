'use client';

import { useId, useRef } from 'react';

const measurements = [
  { size: 'S', chest: 54, length: 69, shoulder: 53, sleeve: 22 },
  { size: 'M', chest: 58, length: 71, shoulder: 55, sleeve: 23 },
  { size: 'L', chest: 62, length: 73, shoulder: 57, sleeve: 24 },
  { size: 'XL', chest: 66, length: 75, shoulder: 59, sleeve: 25 }
];

export function FitGuide({ className = 'fit-guide-trigger' }) {
  const dialog = useRef(null);
  const title = useId();
  return (
    <>
      <button className={className} type="button" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
        Fit guide
      </button>
      <dialog className="fit-guide" ref={dialog} aria-labelledby={title}>
        <div className="dialog-head">
          <h2 id={title}>Heavyweight Tee fit guide</h2>
          <form method="dialog"><button className="quiet">Close</button></form>
        </div>
        <p>Boxy body, dropped shoulders. Compare these flat measurements with a tee you already like.</p>
        <table>
          <caption>Proposed garment measurements in cm</caption>
          <thead><tr><th scope="col">Size</th><th scope="col">Chest</th><th scope="col">Length</th><th scope="col">Shoulder</th><th scope="col">Sleeve</th></tr></thead>
          <tbody>{measurements.map(({size, chest, length, shoulder, sleeve}) => (
            <tr key={size}><th scope="row">{size}</th><td>{chest}</td><td>{length}</td><td>{shoulder}</td><td>{sleeve}</td></tr>
          ))}</tbody>
        </table>
        <dl className="measurement-notes">
          <div><dt>Chest</dt><dd>Lay the tee flat and measure across, 2.5 cm below the armholes.</dd></div>
          <div><dt>Length</dt><dd>Measure from the highest shoulder point to the bottom hem.</dd></div>
          <div><dt>Shoulder</dt><dd>Measure across the back from seam to seam.</dd></div>
          <div><dt>Sleeve</dt><dd>Measure from the shoulder seam to the sleeve edge.</dd></div>
        </dl>
        <p className="small">Size M is the sample target. All measurements are provisional for this demo.</p>
      </dialog>
    </>
  );
}
