/**
 * The DistriLux power grid at night (visual v2 sign-in): poles, sagging
 * cables, and a perspective floor, drawn once as a decorative SVG. Only two
 * cable pulses move (`stroke-dashoffset`), within the motion budget.
 */
const HORIZON_Y = 520;
const VANISH_X = 800;
const POLES = [150, 560, 1040, 1450] as const;
const PHASES = [-40, 0, 40] as const;

function poleTop(index: number): number {
  return 150 + (index % 2) * 22;
}

function cablePath(offset: number, phase: number): string {
  const anchors = [-150, ...POLES, 1750];
  let d = "";
  for (let i = 0; i < anchors.length - 1; i += 1) {
    const x1 = (anchors[i] ?? 0) + offset;
    const x2 = (anchors[i + 1] ?? 0) + offset;
    const y1 = poleTop(i + 3) - 12;
    const y2 = poleTop(i) - 12;
    const midX = (x1 + x2) / 2;
    const midY = Math.max(y1, y2) + 70 + phase * 8;
    d += `${i === 0 ? `M${x1} ${y1}` : ""} Q${midX} ${midY} ${x2} ${y2}`;
  }
  return d;
}

const CABLES = PHASES.map((offset, phase) => cablePath(offset, phase));
const FLOOR_RAYS = Array.from({ length: 19 }, (_, k) => {
  const i = k - 9;
  return `M${VANISH_X + i * 18} ${HORIZON_Y} L${VANISH_X + i * 190} 900`;
});
const FLOOR_ROWS = Array.from(
  { length: 6 },
  (_, j) => HORIZON_Y + ((j + 1) / 6) ** 1.8 * (900 - HORIZON_Y),
);

export function PowerGridScene() {
  return (
    <div
      aria-hidden="true"
      data-power-grid=""
      className="pointer-events-none absolute inset-0"
    >
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        {POLES.map((x, i) => (
          <g key={x}>
            <line
              className="ds-grid-pole"
              x1={x}
              y1={poleTop(i) - 10}
              x2={x}
              y2={HORIZON_Y}
            />
            <line
              className="ds-grid-pole"
              x1={x - 46}
              y1={poleTop(i)}
              x2={x + 46}
              y2={poleTop(i)}
            />
            {[-40, 0, 40].map((dx) => (
              <rect
                key={dx}
                className="ds-grid-insulator"
                x={x + dx - 3}
                y={poleTop(i) - 12}
                width={6}
                height={12}
                rx={2}
              />
            ))}
          </g>
        ))}
        {CABLES.map((d, i) => (
          <path
            key={d}
            d={d}
            className={
              i === 1 ? "ds-grid-cable ds-grid-cable-main" : "ds-grid-cable"
            }
          />
        ))}
        {FLOOR_RAYS.map((d) => (
          <path key={d} d={d} className="ds-grid-floor" />
        ))}
        {FLOOR_ROWS.map((y) => (
          <line
            key={y}
            className="ds-grid-floor"
            x1={0}
            y1={y}
            x2={1600}
            y2={y}
          />
        ))}
        <path
          d={CABLES[1]}
          pathLength={100}
          className="ds-grid-pulse ds-grid-pulse-gold"
        />
        <path
          d={CABLES[0]}
          pathLength={100}
          className="ds-grid-pulse ds-grid-pulse-blue"
        />
        <path
          d={CABLES[2]}
          pathLength={100}
          className="ds-grid-pulse ds-grid-pulse-gold ds-grid-pulse-late"
        />
        <path
          d={FLOOR_RAYS[5]}
          pathLength={100}
          className="ds-grid-streak ds-grid-pulse-gold"
        />
        <path
          d={FLOOR_RAYS[14]}
          pathLength={100}
          className="ds-grid-streak ds-grid-pulse-blue ds-grid-streak-late"
        />
      </svg>
      <div className="ds-grid-horizon" />
      <div className="ds-grid-vignette" />
    </div>
  );
}
