import { useEffect, useRef, useState } from 'react';

export interface Bar {
  key: string;
  /** Under the bar. */
  label: string;
  value: number;
  /** Above the bar; the value itself when missing. */
  valueText?: string;
  /** Part of `value` that did not work out: drawn hollow on top of the solid part. */
  failed?: number;
  /** Full description, shown under the chart for the touched, hovered or focused bar. */
  detail: string;
}

/** Bars from a common baseline. A touched bar describes itself under the chart, because phones have no hover. */
export function BarChart({ bars, label, max }: { bars: Bar[]; label: string; max?: number }) {
  const [active, setActive] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  // The newest bars are the interesting ones, so a long chart opens at its end.
  const signature = bars.map((bar) => bar.key).join();
  useEffect(() => { if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth; }, [signature]);
  const top = Math.max(max ?? 0, ...bars.map((bar) => bar.value), max ? 0 : 1);
  const shown = bars.find((bar) => bar.key === active) ?? [...bars].reverse().find((bar) => bar.value > 0) ?? bars[bars.length - 1];
  return <>
    <div className="bars" role="group" aria-label={label} ref={scroller}>{bars.map((bar) => {
      const failed = bar.failed ?? 0; const done = bar.value - failed;
      return <button type="button" key={bar.key} className={bar === shown ? 'active' : ''} aria-label={bar.detail} onClick={() => setActive(bar.key)} onFocus={() => setActive(bar.key)} onMouseEnter={() => setActive(bar.key)}>
        <span className="bar-plot">{bar.value > 0 && <><b>{bar.valueText ?? bar.value}</b><i style={{ height: `calc((100% - 18px) * ${bar.value / top})` }}>
          {failed > 0 && <em className="failed" style={{ flexGrow: failed }}/>}{done > 0 && <em style={{ flexGrow: done }}/>}
        </i></>}</span>
        <small>{bar.label}</small>
      </button>;
    })}</div>
    {shown && <p className="bar-detail" aria-live="polite">{shown.detail}</p>}
  </>;
}
