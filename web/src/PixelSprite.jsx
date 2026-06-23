// PixelSprite — renders a registry sprite (grid + palette) as a crisp pixel-art
// SVG. Idle float + ambient orb glow; no click-burst (selecting a character is a
// tool action, not a spell). On conflict, a soft red aura ties it to the bars.

export default function PixelSprite({ sprite, px = 2, conflict = false }) {
  const { grid, palette, orb } = sprite;
  const cols = grid[0].length;
  const rows = grid.length;
  const w = cols * px;
  const h = rows * px;
  const gradId = `orb-${sprite.id}`;

  const glow = conflict
    ? 'drop-shadow(0 0 6px rgba(255,45,74,0.7))'
    : 'drop-shadow(0 0 5px rgba(124,58,237,0.45))';

  return (
    <div
      className="pixel-sprite-float"
      style={{ width: w, height: h, flex: '0 0 auto', filter: glow }}
    >
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        style={{ imageRendering: 'pixelated', display: 'block' }}
      >
        {orb && (
          <defs>
            <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={orb.color} stopOpacity="0.9" />
              <stop offset="100%" stopColor={orb.color} stopOpacity="0" />
            </radialGradient>
          </defs>
        )}

        {orb && (
          <ellipse
            cx={px * orb.col}
            cy={px * orb.row}
            rx={px * 3}
            ry={px * 3}
            fill={`url(#${gradId})`}
            style={{
              animation: 'sprite-orb 2s ease-in-out infinite',
              transformOrigin: `${px * orb.col}px ${px * orb.row}px`,
            }}
          />
        )}

        {grid.flatMap((row, ry) =>
          row.map((cell, rx) =>
            cell !== 0 ? (
              <rect
                key={`${ry}-${rx}`}
                x={rx * px}
                y={ry * px}
                width={px}
                height={px}
                fill={palette[cell]}
              />
            ) : null
          )
        )}
      </svg>
    </div>
  );
}
