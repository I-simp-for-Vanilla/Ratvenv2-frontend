import { useMemo } from 'react';
import { fmt, niceScale, parseChart } from '../../../lib/chartData';

const W = 640, H = 300;
const CHAR = 6.3; // largeur moyenne d'un caractère à 11 px
const serie = (i) => ({ fill: `var(--series-${(i % 8) + 1})` });
const stroke = (i) => ({ stroke: `var(--series-${(i % 8) + 1})` });
const SURFACE = { stroke: 'var(--surface-1)', strokeWidth: 2 };

/** Rectangle dont seule l'extrémité de la donnée est arrondie (4 px), ancré sur la ligne de base. */
function barPath(x, y0, y1, w, r = 4) {
  const up = y1 < y0, top = Math.min(y0, y1), h = Math.abs(y1 - y0);
  const rr = Math.min(r, h, w / 2);
  if (h === 0) return '';
  return up
    ? `M${x},${top + h}V${top + rr}Q${x},${top} ${x + rr},${top}H${x + w - rr}Q${x + w},${top} ${x + w},${top + rr}V${top + h}Z`
    : `M${x},${top}V${top + h - rr}Q${x},${top + h} ${x + rr},${top + h}H${x + w - rr}Q${x + w},${top + h} ${x + w},${top + h - rr}V${top}Z`;
}

function Axes({ m, plotW, plotH, scale, labels, cx, spec, xTicks }) {
  const step = Math.max(1, Math.ceil((Math.max(...labels.map((l) => l.length), 1) * CHAR + 10) / (plotW / labels.length)));
  return (
    <g className="ch-axes">
      {scale.ticks.map((t) => {
        const y = m.t + plotH - ((t - scale.min) / (scale.max - scale.min)) * plotH;
        return (
          <g key={t}>
            <line x1={m.l} x2={m.l + plotW} y1={y} y2={y} className={t === 0 ? 'ch-base' : 'ch-grid'} />
            <text x={m.l - 8} y={y + 4} textAnchor="end" className="ch-tick">{fmt(t)}</text>
          </g>
        );
      })}
      {!xTicks && labels.map((l, i) => i % step === 0 && (
        <text key={i} x={cx(i)} y={m.t + plotH + 18} textAnchor="middle" className="ch-tick">{l.length > 14 ? `${l.slice(0, 13)}…` : l}</text>
      ))}
      {spec.x && <text x={m.l + plotW / 2} y={H - 4} textAnchor="middle" className="ch-axis-title">{spec.x}</text>}
      {spec.y && <text transform={`translate(12 ${m.t + plotH / 2}) rotate(-90)`} textAnchor="middle" className="ch-axis-title">{spec.y}</text>}
    </g>
  );
}

function layout(spec, minV, maxV, zero) {
  const m = { l: spec.y ? 58 : 48, r: 14, t: 12, b: spec.x ? 44 : 30 };
  const scale = niceScale(zero ? Math.min(0, minV) : minV, zero ? Math.max(0, maxV) : maxV);
  const plotW = W - m.l - m.r, plotH = H - m.t - m.b;
  const ys = (v) => m.t + plotH - ((v - scale.min) / (scale.max - scale.min)) * plotH;
  return { m, scale, plotW, plotH, ys };
}

function Bars({ spec }) {
  const n = spec.rows.length, k = spec.series.length;
  const sums = spec.rows.map((r) => r.values.reduce((a, v) => a + (v ?? 0), 0));
  const all = spec.stacked ? [...sums, 0] : spec.rows.flatMap((r) => r.values.filter((v) => v != null));
  const { m, scale, plotW, plotH, ys } = layout(spec, Math.min(0, ...all), Math.max(0, ...all), true);
  const band = plotW / n, cx = (i) => m.l + band * (i + 0.5);
  const group = Math.min(band * 0.72, 56 * (spec.stacked ? 1 : k));
  const bw = spec.stacked ? group : group / k;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="ch-svg" role="img" aria-label={spec.title || 'Graphique en barres'}>
      <Axes {...{ m, plotW, plotH, scale, cx, spec }} labels={spec.rows.map((r) => r.label)} />
      {spec.rows.map((r, i) => {
        let pos = 0, neg = 0;
        return r.values.map((v, s) => {
          if (v == null) return null;
          const x = spec.stacked ? cx(i) - bw / 2 : cx(i) - group / 2 + s * bw;
          let y0 = ys(0), y1 = ys(v);
          if (spec.stacked) { const base = v >= 0 ? pos : neg; y0 = ys(base); y1 = ys(base + v); v >= 0 ? (pos += v) : (neg += v); }
          const w = Math.max(2, bw - (spec.stacked ? 0 : 2));
          return <path key={`${i}-${s}`} d={barPath(x + (spec.stacked ? 0 : 1), y0, y1, w, spec.stacked && s < k - 1 ? 0 : 4)} className="ch-mark" style={{ ...serie(s), ...(spec.stacked ? SURFACE : null) }}>
            <title>{`${r.label} · ${spec.series[s]} : ${fmt(v, spec.unit)}`}</title>
          </path>;
        });
      })}
    </svg>
  );
}

