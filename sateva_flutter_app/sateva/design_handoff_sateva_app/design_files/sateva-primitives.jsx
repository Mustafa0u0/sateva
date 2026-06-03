/* global React, Icon */
const { useState, useRef, useEffect } = React;

/* ---------- iOS status bar glyphs ---------- */
const SignalGlyph = () => (
  <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor" aria-hidden="true">
    <rect x="0"  y="7" width="3" height="5"  rx="1" />
    <rect x="5"  y="4.5" width="3" height="7.5" rx="1" />
    <rect x="10" y="2" width="3" height="10" rx="1" />
    <rect x="15" y="0" width="3" height="12" rx="1" />
  </svg>
);
const WifiGlyph = () => (
  <svg width="17" height="12" viewBox="0 0 17 12" fill="currentColor" aria-hidden="true">
    <path d="M8.5 1C5.4 1 2.6 2.2.5 4.1l1.5 1.7C3.7 4.2 6 3.3 8.5 3.3s4.8.9 6.5 2.5l1.5-1.7C14.4 2.2 11.6 1 8.5 1Z"/>
    <path d="M8.5 5.4c-1.8 0-3.5.7-4.8 1.9l1.6 1.8c.9-.8 2-1.3 3.2-1.3s2.3.5 3.2 1.3l1.6-1.8C12 6.1 10.3 5.4 8.5 5.4Z"/>
    <circle cx="8.5" cy="10.6" r="1.4"/>
  </svg>
);
const BatteryGlyph = () => (
  <svg width="26" height="13" viewBox="0 0 26 13" fill="none" aria-hidden="true">
    <rect x="0.5" y="0.5" width="21" height="12" rx="3.5" stroke="currentColor" opacity="0.4"/>
    <rect x="2" y="2" width="16" height="9" rx="2" fill="currentColor"/>
    <path d="M23.5 4.5c1 .3 1 3.7 0 4" stroke="currentColor" opacity="0.4" strokeLinecap="round"/>
  </svg>
);

const StatusBar = ({ time = "9:41" }) => (
  <div className="statusbar">
    <span className="time">{time}</span>
    <span className="glyphs"><SignalGlyph /><WifiGlyph /><BatteryGlyph /></span>
  </div>
);

/* ---------- Phone frame (scopes theme via .scene) ---------- */
const Phone = ({ theme = "light", density = "ios", reduce = false, animate = false, time, label, children }) => (
  <div className="frame-col">
    {label && (
      <div className={"frame-label" + (theme === "dark" ? " dark" : "")}>
        <span className="dot" />{label}
      </div>
    )}
    <div className={"scene"} data-theme={theme} data-density={density} data-reduce={reduce ? "true" : "false"} data-animate={animate ? "true" : "false"}>
      <div className="phone" data-theme={theme}>
        <div className="island" />
        <div className="screen">
          <StatusBar time={time} />
          <div className="app-body">{children}</div>
          <div className="home-indicator" />
        </div>
      </div>
    </div>
  </div>
);

/* ---------- Brand mark ---------- */
const LogoGlobe = ({ size = 120, className }) => (
  <img src="assets/sateva-globe.png" alt="Sateva" className={className}
       width={size} height={size}
       style={{ display: "block", width: size, height: size, objectFit: "contain" }} />
);
const Wordmark = ({ lg }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: lg ? 12 : 8 }}>
    <LogoGlobe size={lg ? 30 : 24} />
    <span className={"wordmark" + (lg ? " lg" : "")}>SATEVA</span>
  </span>
);

/* ---------- Hero sphere: matte black wireframe globe, orbit ring, nodes.
   Circles + lines only — no ellipse/path/transform/gradient/clip — so it
   rasterizes cleanly in screenshot capture and PDF print. ---------- */
const HeroSphere = ({ size = 128 }) => (
  <div className="hero-sphere" style={{ width: size, height: size }}>
    <svg width={size} height={size} viewBox="0 0 128 128" style={{ display: "block" }}>
      {/* orbit ring */}
      <circle cx="64" cy="64" r="58" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.45" />
      {/* matte sphere */}
      <circle cx="64" cy="64" r="40" fill="#000000" />
      {/* subtle matte sheen */}
      <circle cx="54" cy="52" r="26" fill="#ffffff" opacity="0.05" />
      <circle cx="64" cy="64" r="40" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.55" />
      {/* latitude + meridian wireframe (lines only) */}
      <g stroke="#ffffff" strokeWidth="0.8" opacity="0.16">
        <line x1="31" y1="51" x2="97" y2="51" />
        <line x1="26" y1="64" x2="102" y2="64" />
        <line x1="31" y1="77" x2="97" y2="77" />
        <line x1="64" y1="25" x2="64" y2="103" />
        <line x1="50" y1="28" x2="50" y2="100" />
        <line x1="78" y1="28" x2="78" y2="100" />
      </g>
      {/* faint landmasses (circles) */}
      <g fill="#ffffff" opacity="0.13">
        <circle cx="52" cy="55" r="7" />
        <circle cx="74" cy="68" r="5" />
        <circle cx="60" cy="78" r="3.5" />
      </g>
      {/* nodes on the orbit */}
      <g fill="#ffffff">
        <circle cx="122" cy="64" r="2.6" />
        <circle cx="6"   cy="64" r="2.6" />
        <circle cx="92"  cy="22" r="2" />
        <circle cx="36"  cy="106" r="1.8" />
      </g>
    </svg>
  </div>
);

