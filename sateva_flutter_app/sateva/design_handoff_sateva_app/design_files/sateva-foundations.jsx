/* global React, Icon, Wordmark, HeroSphere, LogoGlobe */

const COLORS = [
  { nm: "Black", hex: "#000000", use: "Primary text, filled buttons, active state, logo (light)", bg: "#000" },
  { nm: "White", hex: "#FFFFFF", use: "Surfaces (light), text on black, logo (dark)", bg: "#FFF", b: true },
  { nm: "Surface gray", hex: "#F5F5F5", use: "Light-mode card fills, input fills", bg: "#F5F5F5", b: true },
  { nm: "Border gray", hex: "#E5E5E5", use: "Hairlines, dividers, empty input borders", bg: "#E5E5E5", b: true },
  { nm: "Muted text", hex: "#9E9E9E", use: "Secondary text, captions, disabled, hints", bg: "#9E9E9E" },
  { nm: "Dark surface", hex: "#1A1A1A", use: "Dark-mode card backgrounds", bg: "#1A1A1A" },
];

const TYPE = [
  { nm: "Display", det: "28 / 600 / 1.2", cls: "t-display", sample: "Internet on demand" },
  { nm: "Heading", det: "22 / 600 / 1.25", cls: "t-heading", sample: "Welcome back" },
  { nm: "Subheading", det: "18 / 600 / 1.3", cls: "t-subheading", sample: "Sign up to buy" },
  { nm: "Body", det: "15 / 400 / 1.5", cls: "t-body", sample: "Pay only for what you need." },
  { nm: "Body emphasis", det: "15 / 600 / 1.5", cls: "t-body-em", sample: "5 GB · 24 hours" },
  { nm: "Caption", det: "13 / 400 / 1.4", cls: "t-caption", sample: "Tap to disconnect" },
  { nm: "Micro", det: "11 / 400 / 1.3", cls: "t-micro", sample: "Sateva 1.0.0" },
];

const SPACING = [4, 8, 12, 16, 20, 24, 32, 40, 56, 80];

const MOTION = [
  ["Screen push / pop", "280ms", "easeOutCubic — slide + fade"],
  ["Bottom sheet open", "260ms", "easeOutCubic — spring up"],
  ["Power button connect", "320ms", "scale 0.95→1.0 + fill cross-fade"],
  ["Button press", "140ms", "scale 0.97"],
  ["Button release", "200ms", "elasticOut — spring to 1.0"],
  ["Status pill change", "200ms", "cross-fade"],
  ["Tab switch", "160ms", "fade only"],
  ["Field focus", "150ms", "border weight transition"],
  ["Card stagger entry", "250ms · 60ms stagger", "easeOutCubic — 16px slide-up + fade"],
  ["Quota bar fill", "700ms", "easeOutCubic"],
  ["Skeleton shimmer", "1200ms loop", "linear"],
  ["Continuous loops", "2400–4000ms", "easeInOutSine — rings, breathing"],
];

const ICONS = ["power","wifiOff","globe","bolt","cloudOff","chevronRight","arrowLeft","check","x","home","layers","user","clock","data","mail","shield","help","language","signOut","edit"];

