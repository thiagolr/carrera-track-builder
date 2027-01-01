import { adapterPorts, defaultSockets, usesPort } from "./equipment";
import { centerLength, dividerPeriod, type Divider } from "./dividers";
import { Device, isDevice } from "./Device";
import { stripeLength, type Stripes, type ShoulderEnd } from "./shoulders";
import { railOffset } from "./guardrails";
import React from "react";
import { edgeSide, type Part } from "./catalog";
import {
  branch,
  chicaneInset,
  fourWidth,
  fourSamples,
  eligible,
  origin,
  point,
  rad,
  hairpinLead,
  hairpinOffset,
  type Pose,
} from "./engine";
export function Rail({
  p,
  w,
  gap,
  dir = 1,
  elevated = false,
  selected = false,
  error = false,
  flip = false,
  missing = false,
  divert = false,
  addons = [],
  socketOrder = defaultSockets,
  onSocket,
  socketLabel,
  hitRadius = 14,
  guardrail,
  fittings = [],
  extensions = [],
  divider,
  stripes,
  selectedShoulder,
  shoulderEnds = [],
  shoulderOnly,
}: {
  p: Part;
  w: number;
  gap: number;
  dir?: number;
  elevated?: boolean;
  selected?: boolean;
  error?: boolean;
  flip?: boolean;
  missing?: boolean;
  divert?: boolean;
  addons?: Part[];
  socketOrder?: number[];
  onSocket?: (port: number) => void;
  socketLabel?: (port: number, name?: string) => string;
  hitRadius?: number;
  guardrail?: import("./engine").Step["guardrail"];
  fittings?: import("./guardrails").RailFitting[];
  extensions?: import("./guardrails").RailExtension[];
  divider?: Divider;
  stripes?: Stripes;
  selectedShoulder?: string;
  shoulderEnds?: ShoulderEnd[];
  shoulderOnly?: Part;
}) {
  const period = divider?.period ?? dividerPeriod;
  const dashLength = (period * 31) / dividerPeriod;
  const centerLine = {
    fill: "none",
    stroke: "#efeee8",
    strokeWidth: (3 * w) / 198,
    pathLength: (divider?.length ?? centerLength(p)) || undefined,
    strokeDasharray: dashLength + " " + (period - dashLength),
    strokeDashoffset: (divider?.offset ?? 0) % period,
  };
  if (p.exit === "four") {
    const edge = error
      ? "#ef4444"
      : selected
        ? "#258cff"
        : missing
          ? "#f59e0b"
          : "#667085";
    const l = p.l;
    const start = p.startOffset && point(origin, p, dir, p.startOffset / l);
    const marking = start && (
      <g
        data-start="four"
        transform={
          "translate(" +
          start.x +
          " " +
          start.y +
          ") rotate(" +
          start.a / rad +
          ")"
        }
      >
        {["CU 30352", "30370"].map((name, i) => (
          <g key={name} transform={"translate(0 " + (i - 0.5) * w + ")"}>
            <rect
              x={-170}
              y={-w / 2 + 3}
              width={340}
              height={w - 6}
              fill="none"
              stroke="#70e4ea"
              strokeWidth={5}
            />
            <rect x={-140} y={-21} width={280} height={42} fill="#133640" />
            <text
              fill="white"
              fontWeight="bold"
              fontSize={34}
              y={12}
              textAnchor="middle"
            >
              {name}
            </text>
          </g>
        ))}
        <path
          d={"M-110 " + -w + "v" + 2 * w}
          stroke="white"
          strokeWidth={14}
          strokeDasharray="14 14"
        />
        <path
          d={"M-96 " + -w + "v" + 2 * w}
          stroke="white"
          strokeWidth={14}
          strokeDasharray="14 14"
          strokeDashoffset={14}
        />
      </g>
    );
    const borders = addons.some((a) => a.id === "20603") && (
      <g data-shoulder="20603">
        {[-1, 1].flatMap((sign) =>
          [false, true].map((end) => {
            const path = (offset: number) =>
              [0, 1, 2, 3, 4]
                .map((k) => {
                  const t = end ? 1 - (k * 172.5) / l : (k * 172.5) / l;
                  const v = point(
                    origin,
                    p,
                    dir,
                    t,
                    sign * (fourWidth(p, t, w) + offset),
                  );
                  return v.x + "," + v.y;
                })
                .join(" ");
            return (
              <g key={sign + ":" + end} fill="none">
                <polyline
                  points={path(50)}
                  stroke="#676e76"
                  strokeWidth="100"
                />
                <polyline points={path(84)} stroke="#fff" strokeWidth="26" />
                <polyline
                  points={path(84)}
                  stroke="#d53942"
                  strokeDasharray="45 45"
                  strokeWidth="26"
                />
              </g>
            );
          }),
        )}
      </g>
    );
    if (p.fourPath) {
      const ts = fourSamples(p);
      const coords = (v: Pose) => v.x + "," + v.y;
      const side = (sign: number) =>
        ts.map((t) => point(origin, p, dir, t, sign * fourWidth(p, t, w)));
      const left = side(-1),
        right = side(1);
      let distance = 0;
      return (
        <g data-expansion="four">
          {borders}
          <polygon
            points={[...left, ...right.slice().reverse()].map(coords).join(" ")}
            fill={elevated ? "#465467" : "#25282d"}
            stroke={edge}
            strokeWidth={selected ? 10 : 5}
          />
          {p.fourPath.slice(0, -1).map((seg, i) => {
            distance += seg.l;
            const t = distance / l;
            return (
              <polyline
                key={i}
                points={[-1, 1]
                  .map((sign) =>
                    coords(point(origin, p, dir, t, sign * fourWidth(p, t, w))),
                  )
                  .join(" ")}
                stroke="#596069"
                strokeWidth={3}
              />
            );
          })}
          <polyline
            {...centerLine}
            points={ts.map((t) => coords(point(origin, p, dir, t))).join(" ")}
          />
          {[0, 1].map((lane) => (
            <g key={lane}>
              <polyline
                points={ts
                  .map((t) =>
                    coords(point(origin, p, dir, t, (lane - 0.5) * gap)),
                  )
                  .join(" ")}
                fill="none"
                stroke={divert ? "#aaa" : "#f8fafc"}
                strokeWidth={6}
              />
              <polyline
                points={branch(p, dir, gap, lane).map(coords).join(" ")}
                fill="none"
                stroke={divert ? "#60dafa" : "#aaa"}
                strokeWidth={6}
              />
            </g>
          ))}
          {marking}
        </g>
      );
    }
    return (
      <g data-expansion="four">
        {borders}
        <polygon
          points={`0,${-w / 2} 345,${-w} ${l - 345},${-w} ${l},${-w / 2} ${l},${w / 2} ${l - 345},${w} 345,${w} 0,${w / 2}`}
          fill={elevated ? "#465467" : "#25282d"}
          stroke={edge}
          strokeWidth={selected ? 10 : 5}
        />
        {Array.from({ length: l / 345 - 1 }, (_, k) => k + 1).map((i) => (
          <path
            key={i}
            d={"M" + i * 345 + " " + -w + "v" + 2 * w}
            stroke="#596069"
            strokeWidth={3}
          />
        ))}
        <path {...centerLine} d={"M0 0h" + l} />
        {[0, 1].map((lane) => (
          <g key={lane}>
            <path
              d={"M0 " + (lane - 0.5) * gap + "h" + l}
              stroke={divert ? "#aaa" : "#f8fafc"}
              strokeWidth={5}
            />
            <polyline
              points={branch(p, dir, gap, lane)
                .map((v) => v.x + "," + v.y)
                .join(" ")}
              fill="none"
              stroke={divert ? "#60dafa" : "#aaa"}
              strokeWidth={5}
            />
          </g>
        ))}
        {marking || (
          <text
            x={l / 2}
            y={16}
            textAnchor="middle"
            fill="white"
            fontSize={46}
            fontWeight="bold"
          >
            2 → 4 → 2
          </text>
        )}
      </g>
    );
  }
  const end = point(origin, p, dir);
  function path(o: number) {
    if (p.hairpin) {
      const x = hairpinLead,
        y = end.y;
      const inner = Math.abs(o) === gap / 2 ? hairpinOffset(0.5, o) : o;
      const r = p.r - dir * inner;
      return `M0 ${o} C${x / 3} ${o} ${(2 * x) / 3} ${inner} ${x} ${inner} A${r} ${r} 0 0 ${dir > 0 ? 1 : 0} ${x} ${y - inner} C${(2 * x) / 3} ${y - inner} ${x / 3} ${y - o} 0 ${y - o}`;
    }
    const r = p.r - dir * o,
      b = point(origin, p, dir, 1, o);
    if (p.turn)
      return (
        "M0 " +
        o +
        " H" +
        p.l +
        " A " +
        r +
        " " +
        r +
        " 0 0 " +
        (dir > 0 ? 1 : 0) +
        " " +
        b.x +
        " " +
        b.y
      );
    return (
      "M0 " +
      o +
      (p.r ? " A " + r + " " + r + " 0 0 " + (dir > 0 ? 1 : 0) + " " : " L ") +
      b.x +
      " " +
      b.y
    );
  }
  const k = w / 198;
  const adapter = p.id === "30360";
  const sockets = adapter ? addons.filter((a) => usesPort(a.id)) : [];
  const labels = [
    ...sockets,
    ...addons.filter((a) => !a.edge && !sockets.includes(a)),
  ];
  const portX = (i: number) => p.l * (i % 2 ? 0.75 : 0.25);
  const side = (i: number) => (i < 2 ? -1 : 1);
  const portY = (i: number) =>
    side(i) *
    (145 +
      (addons.some((a) => a.edge && edgeSide(a, dir) === side(i)) ? 100 : 0));
  const stroke = (
    o: number,
    color: string,
    size: number,
    dash?: string,
    offset?: number,
  ) => (
    <path
      d={path(o)}
      stroke={color}
      fill="none"
      strokeWidth={size * k}
      strokeDasharray={dash}
      strokeDashoffset={offset}
    />
  );
  const taper =
    p.fixed === "chicane"
      ? Array.from({ length: 37 }, (_, i) =>
          [(p.l * i) / 36, dir * (w / 2 - chicaneInset(i / 36, gap))].join(","),
        ).join(" ")
      : "";
  function shoulder(side: number, part?: Part) {
    const stripe = stripes?.[side];
    const dash = stripe?.dash ?? stripeLength;
    const active = !!part && part.id === selectedShoulder;
    const center = side * ((p.exit === "pit" ? w : w / 2) + 50);
    return (
      <g key={side} data-shoulder={part?.id}>
        {part && <title>{part.name + " · #" + part.id}</title>}
        {/* Schematic taper only. End-piece dimensions are unverified. */}
        {shoulderEnds
          .filter((e) => e.side === side)
          .map(({ at: shoulderEnd }) => (
            <g
              key={shoulderEnd}
              transform={transform(shoulderEnd === "start" ? origin : end)}
            >
              <g
                transform={`scale(${shoulderEnd === "start" ? -1 : 1} ${side})`}
              >
                <path
                  d="M0 99H170Q165 132 106 166Q51 199 0 199Z"
                  fill="#292a2c"
                  stroke="#101113"
                  strokeWidth="2"
                />
                <path
                  d="M0 185Q51 185 103 152Q141 128 155 104"
                  fill="none"
                  stroke="#f6f3eb"
                  strokeWidth="24"
                />
                <path
                  d="M0 185Q51 185 103 152Q141 128 155 104"
                  fill="none"
                  stroke="#db252e"
                  strokeWidth="24"
                  strokeDasharray={dash}
                  strokeDashoffset={
                    shoulderEnd === "start"
                      ? dash
                      : (stripe?.offset ?? 0) + (stripe?.length ?? 0)
                  }
                />
              </g>
            </g>
          ))}
        {taper && (
          <polygon
            points={taper + " " + p.l + "," + center + " 0," + center}
            fill={active ? "#195eb5" : "#292a2c"}
          />
        )}
        {stroke(center, active ? "#1575ff" : "#101113", 100)}
        {stroke(center, active ? "#195eb5" : "#292a2c", active ? 88 : 96)}
        {stroke(center + side * 36, "#f6f3eb", 24)}
        {stroke(
          center + side * 36,
          "#db252e",
          24,
          String(dash),
          stripe?.offset,
        )}
        {part &&
          [origin, end].map((pose, index) => (
            <g key={index} transform={transform(pose)} pointerEvents="none">
              <path
                d={`M0 ${center - 50}v100`}
                stroke="#090a0b"
                strokeWidth={1.6}
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={`M${index ? -4 : 4} ${center - 48}v96`}
                stroke="#ffffff"
                opacity={0.24}
                strokeWidth={0.85}
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}
      </g>
    );
  }
  if (shoulderOnly) return shoulder(edgeSide(shoulderOnly, dir), shoulderOnly);
  return (
    <g>
      {p.hairpin && [-1, 1].map((side) => shoulder(side))}
      {p.hairpin &&
        Array.from({ length: 7 }, (_, i) => {
          const pos = point(origin, p, dir, 0.5 + (i - 3) / 40, dir * 171);
          return (
            <circle
              key={i}
              cx={pos.x}
              cy={pos.y}
              r={12}
              fill="#f9fafb"
              stroke="#cf3542"
              strokeWidth={4}
            />
          );
        })}
      {elevated && stroke(0, "#087d93", 232)}
      {taper ? (
        <polygon
          points={
            taper + " " + p.l + "," + (-dir * w) / 2 + " 0," + (-dir * w) / 2
          }
          stroke={selected ? "#1575ff" : error ? "#fb313d" : "#101113"}
          strokeWidth={selected || error ? 12 : 3}
          fill={error ? "#743244" : selected ? "#334b68" : "#242527"}
        />
      ) : (
        <>
          {stroke(
            0,
            selected ? "#1575ff" : error ? "#fb313d" : "#101113",
            selected || error ? 216 : 199,
          )}
          {stroke(0, error ? "#743244" : selected ? "#334b68" : "#242527", 195)}
        </>
      )}
      {p.banked && stroke(-dir * 84, "#e39a38", 12, "13 8")}
      {addons.filter((a) => a.edge).map((a) => shoulder(edgeSide(a, dir), a))}
      {!taper && <path {...centerLine} d={path(0)} />}
      {!p.fixed &&
        [-1, 1].map((i) => (
          <g key={i}>
            {stroke((i * gap) / 2, "#101113", 16)}
            {stroke((i * gap) / 2, "#929497", 13)}
            {stroke((i * gap) / 2, "#dededb", 10)}
            {stroke((i * gap) / 2, "#070809", 5)}
          </g>
        ))}
      {p.hairpin &&
        [0.25, 5 / 12, 7 / 12, 0.75].map((t) => (
          <path
            key={t}
            transform={transform(point(origin, p, dir, t))}
            d="M0 -199V199"
            stroke="#141922"
            strokeWidth={2}
          />
        ))}
      {p.exit === "pit" && (
        <g>
          <rect y={-198} width={p.l} height={102} fill="#242527" />
          <path d={"M0 -191H" + p.l} stroke="#f6f8fc" strokeWidth="5" />
          <path
            d={"M345 -99h" + (p.l - 690)}
            stroke="#ef474d"
            strokeDasharray="25 12"
            strokeWidth="12"
          />
          <text
            x={p.l / 2}
            y={-109}
            fill="white"
            textAnchor="middle"
            fontSize={23}
            fontWeight={800}
          >
            PIT LANE
          </text>
        </g>
      )}
      {(p.exit || p.fixed) &&
        [0, 1]
          .filter((l) => p.fixed || eligible(p, l))
          .map((l) => {
            const d = branch(p, dir, gap, l)
              .map((v, i) => (i ? "L" : "M") + v.x + " " + v.y)
              .join(" ");
            return (
              <g key={l} fill="none">
                <path d={d} stroke="#141820" strokeWidth={16} />
                <path
                  d={d}
                  stroke={divert ? "#20e3bf" : "#d4d5d3"}
                  strokeWidth={11}
                />
                <path d={d} stroke="#15202c" strokeWidth={4} />
              </g>
            );
          })}
      {p.group && (
        <g>
          <path d="M36 -17 L68 0 36 17Z" fill="#fff" />
          {Array.from(
            { length: Math.floor(p.l / 345) - (p.turn ? 0 : 1) },
            (_, i) => (
              <path
                key={i}
                d={"M" + 345 * (i + 1) + " -99v198"}
                stroke="#191d24"
                strokeWidth={3}
              />
            ),
          )}
        </g>
      )}
      {p.id === "30344" && p.l === 690 && (
        <line
          x1={345}
          x2={345}
          y1={-w / 2}
          y2={w / 2}
          stroke="#eee"
          strokeWidth={3}
        />
      )}
      {(p.id === "30352" || p.id === "30370") && (
        <g data-timing={p.id} transform="translate(34 0)" pointerEvents="none">
          <Start w={w} />
        </g>
      )}
      {p.tag && (
        <g>
          <rect x={85} y={-26} width={175} height={52} rx={8} fill="#10161f" />
          <text
            transform={flip ? "rotate(180 172 0)" : undefined}
            x={172}
            y={14}
            textAnchor="middle"
            fill="white"
            fontSize={40}
            fontWeight={800}
          >
            {p.tag}
          </text>
        </g>
      )}
      {adapter &&
        Array.from({ length: adapterPorts }, (_, slot) => {
          const i = socketOrder[slot];
          const label = socketLabel?.(i, sockets[slot]?.name);
          return (
            <g
              key={i}
              transform={`translate(${portX(i)} 0)`}
              role={onSocket ? "button" : undefined}
              tabIndex={onSocket ? 0 : undefined}
              aria-label={label}
              data-port={i}
              style={onSocket ? { cursor: "pointer" } : undefined}
              onPointerDown={onSocket ? (e) => e.stopPropagation() : undefined}
              onClick={
                onSocket
                  ? (e) => {
                      e.stopPropagation();
                      onSocket(i);
                    }
                  : undefined
              }
              onKeyDown={
                onSocket
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.stopPropagation();
                        onSocket(i);
                      }
                    }
                  : undefined
              }
              data-socket={sockets[slot] ? "used" : "free"}
            >
              {label && <title>{label}</title>}
              {sockets[slot] && (
                <line
                  y1={side(i) * 94}
                  y2={portY(i)}
                  stroke="#ffc466"
                  strokeWidth={8}
                />
              )}
              <circle
                cy={side(i) * 94}
                r={14}
                stroke="#101824"
                strokeWidth={5}
                fill={sockets[slot] ? "#ffc466" : "#48f3c6"}
              />
              {!sockets[slot] && (
                <path
                  transform={`translate(0 ${side(i) * 94})`}
                  d="M-8 0H8M0 -8V8"
                  stroke="#101824"
                  strokeWidth={4}
                />
              )}
              {onSocket && (
                <circle cy={side(i) * 94} r={hitRadius} fill="transparent" />
              )}
            </g>
          );
        })}
      {labels.map((a, i) => (
        <g
          key={i}
          pointerEvents={
            i < sockets.length ? (onSocket ? "all" : "none") : undefined
          }
          style={
            i < sockets.length && onSocket ? { cursor: "grab" } : undefined
          }
          onClick={
            i < sockets.length && onSocket
              ? (e) => {
                  e.stopPropagation();
                  onSocket(socketOrder[i]);
                }
              : undefined
          }
          data-device-port={i < sockets.length ? socketOrder[i] : undefined}
          transform={
            i < sockets.length
              ? `translate(${portX(socketOrder[i])} ${portY(socketOrder[i])})`
              : "translate(" +
                (p.l * ((i % 2) + 1)) /
                  (Math.min(2, labels.length - 2 * Math.floor(i / 2)) + 1) +
                " " +
                ((p.exit ? -219 : adapter ? -210 : -122) -
                  48 * Math.floor(i / 2) -
                  (addons.some((a) => a.edge && edgeSide(a, dir) === -1)
                    ? 100
                    : 0)) +
                ")"
          }
        >
          <title>{a.name}</title>
          {i < sockets.length && onSocket && (
            <rect x={-54} y={-29} width={108} height={58} fill="transparent" />
          )}
          {isDevice(a.id) ? (
            <g
              transform={
                flip
                  ? "rotate(180) translate(-40 -24) scale(.8)"
                  : "translate(-40 -24) scale(.8)"
              }
            >
              <Device id={a.id} />
            </g>
          ) : (
            <>
              {" "}
              <rect
                x={-55}
                y={-22}
                width={110}
                height={44}
                rx={8}
                fill="#162338"
                stroke="#3bd5be"
                strokeWidth={4}
              />
              <text
                transform={flip ? "rotate(180)" : undefined}
                y={10}
                fill="white"
                fontWeight={800}
                textAnchor="middle"
                fontSize={27}
              >
                {a.tag}
              </text>
            </>
          )}
        </g>
      ))}
      <path d={"M0 " + -w / 2 + "v" + w} stroke="#15191e" strokeWidth={3 * k} />
      {(guardrail || extensions.length > 0) &&
        [-1, 1].map((side) => {
          const tails = extensions.filter((e) => e.side === side);
          if (
            !tails.length &&
            guardrail !== "both" &&
            guardrail !== (side < 0 ? "left" : "right")
          )
            return null;
          const offset = railOffset(p, w, dir, addons, side) + side * 6 * k;
          const railPath = tails.length
            ? tails
                .map((e) => `M${e.from * p.l} ${offset}H${e.to * p.l}`)
                .join(" ")
            : path(offset);
          return (
            <g
              key={side}
              data-guardrail={side}
              data-extension={tails.length || undefined}
              pointerEvents="none"
              fill="none"
            >
              <path d={railPath} stroke="#263342" strokeWidth={14 * k} />
              <path d={railPath} stroke="#ffb526" strokeWidth={9 * k} />
              <path
                d={railPath}
                stroke="#fff4ce"
                strokeWidth={4 * k}
                strokeDasharray="18 18"
              />
              {fittings
                .filter((f) => f.side === side && f.kind === "support")
                .map(({ fraction }, i) => (
                  <g key={i} data-fitting="support">
                    {["#142a36", "#66f5ac"].map((color, layer) => (
                      <path
                        key={color}
                        d={path(offset)}
                        pathLength={1000}
                        fill="none"
                        stroke={color}
                        strokeWidth={(layer ? 28 : 36) * k}
                        strokeDasharray={layer ? "38 2000" : "54 2000"}
                        strokeDashoffset={
                          -Math.max(0, Math.min(946, fraction * 1000 - 27)) -
                          layer * 8
                        }
                      />
                    ))}
                  </g>
                ))}
              {fittings
                .filter((f) => f.side === side && f.kind !== "support")
                .map(({ fraction, kind }, i) => (
                  <g key={i} data-fitting={kind}>
                    {["#152238", kind === "cap" ? "#ff5840" : "#44e3ff"].map(
                      (color, layer) => (
                        <path
                          key={color}
                          d={path(offset)}
                          pathLength={1000}
                          fill="none"
                          stroke={color}
                          strokeWidth={(layer ? 19 : 27) * k}
                          strokeLinecap="round"
                          strokeDasharray="0.1 2000"
                          strokeDashoffset={-fraction * 999.8}
                        />
                      ),
                    )}
                  </g>
                ))}
            </g>
          );
        })}
      {missing && (
        <circle
          cx={p.hairpin ? hairpinLead + p.r : end.x / 2}
          cy={end.y / 2}
          r={7 * k}
          fill="#ffbf49"
        />
      )}
    </g>
  );
}
export function Thumb({
  p,
  w,
  gap,
  shoulderOnly,
}: {
  shoulderOnly?: Part;
  p: Part;
  w: number;
  gap: number;
}) {
  if (p.hairpin)
    return (
      <svg width="100%" height="65" viewBox="-30 -225 820 1045">
        <Rail p={p} w={w} gap={gap} />
      </svg>
    );
  const offset = shoulderOnly
    ? edgeSide(shoulderOnly, 1) * ((p.exit === "pit" ? w : w / 2) + 50)
    : 0;
  const e = point(origin, p, p.turn ?? 1, 0.5, offset);
  const size = Math.max(w * 1.7, p.l + (p.r - offset) * p.angle * rad);
  return (
    <svg
      width="100%"
      height="65"
      viewBox={[-size * 0.8, -size * 0.52, size * 1.6, size * 1.04].join(" ")}
    >
      <g
        transform={
          "rotate(" +
          (p.group ? (p.turn ? -p.turn * 14 : -10) : -24 - p.angle / 2) +
          ") translate(" +
          -e.x +
          " " +
          -e.y +
          ")"
        }
      >
        <Rail
          p={p}
          w={w}
          gap={gap}
          shoulderOnly={shoulderOnly}
          dir={p.turn ?? 1}
        />
      </g>
    </svg>
  );
}
export function transform(at: Pose) {
  return "translate(" + at.x + " " + at.y + ") rotate(" + at.a / rad + ")";
}
export function Start({ w }: { w: number }) {
  return (
    <g transform={"scale(" + w / 198 + ")"}>
      {Array.from({ length: 24 }, (_, i) => (
        <rect
          key={i}
          x={(i % 2) * 15}
          y={-90 + 15 * Math.floor(i / 2)}
          width={15.2}
          height={15.2}
          fill={(i + Math.floor(i / 2)) % 2 ? "white" : "#18191b"}
        />
      ))}
    </g>
  );
}
