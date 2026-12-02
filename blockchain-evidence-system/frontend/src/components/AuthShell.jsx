import React from 'react';
import { Link } from 'react-router-dom';
import { Fingerprint, Layers, LockKeyhole, ArrowUpRight } from 'lucide-react';

export default function AuthShell({ children, register = false }) {
  return (
    <main className={`cg-auth ${register ? 'cg-auth-register' : ''}`}>
      <aside className="cg-auth-visual">
        <div className="cg-auth-grid" />

        <Link to="/login" className="cg-brand">
          <svg viewBox="0 0 48 48" width="42" fill="none">
            <path d="M24 3L43 14V34L24 45L5 34V14Z"
              stroke="currentColor" strokeWidth="1.5"/>
            <path d="M14 18L24 12L34 18V30L24 36L14 30Z
              M5 14L24 25L43 14M24 25V45"
              stroke="currentColor" strokeWidth="1.5"/>
          </svg>
          <div>
            <strong>CHAINGUARD</strong>
            <small>DIGITAL EVIDENCE SYSTEM</small>
          </div>
        </Link>

        <div className="cg-visual-center" aria-hidden="true">
          <svg viewBox="0 0 600 440" className="cg-orb">
            <defs>
              <radialGradient id="orb-light">
                <stop stopColor="#426e50" stopOpacity=".28"/>
                <stop offset="1" stopColor="#07150e" stopOpacity="0"/>
              </radialGradient>
            </defs>

            <circle cx="300" cy="220" r="210" fill="url(#orb-light)"/>

            <g fill="none" stroke="#719980">
              {[85,110,140,175,205].map((r,i) => (
                <circle key={r} cx="300" cy="220" r={r}
                  strokeWidth=".7" opacity=".35"
                  strokeDasharray={i%2 ? '3 8' : undefined}/>
              ))}

              <g className="cg-orbit">
                {Array.from({length:12},(_,i) => {
                  const a=i*Math.PI/6;
                  const x=300+175*Math.cos(a);
                  const y=220+175*Math.sin(a);
                  return <g key={i}>
                    <path d={`M300 220L${x} ${y}`} opacity=".18"/>
                    <rect x={x-5} y={y-5} width="10" height="10"
                      fill="#10251b" strokeWidth="1"/>
                  </g>;
                })}
              </g>

              <g className="cg-core">
                <path d="M300 120L387 170V270L300 320L213 270V170Z"
                  strokeWidth="1.5"/>
                <path d="M300 120V220L387 270M300 220L213 270
                  M213 170L300 220L387 170M300 220V320"
                  strokeWidth="1.2"/>
                <path d="M300 145L365 182V258L300 295L235 258V182Z"
                  opacity=".45"/>
              </g>

              <ellipse cx="300" cy="220" rx="230" ry="65"
                transform="rotate(-30 300 220)" opacity=".35"/>
              <ellipse cx="300" cy="220" rx="230" ry="65"
                transform="rotate(30 300 220)" opacity=".35"/>
            </g>

            {Array.from({length:36},(_,i) => (
              <circle key={i}
                cx={35+(i*137)%530}
                cy={20+(i*73)%400}
                r={i%3===0?1.8:.8}
                fill="#9dc5a8"
                className="cg-particle"
                style={{animationDelay:`${i*.27}s`}}/>
            ))}

            <g fill="#91a99b" fontSize="9"
              fontFamily="IBM Plex Mono">
              <text x="20" y="30">FIG 01 / EVIDENCE ARCHITECTURE</text>
              <text x="20" y="420">CRYPTOGRAPHIC INTEGRITY</text>
              <text x="580" y="420" textAnchor="end">CG.V2</text>
            </g>
          </svg>
        </div>

        <div className="cg-auth-story">
          <div className="cg-eyebrow">Digital evidence infrastructure</div>
          <h1>Digital Forensics<br/>
            <span>&amp; Evidence Control</span>
          </h1>
          <p>
            Evidence management, cryptographic verification
            and chain-of-custody tracking within
            role-based workspaces.
          </p>

          <div className="cg-tech-strip">
            <span><LockKeyhole size={15}/> AES-256-GCM</span>
            <span><Fingerprint size={15}/> SHA-256</span>
            <span><Layers size={15}/> Ethereum</span>
          </div>
        </div>

        <footer className="cg-visual-footer">
          <span>CHAINGUARD / V2.0 BETA</span>
          <span>FORENSIC SYSTEMS <ArrowUpRight size={12}/></span>
        </footer>
      </aside>

      <section className="cg-auth-workspace">
        <div className="cg-auth-inner">{children}</div>
        <footer className="cg-auth-footer">
          Research prototype · Authorized access only
        </footer>
      </section>
    </main>
  );
}