const Foundations = () => (
  <section className="section" id="foundations">
    <div className="section-head">
      <div className="section-num">01 — Foundations</div>
      <h2>Foundations</h2>
      <p>The entire system runs on six values, one typeface at two weights, a fixed spacing scale, and hairline geometry. Status, success and error are communicated through iconography, weight and opacity — never color.</p>
    </div>

    {/* Color */}
    <div className="subhead">Color · the only values allowed</div>
    <div className="swatch-grid">
      {COLORS.map((c) => (
        <div className="swatch" key={c.nm}>
          <div className="chip" style={{ background: c.bg, borderBottom: c.b ? "1px solid #eee" : "none" }} />
          <div className="meta">
            <div className="nm">{c.nm}</div>
            <div className="hex">{c.hex}</div>
            <div className="use">{c.use}</div>
          </div>
        </div>
      ))}
    </div>

    {/* Type */}
    <div className="subhead">Typography · Inter, weights 400 &amp; 600 only</div>
    <div className="panel">
      {TYPE.map((t) => (
        <div className="type-row" key={t.nm}>
          <div className="tag"><div className="nm">{t.nm}</div><div className="det">{t.det}</div></div>
          <div className={"specimen " + t.cls}>{t.sample}</div>
        </div>
      ))}
    </div>

    {/* Spacing */}
    <div className="subhead">Spacing scale · 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 56 / 80</div>
    <div className="panel" style={{ paddingBottom: 52 }}>
      <div className="scale-track">
        {SPACING.map((s) => (
          <div key={s} className="scale-bar" style={{ height: s, width: 34 }}><span>{s}</span></div>
        ))}
      </div>
    </div>

    {/* Geometry */}
    <div className="subhead">Geometry · radii &amp; hairlines, no shadows</div>
    <div className="geo-grid">
      <div className="geo-card">
        <div className="geo-demo"><div style={{ width: 56, height: 40, border: "0.5px solid #000", borderRadius: 12 }} /></div>
        <div className="nm">Card</div><div className="det">radius 12px</div>
      </div>
      <div className="geo-card">
        <div className="geo-demo"><div style={{ width: 56, height: 40, border: "0.5px solid #000", borderRadius: 10 }} /></div>
        <div className="nm">Button / input</div><div className="det">radius 10px</div>
      </div>
      <div className="geo-card">
        <div className="geo-demo"><div style={{ width: 64, height: 26, border: "0.5px solid #000", borderRadius: 999 }} /></div>
        <div className="nm">Status pill</div><div className="det">radius 999px</div>
      </div>
      <div className="geo-card">
        <div className="geo-demo"><div style={{ width: 64, height: 1, background: "#000", transform: "scaleY(0.5)" }} /></div>
        <div className="nm">Hairline</div><div className="det">0.5px — never 1px</div>
      </div>
    </div>

    {/* Motion */}
    <div className="subhead">Motion · polish, not theater</div>
    <div className="panel">
      <table className="motion-table">
        <thead><tr><th>Transition</th><th>Duration</th><th>Curve</th></tr></thead>
        <tbody>
          {MOTION.map((m) => (
            <tr key={m[0]}><td>{m[0]}</td><td className="dur">{m[1]}</td><td className="curve">{m[2]}</td></tr>
          ))}
        </tbody>
      </table>
      <div className="anno" style={{ marginTop: 18 }}>
        Haptics — light: presses, taps, PIN digits, step completions · medium: multi-step flow done · heavy: errors.
        All decorative loops respect reduce-motion; functional transitions stay on but shorten to 100ms.
      </div>
    </div>

    {/* Iconography */}
    <div className="subhead">Iconography · outlined, stroke 1.5 — filled reserved for active state</div>
    <div className="icon-grid">
      {ICONS.map((n) => (
        <div className="icon-cell" key={n}><Icon name={n} size={24} /><div className="lbl">{n}</div></div>
      ))}
    </div>

    {/* Logo + hero */}
    <div className="subhead">Brand mark &amp; hero</div>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
      <div className="panel center" style={{ minHeight: 220 }}>
        <LogoGlobe size={120} />
        <div style={{ marginTop: 16 }}><Wordmark lg /></div>
        <div className="anno" style={{ marginTop: 16 }}>The flag-globe is the one place color lives. Paired with the SATEVA wordmark (Inter 600, tracked) as a lockup in app bars; the globe alone is the Welcome hero.</div>
      </div>
      <div className="panel-dark panel center" style={{ minHeight: 220, color: "#fff" }}>
        <LogoGlobe size={120} />
        <div style={{ marginTop: 16 }}><span className="wordmark lg" style={{ color: "#fff" }}>SATEVA</span></div>
        <div className="anno" style={{ marginTop: 16, color: "#999" }}>On dark, the globe sits on black with no plate; the wordmark inverts to white. The mark carries color so the UI around it stays strictly monochrome.</div>
      </div>
    </div>
  </section>
);

window.Foundations = Foundations;