function Lines({ spec, area }) {
  const n = spec.rows.length, k = spec.series.length;
  const stacked = area && spec.stacked;
  const tot = spec.rows.map((r) => r.values.reduce((a, v) => a + (v ?? 0), 0));
  const vals = spec.rows.flatMap((r) => r.values.filter((v) => v != null));
  const { m, scale, plotW, plotH, ys } = layout(spec, stacked ? 0 : Math.min(...vals), stacked ? Math.max(...tot) : Math.max(...vals), area);
  const band = plotW / n, cx = (i) => m.l + band * (i + 0.5);
  const cum = spec.rows.map(() => 0);
  const paths = spec.series.map((_, s) => {
    const pts = spec.rows.map((r, i) => {
      const v = r.values[s];
      if (v == null) return null;
      const lo = stacked ? cum[i] : 0;
      if (stacked) cum[i] += v;
      return { x: cx(i), y: ys(stacked ? cum[i] : v), lo: ys(lo), v, label: r.label };
    });
    return pts;
  });
  const line = (pts) => pts.reduce((d, p, i) => (p ? `${d}${i === 0 || !pts[i - 1] ? 'M' : 'L'}${p.x},${p.y}` : d), '');
  const areaD = (pts) => { const ok = pts.filter(Boolean); if (ok.length < 2) return ''; return `M${ok[0].x},${ys(0)}${ok.map((p) => `L${p.x},${p.y}`).join('')}L${ok.at(-1).x},${ys(0)}Z`; };
  const stackD = (pts) => { const ok = pts.filter(Boolean); if (ok.length < 2) return ''; return `M${ok.map((p) => `${p.x},${p.y}`).join('L')}L${[...ok].reverse().map((p) => `${p.x},${p.lo}`).join('L')}Z`; };
  const order = stacked ? [...paths.keys()].reverse() : [...paths.keys()];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="ch-svg" role="img" aria-label={spec.title || (area ? 'Graphique en aires' : 'Courbe')}>
      <Axes {...{ m, plotW, plotH, scale, cx, spec }} labels={spec.rows.map((r) => r.label)} />
      {area && order.map((s) => <path key={`a${s}`} d={stacked ? stackD(paths[s]) : areaD(paths[s])} style={{ ...serie(s), fillOpacity: stacked ? 0.55 : 0.16, stroke: 'none' }} />)}
      {order.map((s) => <path key={`l${s}`} d={line(paths[s])} fill="none" className="ch-line" style={stroke(s)} />)}
      {order.map((s) => paths[s].map((p, i) => p && (
        <g key={`${s}-${i}`} className="ch-pt">
          <circle cx={p.x} cy={p.y} r={n > 30 ? 0 : 3.5} style={{ ...serie(s), ...SURFACE }} />
          <circle cx={p.x} cy={p.y} r={Math.min(12, band / 2)} fill="transparent"><title>{`${p.label} · ${spec.series[s]} : ${fmt(p.v, spec.unit)}`}</title></circle>
        </g>
      )))}
    </svg>
  );
}

