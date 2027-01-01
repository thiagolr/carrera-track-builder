const devices = new Set(["30354", "30357", "30353", "30355", "30369"]);
export const isDevice = (id: string) => devices.has(id);

// Illustrations only. The host part determines placement and compatibility.
export function Device({ id, variant = 0 }: { id: string; variant?: number }) {
  const accent = ["#ff3948", "#00d6ee", "#ffad26", "#91f759", "#b994ff"][
    variant
  ];
  const ink = "#0a1019",
    body = variant === 1 ? "#d5e1ed" : "#303d50";
  const round = [5, 12, 1, 8, 16][variant];
  const box = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill = body,
    r = round,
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
      fontFamily="monospace"
      fontWeight="bold"
      fontSize={size}
      fill={color}
    >
      {t}
    </text>
  );
  const row = (n: number, draw: (i: number) => React.ReactNode) =>
    Array.from({ length: n }, (_, i) => <g key={i}>{draw(i)}</g>);
  const wide = variant % 2 === 0;
  switch (id) {
    case "30354":
      return (
        <>
          {wide ? (
            <path
              d="M10 53V23H90V53M2 53H19M81 53H98"
              stroke={ink}
              strokeWidth="6"
              fill="none"
            />
          ) : (
            <path d="M50 28V52M28 52H72" stroke={ink} strokeWidth="8" />
          )}
          {box(3, variant === 2 ? 4 : 11, 94, variant === 2 ? 38 : 25)}
          {row(5, (i) => (
            <g
              transform={`translate(${16 + i * 17} ${variant === 2 ? 15 : 23})`}
            >
              <circle r="8" fill={ink} />
              <circle
                r="6"
                fill={i === 4 && variant === 3 ? "#51fe91" : "#ff273b"}
              />
              <circle cx="-2" cy="-2" r="2" fill="#ffb29e" />
              {variant === 2 && <circle cy="16" r="6" fill="#ee1826" />}
            </g>
          ))}
          <path
            d="M20 35H80"
            stroke={accent}
            strokeWidth={variant === 2 ? 0 : 2}
          />
        </>
      );
    case "30357":
      return (
        <>
          {box(21, 49, 58, 8, body, 3)}
          {box(wide ? 31 : 17, 3, wide ? 38 : 66, 48, body, 4)}
          {row(3, (i) => (
            <g transform={`translate(50 ${13 + i * 14})`}>
              {box(wide ? -16 : -29, -7, wide ? 32 : 58, 14, ink, 1)}
              <path
                d={wide ? "M-13 0h6" : "M-26 0h8"}
                stroke={[accent, "#fdb82a", "#38cccc"][i]}
                strokeWidth="7"
              />
              {label(
                4,
                5,
                wide ? ["01", "04", "02"][i] : ["1  07", "2  12", "3  03"][i],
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
          {box(12, 45, 76, 11, ink, 3)}
          {box(7, 6, 86, 44)}
          {box(12, 10, 76, 36, ink)}
          {wide ? (
            <>
              <path
                d="M21 40A29 26 0 0 1 79 40"
                stroke={accent}
                strokeWidth="6"
                strokeDasharray={variant === 2 ? "6 3" : "11 2"}
                fill="none"
              />
              {variant === 4 ? (
                label(50, 42, "88", 22)
              ) : (
                <path d="M45 42L67 22L54 43Z" fill="white" />
              )}
            </>
          ) : (
            <>
              {row(6, (i) => (
                <rect
                  x={18 + i * 6}
                  y={36 - i * 4}
                  width="4"
                  height={6 + i * 4}
                  fill={i > 4 ? "#ff4141" : accent}
                />
              ))}
              {label(70, 35, variant === 1 ? "75" : "03", 21)}
            </>
          )}
        </>
      );
    case "30355":
      return (
        <>
          {box(14, 46, 72, 10, body, 3)}
          {box(3, 6, 94, 44)}
          {box(8, 11, 84, 29, ink, 3)}
          {label(
            50,
            33,
            ["00:42", "L 08", "12.54", "LAP 3", "0:18"][variant],
            23,
            accent,
          )}
          {row(12, (i) => (
            <rect
              x={14 + i * 6}
              y={41 + (i % 2) * 3}
              width="6"
              height="3"
              fill="white"
            />
          ))}
        </>
      );
    case "30369":
      return (
        <>
          <path
            d={wide ? "M6 16V35Q6 49 21 49H49" : "M6 16V36Q6 46 18 46H36"}
            stroke={ink}
            strokeWidth="5"
            fill="none"
          />
          {box(2, 5, 9, 14, body, 2)}
          {box(wide ? 30 : 22, 5, wide ? 48 : 68, 49)}
          {box(39, 9, 33, 40, variant === 0 ? "#1767cf" : ink, round)}
          <path
            d="M45 19L64 36L55 44V14L64 22L45 39"
            stroke={variant === 0 ? "white" : accent}
            strokeWidth="3.5"
            fill="none"
          />
          <circle cx={wide ? 35 : 82} cy="29" r="2.5" fill="#4af49e" />
        </>
      );
    default:
      return null;
  }
}