/* ---------- Buttons ---------- */
const Button = ({ variant = "primary", size = "lg", children, icon, ...rest }) => (
  <button className={`btn btn-${variant} ${size !== "lg" ? "btn-" + size : ""}`} {...rest}>
    {icon}{children}
  </button>
);

/* ---------- Status pill ---------- */
const StatusPill = ({ state }) => {
  const map = {
    connected: { label: "Connected", dot: "filled", variant: "connected" },
    paused:    { label: "Paused",    dot: "hollow", variant: "paused" },
    connecting:{ label: "Connecting", dot: "hollow", variant: "connecting" },
    saved:     { label: "Saved",     dot: "hollow", variant: "saved" },
    expired:   { label: "Expired",   dot: "none",   variant: "expired" },
  }[state] || { label: state, dot: "hollow" };
  return (
    <span className="pill" data-variant={map.variant}>
      {map.dot !== "none" && <span className={"pdot " + map.dot} />}
      {map.label}
    </span>
  );
};

/* ---------- Quota bar (renders value statically; capture/print safe) ---------- */
const QuotaBar = ({ pct = 0 }) => (
  <div className="quota"><div className="fill" style={{ width: pct + "%" }} /></div>
);

/* ---------- Plan card ---------- */
const PlanCard = ({ data, time, price, expired, onTap }) => (
  <div className="plan-card" data-expired={expired ? "true" : "false"} onClick={onTap}>
    <div className="pc-main">
      <div className="amt t-body-em tnum">{data} · {time}</div>
      <div className="price t-body tnum">{price}</div>
    </div>
    <span className="chev"><Icon name="chevronRight" size={20} /></span>
  </div>
);

/* ---------- PIN input (interactive + static) ---------- */
const PinInput = ({ length = 4, value = "", onChange, active = 0, shake = false, pop = -1 }) => (
  <div className="pin-row" data-shake={shake ? "true" : "false"}>
    {Array.from({ length }).map((_, i) => {
      const ch = value[i];
      const isActive = i === active && !ch && onChange;
      return (
        <div key={i} className="pin-box" data-filled={ch ? "true" : "false"}
             data-active={isActive ? "true" : "false"} data-pop={pop === i ? "true" : "false"}
             onClick={() => onChange && onChange(i)}>
          {ch ? "•" : (isActive ? <span className="pin-caret" /> : null)}
        </div>
      );
    })}
  </div>
);

/* ---------- Power button ---------- */
const PowerButton = ({ state = "connected", onTap }) => (
  <div className="power-wrap">
    <div className="power-btn" data-state={state} onClick={onTap}>
      <Icon name="power" size={48} fill="none" />
      {state === "connecting" && <span className="spin-ring" />}
    </div>
    {state === "connected" && <><span className="ring r1" /><span className="ring r2" /><span className="ring r3" /></>}
  </div>
);

/* ---------- Stat card ---------- */
const StatCard = ({ label, value, quota }) => (
  <div className="stat-card">
    <div className="lbl t-caption">{label}</div>
    <div className="val t-body-em tnum">{value}</div>
    {quota != null && <div style={{ marginTop: "var(--s12)" }}><QuotaBar pct={quota} /></div>}
  </div>
);

/* ---------- Avatar ---------- */
const Avatar = ({ initials = "SV" }) => <div className="avatar">{initials}</div>;

window.StatusBar = StatusBar;
window.Phone = Phone;
window.Wordmark = Wordmark;
window.LogoGlobe = LogoGlobe;
window.HeroSphere = HeroSphere;
window.Button = Button;
window.StatusPill = StatusPill;
window.QuotaBar = QuotaBar;
window.PlanCard = PlanCard;
window.PinInput = PinInput;
window.PowerButton = PowerButton;
window.StatCard = StatCard;
window.Avatar = Avatar;
