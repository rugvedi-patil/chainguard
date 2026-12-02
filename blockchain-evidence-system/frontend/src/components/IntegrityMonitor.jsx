import React from 'react';

export default function IntegrityMonitor({ stats }) {
  const total = stats?.totalEvidence;
  const verified = stats?.verifiedEvidence;
  const valid = Number.isFinite(total) &&
    Number.isFinite(verified) &&
    total > 0 && verified >= 0 && verified <= total;

  const percent = valid ? verified / total * 100 : null;
  const circumference = 2 * Math.PI * 77;

  return (
    <div className="cg-integrity-monitor">
      <svg viewBox="0 0 240 240" role="img"
        aria-label={valid
          ? `${percent.toFixed(1)} percent verified`
          : 'Verification percentage unavailable'}>

        {[99,91,65].map(r => (
          <circle key={r} cx="120" cy="120" r={r}
            fill="none" stroke="#365342"
            strokeWidth=".7"/>
        ))}

        {Array.from({length:60},(_,i)=>(
          <line key={i}
            x1="120" y1="12"
            x2="120" y2={i%5===0?22:17}
            transform={`rotate(${i*6} 120 120)`}
            stroke="#79ac8b"
            opacity={i%5===0?.8:.3}/>
        ))}

        <circle cx="120" cy="120" r="77"
          fill="none" stroke="#203d2d"
          strokeWidth="10"/>

        {valid && (
          <circle cx="120" cy="120" r="77"
            fill="none" stroke="#8eb59a"
            strokeWidth="10"
            strokeDasharray={`${circumference*percent/100} ${circumference}`}
            transform="rotate(-90 120 120)"
            className="cg-integrity-ring"/>
        )}

        <text x="120" y="105" textAnchor="middle"
          fill="#91a99b" fontSize="9"
          fontFamily="IBM Plex Mono">
          VERIFIED
        </text>

        <text x="120" y="137" textAnchor="middle"
          fill="#dce8df" fontSize="33"
          fontWeight="600"
          fontFamily="Barlow Semi Condensed">
          {valid ? `${percent.toFixed(1)}%` : '—'}
        </text>

        <text x="120" y="155" textAnchor="middle"
          fill="#91a99b" fontSize="9">
          {valid ? `${verified} / ${total} records`
            : total === 0 ? 'No evidence records' : 'Unavailable'}
        </text>
      </svg>
    </div>
  );
}
