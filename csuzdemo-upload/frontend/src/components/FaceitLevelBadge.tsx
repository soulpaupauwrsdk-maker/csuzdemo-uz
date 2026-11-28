import React from 'react';

const ELO_THRESHOLDS = [100, 501, 751, 901, 1051, 1201, 1351, 1531, 1751, 2001, 3000];

export function getFaceitLevelFromElo(elo: number): { level: number; color: string; progress: number } {
  let level = 1;
  for (let i = 0; i < ELO_THRESHOLDS.length - 1; i++) {
    if (elo >= ELO_THRESHOLDS[i]) level = i + 1;
  }
  const color =
    level >= 10
      ? '#FE1F00'
      : level >= 8
      ? '#FF6309'
      : level >= 4
      ? '#FFC800'
      : level >= 2
      ? '#1CE400'
      : '#EEEEEE';
  const progress = Math.min(1, level / 10);
  return { level, color, progress };
}

export const FaceitLevelBadge: React.FC<{
  elo: number;
  level?: number;
  size?: 'sm' | 'md' | 'lg';
  showElo?: boolean;
}> = ({ elo, level: explicitLevel, size = 'md', showElo = false }) => {
  const computed = getFaceitLevelFromElo(elo);
  const lvl = explicitLevel || computed.level;
  const color =
    lvl >= 10
      ? '#FE1F00'
      : lvl >= 8
      ? '#FF6309'
      : lvl >= 4
      ? '#FFC800'
      : lvl >= 2
      ? '#1CE400'
      : '#E2E8F0';

  const dim = size === 'sm' ? 24 : size === 'lg' ? 40 : 30;
  const r = 16;
  const circ = 2 * Math.PI * r;
  const arcLen = circ * 0.78;
  const filledLen = arcLen * (lvl / 10);

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="inline-flex items-center justify-center relative shrink-0"
        style={{ width: dim, height: dim }}
        title={`FACEIT Level ${lvl} · ${elo} ELO`}
      >
        <svg viewBox="0 0 40 40" className="w-full h-full">
          <circle cx="20" cy="20" r="18.5" fill="#121418" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          {/* Background track arc */}
          <circle
            cx="20"
            cy="20"
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="3.4"
            strokeDasharray={`${arcLen} ${circ}`}
            strokeLinecap="round"
            transform="rotate(130 20 20)"
          />
          {/* Active FACEIT level colored arc */}
          <circle
            cx="20"
            cy="20"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="3.4"
            strokeDasharray={`${filledLen} ${circ}`}
            strokeLinecap="round"
            transform="rotate(130 20 20)"
            style={{ filter: `drop-shadow(0 0 4px ${color}88)` }}
          />
          <text
            x="20"
            y="24.5"
            textAnchor="middle"
            fill={color}
            fontSize="14"
            fontWeight="900"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            {lvl}
          </text>
        </svg>
      </span>
      {showElo && elo > 0 && (
        <span className="font-mono font-bold text-xs tabular-nums" style={{ color }}>
          {elo} <span className="opacity-65 font-normal text-[10px]">ELO</span>
        </span>
      )}
    </span>
  );
};