const polar = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
function Pie({ spec, donut }) {
  const slices = useMemo(() => {
    const s = spec.slices.filter((x) => x.value > 0);
    if (s.length <= 8) return s;
    return [...s.slice(0, 7), { label: 'Autres', value: s.slice(7).reduce((a, x) => a + x.value, 0) }];
  }, [spec]);
  const total = slices.reduce((a, s) => a + s.value, 0);
  const R = 112, r = donut ? 66 : 0, cx = 130, cy = 130;
  let a0 = -Math.PI / 2;
  return (
    <div className="ch-pie">
      <svg viewBox="0 0 260 260" className="ch-svg ch-svg-pie" role="img" aria-label={spec.title || 'Graphique circulaire'}>
        {slices.map((s, i) => {
          const frac = s.value / total, a1 = a0 + frac * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0;
          const tip = `${s.label} : ${fmt(s.value, spec.unit)} (${(frac * 100).toFixed(frac < 0.1 ? 1 : 0).replace('.', ',')} %)`;
          let el;
          if (frac > 0.9999) {
            el = <circle key={i} cx={cx} cy={cy} r={R} className="ch-mark" style={{ ...serie(i), ...SURFACE }}><title>{tip}</title></circle>;
          } else {
            const [x0, y0] = polar(cx, cy, R, a0), [x1, y1] = polar(cx, cy, R, a1), [x2, y2] = polar(cx, cy, r, a1), [x3, y3] = polar(cx, cy, r, a0);
            const d = donut ? `M${x0},${y0}A${R},${R} 0 ${big} 1 ${x1},${y1}L${x2},${y2}A${r},${r} 0 ${big} 0 ${x3},${y3}Z` : `M${cx},${cy}L${x0},${y0}A${R},${R} 0 ${big} 1 ${x1},${y1}Z`;
            el = <path key={i} d={d} className="ch-mark" style={{ ...serie(i), ...SURFACE }}><title>{tip}</title></path>;
          }
          const mid = (a0 + a1) / 2, [tx, ty] = polar(cx, cy, donut ? (R + r) / 2 : R * 0.65, mid);
          a0 = a1;
          return (
            <g key={i}>{el}{frac >= 0.07 && <text x={tx} y={ty + 4} textAnchor="middle" className="ch-pct">{Math.round(frac * 100)} %</text>}</g>
          );
        })}
        {donut && <><text x={cx} y={cy - 2} textAnchor="middle" className="ch-center">{fmt(total)}</text><text x={cx} y={cy + 16} textAnchor="middle" className="ch-tick">{spec.unit || 'total'}</text></>}
      </svg>
      <ul className="ch-legend ch-legend-col">
        {slices.map((s, i) => (
          <li key={i}><span className="ch-sw" style={{ background: `var(--series-${(i % 8) + 1})` }} /><span className="ch-ln">{s.label}</span><span className="ch-lv">{fmt(s.value, spec.unit)}</span></li>
        ))}
      </ul>
    </div>
  );
}

function Scatter({ spec }) {
  const xs = spec.points.map((p) => p.x), ys0 = spec.points.map((p) => p.y);
  const m = { l: spec.y ? 58 : 48, r: 16, t: 12, b: spec.x ? 44 : 30 };
  const sx = niceScale(Math.min(...xs), Math.max(...xs)), sy = niceScale(Math.min(...ys0), Math.max(...ys0));
  const plotW = W - m.l - m.r, plotH = H - m.t - m.b;
  const X = (v) => m.l + ((v - sx.min) / (sx.max - sx.min)) * plotW;
  const Y = (v) => m.t + plotH - ((v - sy.min) / (sy.max - sy.min)) * plotH;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="ch-svg" role="img" aria-label={spec.title || 'Nuage de points'}>
      <g className="ch-axes">
        {sy.ticks.map((t) => <g key={`y${t}`}><line x1={m.l} x2={m.l + plotW} y1={Y(t)} y2={Y(t)} className="ch-grid" /><text x={m.l - 8} y={Y(t) + 4} textAnchor="end" className="ch-tick">{fmt(t)}</text></g>)}
        {sx.ticks.map((t) => <text key={`x${t}`} x={X(t)} y={m.t + plotH + 18} textAnchor="middle" className="ch-tick">{fmt(t)}</text>)}
        <line x1={m.l} x2={m.l + plotW} y1={m.t + plotH} y2={m.t + plotH} className="ch-base" />
        {spec.x && <text x={m.l + plotW / 2} y={H - 4} textAnchor="middle" className="ch-axis-title">{spec.x}</text>}
        {spec.y && <text transform={`translate(12 ${m.t + plotH / 2}) rotate(-90)`} textAnchor="middle" className="ch-axis-title">{spec.y}</text>}
      </g>
      {spec.points.map((p, i) => (
        <circle key={i} cx={X(p.x)} cy={Y(p.y)} r={5} className="ch-mark" style={{ ...serie(0), ...SURFACE, fillOpacity: 0.85 }}>
          <title>{`${p.label ? `${p.label} · ` : ''}${spec.x || 'x'} : ${fmt(p.x)} · ${spec.y || 'y'} : ${fmt(p.y, spec.unit)}`}</title>
        </circle>
      ))}
    </svg>
  );
}

