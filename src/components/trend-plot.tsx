'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { niceScale } from '@/lib/format';

export type PlotPoint = {
  day: string;
  label: string;
  value: number;
  recorded: boolean;
};

type ActiveState = {
  index: number;
  announce: boolean;
};

const PLOT_HEIGHT = 148;
const PAD_TOP = 8;
const PAD_BOT = 2;
const INNER_HEIGHT = PLOT_HEIGHT - PAD_TOP - PAD_BOT;
const BASE_Y = PAD_TOP + INNER_HEIGHT;

function barPath(x: number, y: number, w: number, h: number): string {
  const r = Math.min(4, w / 2, h);
  const bottom = y + h;
  return `M ${x} ${bottom} V ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} V ${bottom} Z`;
}

export function TrendPlot({
  points,
  variant,
  maxY,
  summary,
}: {
  points: PlotPoint[];
  variant: 'columns' | 'line';
  maxY: number;
  summary: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(440);
  const [active, setActive] = useState<ActiveState | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const next = Math.round(el.clientWidth);
      if (next > 0) setWidth(next);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { max: scaleMax, ticks } = niceScale(maxY);
  const n = points.length;
  const slotW = n > 0 ? width / n : width;
  const barW = Math.min(24, Math.max(1.5, slotW - 2));

  const yOf = (v: number) => (scaleMax > 0 ? BASE_Y - (v / scaleMax) * INNER_HEIGHT : BASE_Y);

  const recordedIndices = points.reduce<number[]>((acc, p, i) => {
    if (p.recorded) acc.push(i);
    return acc;
  }, []);
  const firstRecorded = recordedIndices[0] ?? 0;
  const lastRecorded = recordedIndices[recordedIndices.length - 1] ?? Math.max(0, n - 1);

  const handleKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    if (recordedIndices.length === 0) return;
    const current = active?.index;
    const pos = current != null ? recordedIndices.indexOf(current) : -1;

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const nextPos = pos === -1 ? recordedIndices.length - 1 : Math.min(recordedIndices.length - 1, pos + 1);
      setActive({ index: recordedIndices[nextPos], announce: true });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prevPos = pos === -1 ? recordedIndices.length - 1 : Math.max(0, pos - 1);
      setActive({ index: recordedIndices[prevPos], announce: true });
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActive({ index: firstRecorded, announce: true });
    } else if (e.key === 'End') {
      e.preventDefault();
      setActive({ index: lastRecorded, announce: true });
    } else if (e.key === 'Escape') {
      setActive(null);
    }
  };

  // Line & area geometry for `variant === 'line'`
  const lineCoords = recordedIndices.map((i) => ({
    i,
    x: (i + 0.5) * slotW,
    y: yOf(points[i].value),
  }));
  const hasTodayInLine = lineCoords.length > 0 && lineCoords[lineCoords.length - 1].i === n - 1;
  const solidCoords = hasTodayInLine && lineCoords.length >= 2 ? lineCoords.slice(0, -1) : lineCoords;
  const solidLinePath =
    solidCoords.length >= 2
      ? solidCoords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ')
      : '';
  const areaPath =
    lineCoords.length >= 2
      ? `M ${lineCoords[0].x} ${BASE_Y} ${lineCoords.map((c) => `L ${c.x} ${c.y}`).join(' ')} L ${lineCoords[lineCoords.length - 1].x} ${BASE_Y} Z`
      : '';
  const todaySegment =
    hasTodayInLine && lineCoords.length >= 2
      ? { from: lineCoords[lineCoords.length - 2], to: lineCoords[lineCoords.length - 1] }
      : null;

  const activePoint = active && points[active.index]?.recorded ? points[active.index] : null;
  const activeIsToday = active?.index === n - 1;
  const activePct = active && n > 0 ? ((active.index + 0.5) / n) * 100 : 50;

  const firstLabel = points[0]?.label ?? '';
  const midLabel = points[Math.floor((n - 1) / 2)]?.label ?? '';
  const lastLabel = points[n - 1]?.label ?? '';

  return (
    <div className="mt-4">
      <div className="flex items-stretch">
        {/* Y-axis whole-number labels */}
        <div
          aria-hidden="true"
          className="num relative shrink-0 pr-2 text-right text-[11px] leading-none text-muted select-none"
          style={{ height: PLOT_HEIGHT }}
        >
          <span className="invisible block">{ticks[ticks.length - 1].toLocaleString('en-IN')}</span>
          {ticks.map((t) => (
            <span key={t} className="absolute right-2 -translate-y-1/2 whitespace-nowrap" style={{ top: yOf(t) }}>
              {t.toLocaleString('en-IN')}
            </span>
          ))}
        </div>

        {/* SVG plot + X-axis */}
        <div className="min-w-0 flex-1">
          <div ref={wrapRef} className="relative" style={{ height: PLOT_HEIGHT }}>
            {activePoint && active ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-md border border-line bg-surface px-2.5 py-1 text-[12px] shadow-pop"
                style={
                  activePct < 20
                    ? { left: 0 }
                    : activePct > 80
                      ? { right: 0 }
                      : { left: `${activePct}%`, transform: 'translateX(-50%)' }
                }
              >
                <span className="text-muted">
                  {activePoint.label}
                  {activeIsToday ? ' (Today so far)' : ''}
                </span>
                <span className="num ml-2 font-semibold text-ink">{activePoint.value.toLocaleString('en-IN')}</span>
              </div>
            ) : null}

            <svg
              tabIndex={0}
              role="img"
              aria-label={summary}
              viewBox={`0 0 ${width} ${PLOT_HEIGHT}`}
              className="block h-full w-full cursor-crosshair rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              onKeyDown={handleKeyDown}
              onFocus={() => {
                if (recordedIndices.length > 0 && !active) {
                  setActive({ index: lastRecorded, announce: true });
                }
              }}
              onBlur={() => setActive(null)}
              onPointerLeave={() => setActive(null)}
            >
              <title>{summary}</title>

              {/* Recessive horizontal gridlines and baseline */}
              {ticks.map((t) => {
                const y = yOf(t);
                return (
                  <line
                    key={t}
                    x1={0}
                    y1={y}
                    x2={width}
                    y2={y}
                    stroke={t === 0 ? 'var(--line-strong)' : 'var(--line)'}
                    strokeWidth={1}
                    strokeDasharray={t === 0 ? undefined : '3 3'}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}

              {/* Selected day guide */}
              {activePoint && active ? (
                variant === 'columns' ? (
                  <rect
                    x={active.index * slotW}
                    y={PAD_TOP}
                    width={slotW}
                    height={INNER_HEIGHT}
                    fill="var(--ink)"
                    fillOpacity={0.04}
                  />
                ) : (
                  <line
                    x1={(active.index + 0.5) * slotW}
                    y1={PAD_TOP}
                    x2={(active.index + 0.5) * slotW}
                    y2={BASE_Y}
                    stroke="var(--line-strong)"
                    strokeWidth={1}
                    strokeDasharray="2 2"
                    vectorEffect="non-scaling-stroke"
                  />
                )
              ) : null}

              {/* Series */}
              {variant === 'columns' ? (
                points.map((p, i) => {
                  if (!p.recorded || p.value <= 0 || scaleMax <= 0) return null;
                  const rawH = (p.value / scaleMax) * INNER_HEIGHT;
                  const h = Math.max(2, rawH);
                  const x = i * slotW + (slotW - barW) / 2;
                  const y = BASE_Y - h;
                  const isToday = i === n - 1;
                  const isActive = active?.index === i;
                  const opacity = isToday ? (isActive ? 0.65 : 0.42) : isActive ? 1 : 0.88;
                  return (
                    <path
                      key={p.day}
                      d={barPath(x, y, barW, h)}
                      fill="var(--chart)"
                      fillOpacity={opacity}
                    />
                  );
                })
              ) : (
                <>
                  {areaPath ? <path d={areaPath} fill="var(--chart)" fillOpacity={0.12} /> : null}
                  {solidLinePath ? (
                    <path
                      d={solidLinePath}
                      fill="none"
                      stroke="var(--chart)"
                      strokeWidth={2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  ) : null}
                  {todaySegment ? (
                    <line
                      x1={todaySegment.from.x}
                      y1={todaySegment.from.y}
                      x2={todaySegment.to.x}
                      y2={todaySegment.to.y}
                      stroke="var(--chart)"
                      strokeWidth={2}
                      strokeOpacity={0.5}
                      strokeDasharray="3 3"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  ) : null}
                  {solidCoords.length === 1 && hasTodayInLine ? (
                    <circle cx={solidCoords[0].x} cy={solidCoords[0].y} r={3} fill="var(--chart)" />
                  ) : null}
                  {lineCoords.length === 1 ? (
                    <circle
                      cx={lineCoords[0].x}
                      cy={lineCoords[0].y}
                      r={3.5}
                      fill={hasTodayInLine ? 'var(--surface)' : 'var(--chart)'}
                      stroke="var(--chart)"
                      strokeWidth={2}
                    />
                  ) : hasTodayInLine && lineCoords.length > 1 ? (
                    <circle
                      cx={lineCoords[lineCoords.length - 1].x}
                      cy={lineCoords[lineCoords.length - 1].y}
                      r={3}
                      fill="var(--surface)"
                      stroke="var(--chart)"
                      strokeOpacity={0.65}
                      strokeWidth={2}
                    />
                  ) : null}
                  {activePoint && active ? (
                    <circle
                      cx={(active.index + 0.5) * slotW}
                      cy={yOf(activePoint.value)}
                      r={4}
                      fill="var(--chart)"
                      stroke="var(--surface)"
                      strokeWidth={2}
                    />
                  ) : null}
                </>
              )}

              {/* Full-column-height hit targets */}
              {points.map((p, i) => {
                if (!p.recorded) return null;
                return (
                  <rect
                    key={`hit-${p.day}`}
                    x={i * slotW}
                    y={0}
                    width={slotW}
                    height={PLOT_HEIGHT}
                    fill="transparent"
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'touch') setActive({ index: i, announce: false });
                    }}
                    onClick={() => {
                      setActive((cur) => (cur?.index === i ? null : { index: i, announce: true }));
                    }}
                  />
                );
              })}
            </svg>
          </div>

          {/* X-axis: first, middle and last date only */}
          {n > 0 ? (
            <div aria-hidden="true" className="num mt-1.5 flex items-center justify-between text-[11px] leading-none text-muted select-none">
              <span>{firstLabel}</span>
              {n >= 3 ? <span>{midLabel}</span> : null}
              {n >= 2 ? <span>{lastLabel}</span> : null}
            </div>
          ) : null}
        </div>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {activePoint && active?.announce
          ? `${activePoint.label}${activeIsToday ? ' (Today so far)' : ''}: ${activePoint.value.toLocaleString('en-IN')}`
          : ''}
      </p>
    </div>
  );
}
