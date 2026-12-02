import React, { useId } from 'react';

export default function ForensicGraphic({ role }) {
  const id = useId().replace(/:/g, '');
  const nodes = [
    [60,65], [140,35], [245,48],
    [325,100], [290,190], [190,225],
    [85,185], [35,125]
  ];

  return (
    <svg
      className="cg-forensic-graphic"
      viewBox="0 0 360 260"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}-light`}>
          <stop offset="0%" stopColor="#416C50" stopOpacity=".28"/>
          <stop offset="100%" stopColor="#050F0B" stopOpacity="0"/>
        </radialGradient>
      </defs>

      <circle cx="180" cy="130" r="125"
        fill={`url(#${id}-light)`}/>

      {[58,82,110].map((r,i) => (
        <circle key={r} cx="180" cy="130" r={r}
          fill="none" stroke="#52745E"
          strokeWidth=".65"
          strokeDasharray={i === 1 ? '3 7' : undefined}
          opacity=".45"/>
      ))}

      <g stroke="#52745E" strokeWidth=".7" opacity=".45">
        <path d="M180 5V255 M15 130H345"/>
        {nodes.map(([x,y],i) => (
          <path key={i}
            d={`M180 130 L${x} ${y}`}/>
        ))}
        <polygon
          points={nodes.map(n => n.join(',')).join(' ')}
          fill="none"/>
      </g>

      {nodes.map(([x,y],i) => (
        <g key={i}>
          <rect x={x-9} y={y-9} width="18" height="18"
            rx="2" fill="#10251B" stroke="#52745E"/>
          <circle cx={x} cy={y} r="2.5"
            fill="#A5C9AF"
            className="cg-node"
            style={{animationDelay:`${i*.6}s`}}/>
          <circle r="2" fill="#A5C9AF">
            <animateMotion
              path={`M${x} ${y} L180 130`}
              dur={`${4+i*.4}s`}
              begin={`${i*.7}s`}
              repeatCount="indefinite"/>
          </circle>
        </g>
      ))}

      <g transform="translate(180 130)"
        fill="none" stroke="#A5C9AF"
        strokeWidth="1.5">

        {role === 'FORENSIC' ? (
          <>
            {[12,19,26,33].map(r => (
              <path key={r}
                d={`M${-r} 18 Q${-r-8} -${r} 0 -${r}
                Q${r+8} -${r} ${r} 18`}
                strokeLinecap="round"/>
            ))}
            <path d="M0 -12 Q12 0 0 25"/>
          </>
        ) : role === 'AUDITOR' ? (
          <>
            <rect x="-25" y="-32" width="50" height="64" rx="3"/>
            {[-18,-5,8,21].map(y => (
              <path key={y} d={`M-15 ${y} H15`}/>
            ))}
          </>
        ) : role === 'POLICE' ? (
          <>
            <circle r="29"/>
            <circle r="18"/>
            <path d="M-38 0H38 M0 -38V38"/>
            <circle r="5" fill="#A5C9AF"/>
          </>
        ) : (
          <>
            <path d="M0 -35 L30 -18 L30 18 L0 35
              L-30 18 L-30 -18 Z"/>
            <path d="M0 -35V0 L30 18 M0 0L-30 18"/>
            <path d="M-30 -18L0 0L30 -18"/>
          </>
        )}
      </g>

      <g fill="#79AC8B" fontSize="7"
        fontFamily="IBM Plex Mono" opacity=".7">
        <text x="12" y="16">CG / EVIDENCE NETWORK</text>
        <text x="12" y="250">ARCHITECTURE VISUALIZATION</text>
        <text x="348" y="250" textAnchor="end">V2.0</text>
      </g>
    </svg>
  );
}