const mix = (pct) => `color-mix(in srgb, var(--series-7) ${pct.toFixed(0)}%, var(--surface-1))`;
function Heatmap({ spec }) {
  const all = spec.rows.flatMap((r) => r.values.filter((v) => v != null));
  const lo = Math.min(...all), hi = Math.max(...all);
  const labelW = Math.min(150, Math.max(...spec.rows.map((r) => r.label.length), 3) * CHAR + 16);
  const cw = Math.max(34, Math.min(76, (W - labelW - 8) / spec.cols.length)), ch = 30, top = 30;
  const width = labelW + cw * spec.cols.length + 8, height = top + ch * spec.rows.length + 4;
  const shorten = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="ch-svg" style={{ maxWidth: width * 1.4 }} role="img" aria-label={spec.title || 'Heatmap'}>
        {spec.cols.map((c, j) => <text key={j} x={labelW + cw * (j + 0.5)} y={top - 10} textAnchor="middle" className="ch-tick">{shorten(c, Math.floor(cw / CHAR))}</text>)}
        {spec.rows.map((r, i) => (
          <g key={i}>
            <text x={labelW - 8} y={top + ch * i + ch / 2 + 4} textAnchor="end" className="ch-tick">{shorten(r.label, Math.floor((labelW - 12) / CHAR))}</text>
            {r.values.map((v, j) => {
              const t = v == null || hi === lo ? 0.5 : (v - lo) / (hi - lo);
              return (
                <g key={j} className="ch-cell">
                  <rect x={labelW + cw * j + 1} y={top + ch * i + 1} width={cw - 2} height={ch - 2} rx={4} style={{ fill: v == null ? 'transparent' : mix(10 + 80 * t) }} stroke={v == null ? 'var(--line)' : 'none'}>
                    <title>{`${r.label} × ${spec.cols[j]} : ${fmt(v, spec.unit)}`}</title>
                  </rect>
                  {v != null && cw >= 40 && <text x={labelW + cw * (j + 0.5)} y={top + ch * i + ch / 2 + 4} textAnchor="middle" className="ch-cellv" style={{ fill: t > 0.55 ? '#fff' : 'var(--text)' }}>{fmt(v)}</text>}
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      <div className="ch-scale" aria-hidden="true"><span>{fmt(lo, spec.unit)}</span><i style={{ background: `linear-gradient(90deg, ${mix(10)}, ${mix(90)})` }} /><span>{fmt(hi, spec.unit)}</span></div>
    </div>
  );
}

function DataTable({ spec }) {
  let head, body;
  if (spec.slices) { head = ['Part', 'Valeur']; body = spec.slices.map((s) => [s.label, fmt(s.value, spec.unit)]); }
  else if (spec.points) { head = [spec.x || 'x', spec.y || 'y', 'Étiquette']; body = spec.points.map((p) => [fmt(p.x), fmt(p.y, spec.unit), p.label]); }
  else if (spec.cols) { head = ['', ...spec.cols]; body = spec.rows.map((r) => [r.label, ...r.values.map((v) => fmt(v, spec.unit))]); }
  else { head = [spec.x || '', ...spec.series]; body = spec.rows.map((r) => [r.label, ...r.values.map((v) => fmt(v, spec.unit))]); }
  return (
    <details className="ch-data">
      <summary>Voir les données</summary>
      <div className="md-table"><table><thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>{body.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
    </details>
  );
}

/** Bloc ```chart : voir lib/chartData.js pour la syntaxe. Ne lève jamais d'erreur : une saisie invalide affiche un message. */
export default function Chart({ source }) {
  const { spec, error } = useMemo(() => parseChart(source), [source]);
  if (error) {
    return <div className="blk-card blk-error" role="alert"><i className="bi bi-exclamation-triangle" aria-hidden="true" /><span><strong>Graphique invalide.</strong> {error}</span></div>;
  }
  const multi = spec.series && spec.series.length > 1;
  return (
    <figure className="ch" data-chart={spec.type}>
      {spec.title && <figcaption className="ch-title">{spec.title}</figcaption>}
      {spec.type === 'bar' && <Bars spec={spec} />}
      {spec.type === 'line' && <Lines spec={spec} />}
      {spec.type === 'area' && <Lines spec={spec} area />}
      {spec.type === 'pie' && <Pie spec={spec} />}
      {spec.type === 'donut' && <Pie spec={spec} donut />}
      {spec.type === 'scatter' && <Scatter spec={spec} />}
      {spec.type === 'heatmap' && <Heatmap spec={spec} />}
      {multi && (
        <ul className="ch-legend">{spec.series.map((s, i) => <li key={i}><span className="ch-sw" style={{ background: `var(--series-${(i % 8) + 1})` }} />{s}</li>)}</ul>
      )}
      <DataTable spec={spec} />
    </figure>
  );
}
