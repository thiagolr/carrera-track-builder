import { Box, Monitor, TrafficCone } from "lucide-react";
import { Device, isDevice } from "./Device";
import { pitExtensions, type Part } from "./catalog";
import { shelfParts } from "./library";
import { Thumb } from "./Track";

// Schematic silhouettes only. Physical placement uses the track geometry.
function ShoulderImage({ id }: { id: string }) {
  const spacer = id === "30359";
  const kit = id === "20603";
  const outline = spacer ? "M0 0H36V20H0Z" : "M0 0H28V6L0 11Z";
  const stripe = spacer ? "M0 3H36" : "M0 9L28 4";
  const piece = (border: string, edge: string) => (
    <>
      <path fill="#454b53" d={border} />
      <path stroke="white" strokeWidth="3" d={edge} fill="none" />
      <path
        stroke="#d53942"
        strokeWidth="3"
        strokeDasharray="5 5"
        d={edge}
        fill="none"
      />
    </>
  );
  return (
    <svg
      viewBox={kit ? "0 0 68 48" : spacer ? "-6 -6 48 32" : "-5 -7 38 25"}
      height="65"
      aria-hidden="true"
    >
      {kit
        ? [0, 1].map((i) => (
            <g
              key={i}
              transform={i ? "translate(65 4) scale(-1 1)" : "translate(3 4)"}
            >
              {piece(outline, stripe)}
              <g transform="translate(28 15) scale(-1 1)">
                {piece(outline, stripe)}
              </g>
              <g transform="translate(0 30)">
                {piece("M0 0H28L6 10H0Z", "M1 8H6L26 1")}
              </g>
            </g>
          ))
        : piece(outline, stripe)}
    </svg>
  );
}

export function PartImage({
  part: a,
  w,
  gap,
}: {
  part?: Part;
  w: number;
  gap: number;
}) {
  return !a ? (
    <Box />
  ) : pitExtensions.includes(a.id) ? (
    <svg viewBox="-45 -130 435 260" height="65" aria-hidden="true">
      <g transform="rotate(-10 172.5 0)">
        <rect y="-49.5" width="345" height="99" fill="#292b30" />
        <path d="M0 -43H345M0 43H345" stroke="#51545a" strokeWidth="3" />
        <path d="M0 -9H345M0 9H345" stroke="#ccd0d3" strokeWidth="6" />
        <path d="M0 0H345" stroke="#090a0b" strokeWidth="8" />
      </g>
    </svg>
  ) : ["30359", "20603", "exit-20603"].includes(a.id) ? (
    <ShoulderImage id={a.id} />
  ) : a.l || a.r ? (
    <Thumb {...{ p: a, w, gap }} />
  ) : a.edge ? (
    <Thumb
      p={shelfParts.find((x) => x.id === a.mount)!}
      w={w}
      gap={gap}
      shoulderOnly={a}
    />
  ) : isDevice(a.id) ? (
    <svg viewBox="-4 -2 108 64" width="100%" height="100%" aria-hidden="true">
      <Device id={a.id} />
    </svg>
  ) : a.mount ? (
    <div className="device">
      {a.group === "Boxes" ? <TrafficCone /> : <Monitor />}
      {a.tag}
    </div>
  ) : (
    <Box style={{ height: 65 }} />
  );
}
