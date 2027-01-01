const devices = new Set(["30354", "30357", "30353", "30355", "30369"]);
export const isDevice = (id: string) => devices.has(id);

// Illustrations only. The host part determines placement and compatibility.
export function Device({ id }: { id: string }) {
  const ink = "#0a1019",
    body = "#303d50",
    accent = "#b994ff";
  const box = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill = body,
    r = 5,
  ) => (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={r}
      fill={fill}
      stroke={ink}
      strokeWidth={2}
    />
  );
  const label = (
    x: number,
    y: number,
    t: string,
    size: number,
    color = "white",
  ) => (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fontFamily="Consolas, monospace"
      fontWeight="bold"
      fontSize={size}
      fill={color}
    >
      {t}
    </text>
  );
  const row = (n: number, draw: (i: number) => React.ReactNode) =>
    Array.from({ length: n }, (_, i) => <g key={i}>{draw(i)}</g>);

  switch (id) {
    case "30354":
      return (
        <>
          <path
            d="M10 53V23H90V53M2 53H19M81 53H98"
            stroke={ink}
            strokeWidth="6"
            fill="none"
          />
          {box(3, 11, 94, 25)}
          {row(5, (i) => (
            <g transform={`translate(${16 + i * 17} 23)`}>
              <circle r="8" fill={ink} />
              <circle r="6" fill="#ff273b" />
              <circle cx="-2" cy="-2" r="2" fill="#ffb29e" />
            </g>
          ))}
          <path d="M20 35H80" stroke="#ff3948" strokeWidth="2" />
        </>
      );
    case "30357":
      return (
        <>
          {box(21, 49, 58, 8, body, 3)}
          {box(31, 3, 38, 48, body, 4)}
          {row(3, (i) => (
            <g transform={`translate(50 ${13 + i * 14})`}>
              {box(-16, -7, 32, 14, ink, 1)}
              <path
                d="M-13 0h6"
                stroke={[accent, "#fdb82a", "#38cccc"][i]}
                strokeWidth="7"
              />
              {label(
                4,
                5,
                ["01", "04", "02"][i],
                14,
                i === 0 ? accent : "white",
              )}
            </g>
          ))}
        </>
      );
    case "30353":
      return (
        <>
          <rect x="24" y="51" width="52" height="6" rx="3" fill="#0c1422" />
          <rect x="34" y="46" width="32" height="6" rx="3" fill="#39485f" />
          <rect x="8" y="10" width="84" height="38" rx="9" fill="#0c1422" />
          <circle cx="30" cy="29" r="16" fill="#39485f" />
          <circle cx="30" cy="29" r="12" fill="#0c1422" />
          <path
            d="M30 29L37 21"
            stroke="#28e5e1"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {label(68, 30, "03", 18, "#28e5e1")}
          <rect x="55" y="35" width="25" height="5" rx="3" fill="#28e5e1" />
        </>
      );
    case "30355":
      return (
        <>
          <rect x="15" y="46" width="70" height="8" rx="3" fill="#39485f" />
          <rect x="7" y="6" width="86" height="43" rx="3" fill="#0c1422" />
          {row(2, (i) => (
            <>
              {label(19, 24 + i * 19, String(i + 1), 15, "#bb99ff")}
              {label(59, 24 + i * 19, ["08.23", "08.51"][i], 18)}
            </>
          ))}
        </>
      );
    case "30369":
      return (
        <>
          <path
            d="M6 16V35Q6 49 21 49H49"
            stroke={ink}
            strokeWidth="5"
            fill="none"
          />
          {box(2, 5, 9, 14, body, 2)}
          {box(30, 5, 48, 49)}
          {box(39, 9, 33, 40, "#1767cf")}
          <path
            d="M45 19L64 36L55 44V14L64 22L45 39"
            stroke="white"
            strokeWidth="3.5"
            fill="none"
          />
          <circle cx="35" cy="29" r="2.5" fill="#4af49e" />
        </>
      );
    default:
      return null;
  }
}
