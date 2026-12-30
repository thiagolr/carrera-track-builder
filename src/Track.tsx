import React from "react";
import { edgeSide, type Part } from "./catalog";
import {
  branch,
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
}) {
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
  const labels = addons.filter((a) => !a.edge);
  const stroke = (o: number, color: string, size: number, dash?: string) => (
    <path
      d={path(o)}
      stroke={color}
      fill="none"
      strokeWidth={size * k}
      strokeDasharray={dash}
    />
  );
  return (
    <g>
      {p.hairpin &&
        [-1, 1].map((side) => (
          <g key={side}>
            {stroke(side * 149, "#525b65", 100)}
            {stroke(side * 189, "#fff", 19)}
            {stroke(side * 189, "#d52937", 19, "38 38")}
          </g>
        ))}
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
      {stroke(
        0,
        selected ? "#1575ff" : error ? "#fb313d" : "#202733",
        selected || error ? 216 : 199,
      )}
      {stroke(0, error ? "#743244" : selected ? "#334b68" : "#343941", 195)}
      {addons
        .filter((a) => a.edge)
        .map((a) => {
          const side = edgeSide(a, dir);
          const center = side * ((p.exit === "pit" ? w : w / 2) + 50);
          return (
            <g key={a.id}>
              {stroke(center, "#515a66", 100)}
              {stroke(center + side * 39, "#fff", 19)}
              {stroke(center + side * 39, "#d52937", 19, "38 38")}
            </g>
          );
        })}
      {[-1, 1].map((i) => (
        <g key={i}>
          {stroke(i * 91 * k, "#e4e5e7", p.r ? 13 : 3)}
          {p.r
            ? stroke(i * 91 * k, "#e8333c", 13, 36 * k + " " + 36 * k)
            : null}
          {!p.fixed && (
            <>
              {stroke((i * gap) / 2, "#191e25", 19)}
              {stroke((i * gap) / 2, "#b1b6bb", 12)}
              {stroke((i * gap) / 2, "#171c21", 5)}
            </>
          )}
        </g>
      ))}
      {stroke(0, "#fbfbfb", 3.3, 28 * k + " " + 25 * k)}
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
          <rect y={-198} width={p.l} height={102} fill="#343941" />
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
                <path d={d} stroke="#141820" strokeWidth={20} />
                <path
                  d={d}
                  stroke={p.fixed ? "#b1b6bb" : divert ? "#20e3bf" : "#f9bf52"}
                  strokeWidth={12}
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
      {labels.map((a, i) => (
        <g
          key={a.id}
          transform={
            "translate(" +
            (p.l * (i + 1)) / (labels.length + 1) +
            " " +
            (p.exit ? -219 : -122) +
            ")"
          }
        >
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
        </g>
      ))}
      <path d={"M0 " + -w / 2 + "v" + w} stroke="#15191e" strokeWidth={3 * k} />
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
export function Thumb({ p, w, gap }: { p: Part; w: number; gap: number }) {
  if (p.hairpin)
    return (
      <svg width="100%" height="65" viewBox="-30 -225 820 1045">
        <Rail p={p} w={w} gap={gap} />
      </svg>
    );
  const e = point(origin, p, p.turn ?? 1, 0.5);
  const size = Math.max(w * 1.7, p.l + p.r * p.angle * rad);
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
        <Rail p={p} w={w} gap={gap} dir={p.turn ?? 1} />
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
