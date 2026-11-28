import type { Chart } from '../content/schema';

const COLORS = ['#1C7ED6', '#F08C00', '#2F9E44', '#AE3EC9'];

/** Simple SVG bar/line chart for IELTS Writing Task 1. */
export function ChartView({ chart }: { chart: Chart }) {
  const W = 340, H = 220, padL = 34, padB = 46, padT = 10;
  const max = Math.max(...chart.series.flatMap((s) => s.values));
  // "nice" axis: 4 steps of 1/2/2.5/5 × 10^n covering the max
  const raw = max / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((st) => st * 4 >= max) ?? 10 * mag;
  const top = step * 4 || 10;
  const plotW = W - padL - 8, plotH = H - padB - padT;
  const y = (v: number) => padT + plotH - (v / top) * plotH;
  const groupW = plotW / chart.labels.length;
  const barW = Math.min(22, (groupW - 10) / chart.series.length);
  const ticks = Array.from({ length: 5 }, (_, i) => +(step * i).toFixed(2));
  return (
    <figure className="rounded-2xl border-2 border-line bg-white p-3">
      <figcaption className="mb-1 text-center text-sm font-black">{chart.title}{chart.unit ? ` (${chart.unit})` : ''}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={chart.title}>
        {ticks.map((tk) => (
          <g key={tk}>
            <line x1={padL} x2={W - 8} y1={y(tk)} y2={y(tk)} stroke="#E3E7DF" />
            <text x={padL - 4} y={y(tk) + 4} fontSize="10" textAnchor="end" fill="#5B6B60">{tk}</text>
          </g>
        ))}
        {chart.labels.map((label, li) => {
          const gx = padL + li * groupW;
          return (
            <g key={label}>
              {chart.type === 'bar' &&
                chart.series.map((s, si) => {
                  const x = gx + (groupW - barW * chart.series.length) / 2 + si * barW;
                  return (
                    <g key={s.name}>
                      <rect x={x} y={y(s.values[li])} width={barW - 2} height={padT + plotH - y(s.values[li])} rx="3" fill={COLORS[si]} />
                      <text x={x + (barW - 2) / 2} y={y(s.values[li]) - 3} fontSize="9" textAnchor="middle" fill="#1E2A22" fontWeight="700">{s.values[li]}</text>
                    </g>
                  );
                })}
              {label.split(' ').reduce<string[]>((lines, w) => {
                const last = lines[lines.length - 1];
                if (last && (last + ' ' + w).length <= 11) lines[lines.length - 1] = `${last} ${w}`;
                else lines.push(w);
                return lines;
              }, []).map((ln, i) => (
                <text key={i} x={gx + groupW / 2} y={H - padB + 14 + i * 11} fontSize="10" textAnchor="middle" fill="#1E2A22" fontWeight="700">{ln}</text>
              ))}
            </g>
          );
        })}
        {chart.type === 'line' &&
          chart.series.map((s, si) => (
            <g key={s.name}>
              <polyline fill="none" stroke={COLORS[si]} strokeWidth="3" strokeLinejoin="round"
                points={s.values.map((v, i) => `${padL + i * groupW + groupW / 2},${y(v)}`).join(' ')} />
              {s.values.map((v, i) => (
                <circle key={i} cx={padL + i * groupW + groupW / 2} cy={y(v)} r="3.5" fill="#fff" stroke={COLORS[si]} strokeWidth="2" />
              ))}
              <text x={padL + (s.values.length - 1) * groupW + groupW / 2} y={y(s.values[s.values.length - 1]) - 7} fontSize="9" textAnchor="middle" fill={COLORS[si]} fontWeight="800">
                {s.values[s.values.length - 1]}
              </text>
            </g>
          ))}
      </svg>
      <div className="mt-1 flex flex-wrap justify-center gap-3 text-xs font-bold">
        {chart.series.map((s, i) => (
          <span key={s.name} className="flex items-center gap-1"><span className="h-3 w-3 rounded-sm" style={{ background: COLORS[i] }} />{s.name}</span>
        ))}
      </div>
    </figure>
  );
}
