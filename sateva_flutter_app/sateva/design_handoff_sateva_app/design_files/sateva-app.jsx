/* global React, ReactDOM, Foundations, Components, Phone, WelcomeScreen, SignInScreen,
   PlansScreen, SignUpSheet, AutoSetupScreen, HomeScreen, AccountScreen, SplashScreen, SETUP_STEPS, PLANS,
   useTweaks, TweaksPanel, TweakSection, TweakRadio, TweakSelect, TweakToggle, PowerButton */
const { useState, useEffect, useRef } = React;

/* ---------- Screen gallery block: light + dark + extra states ---------- */
const ScreenBlock = ({ num, name, purpose, frames, notes }) => (
  <div style={{ marginBottom: 64 }}>
    <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginBottom: 6 }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: "#bbb", fontFamily: "'SF Mono',monospace" }}>{num}</span>
      <h3 style={{ fontSize: 22, fontWeight: 600, letterSpacing: "-0.02em", margin: 0, color: "#000" }}>{name}</h3>
    </div>
    <p style={{ fontSize: 14.5, color: "#666", margin: "0 0 26px", maxWidth: 640, lineHeight: 1.55 }}>{purpose}</p>
    <div className="frames-row">
      {frames.map((f, i) => (
        <Phone key={i} theme={f.theme} density={f.density || "ios"} time={f.time} label={f.label} reduce={f.reduce}>
          {f.node}
        </Phone>
      ))}
    </div>
    {notes && (
      <div style={{ marginTop: 24, display: "flex", gap: 10, flexWrap: "wrap", maxWidth: 760 }}>
        {notes.map((n, i) => (
          <span key={i} style={{ fontSize: 12, color: "#777", background: "#fff", border: "1px solid #e6e6e6",
            borderRadius: 999, padding: "6px 13px" }}>{n}</span>
        ))}
      </div>
    )}
  </div>
);

const Screens = () => (
  <section className="section" id="screens">
    <div className="section-head">
      <div className="section-num">03 — Screens</div>
      <h2>Screens</h2>
      <p>Every screen in light and dark, with notable states. Each uses roughly a third of the available canvas and is confident in that restraint.</p>
    </div>

    <ScreenBlock num="01" name="Splash" frames={[
      { label: "Light", theme: "light", node: <SplashScreen /> },
      { label: "Dark",  theme: "dark",  node: <SplashScreen /> },
    ]} purpose="The launch moment. The flag-globe makes a 3D entrance and floats inside two orbital rings over a quiet, monochrome field of expanding rings and drifting motes; the wordmark reveals letter-by-letter, then it hands off to Welcome. Color appears only in the globe — the ambient motion stays black-and-white. Plays live in the frames above and in the Live preview (Screen → splash)."
      notes={["Globe: 3D scale-in + orbital float", "Background: ripple rings, glow, motes", "Wordmark: 75ms letter stagger", "Auto-advances to Welcome (~3.6s); tap to skip"]} />

    <ScreenBlock num="02" name="Welcome" frames={[
      { label: "Light", theme: "light", node: <WelcomeScreen /> },
      { label: "Dark",  theme: "dark",  node: <WelcomeScreen /> },
    ]} purpose="First-launch front door — states the value in five words and routes the user to a plan or to sign-in. Shown once, gated by an onboarding flag."
      notes={["Hero: 60s rotation + 4s breathing", "Entrance stagger 0→400ms, 12px rise", "Get started → guided flow", "Sign in underlined"]} />

    <ScreenBlock num="03" name="Get started — guided flow" frames={[
      { label: "1 · Language", theme: "light", node: <OnboardingFlow initialIndex={0} /> },
      { label: "2 · Choose plan", theme: "light", node: <OnboardingFlow initialIndex={1} initialDone={[0]} initialPlanIdx={1} /> },
      { label: "3 · Your details", theme: "light", node: <OnboardingFlow initialIndex={2} initialDone={[0,1]} initialPlanIdx={1} initialPhone="555 0142" initialEmail="maya@email.com" initialPw="trip2024" /> },
      { label: "4 · Allow location", theme: "light", node: <OnboardingFlow initialIndex={3} initialDone={[0,1,2]} initialPlanIdx={1} initialPhone="555 0142" initialEmail="maya@email.com" initialPw="trip2024" /> },
      { label: "5 · Allow VPN", theme: "light", node: <OnboardingFlow initialIndex={4} initialDone={[0,1,2,3]} initialPlanIdx={1} initialPhone="555 0142" initialEmail="maya@email.com" initialPw="trip2024" initialLoc="granted" /> },
      { label: "6 · Review", theme: "light", node: <OnboardingFlow initialIndex={5} initialDone={[0,1,2,3,4]} initialPlanIdx={1} initialPhone="555 0142" initialEmail="maya@email.com" initialPw="trip2024" initialLoc="granted" initialVpn="granted" /> },
    ]} purpose="The path after Get started — six stepped screens, each completing with a checkmark in the top stepper. Pick a language, search and filter the catalog to choose a plan, create an account (phone with country-code picker, email and password), allow location, allow VPN, then review. Tapping Start registers, signs in and lands the user on a live, connected Home. Fully interactive in the Live preview below."
      notes={["Language picker: 13 languages, searchable", "Plan search + Hourly/Daily filter chips", "Account: country code, email, masked password", "Permission: Allow → requesting → ✓ auto-advance", "Start → register/login ring → Home"]} />

    <ScreenBlock num="04" name="Sign-in" frames={[
      { label: "Light", theme: "light", node: <SignInScreen /> },
      { label: "Dark",  theme: "dark",  node: <SignInScreen /> },
      { label: "Error state", theme: "light", node: <SignInScreen error /> },
    ]} purpose="Returning users authenticate with phone + password. Same country-code picker and masked password as account creation — no separate vocabulary."
      notes={["Country-code picker (grayscale flags)", "Password: masked, show/hide toggle", "Invalid password: shake + message", "Field focus: hairline → black 150ms"]} />

    <ScreenBlock num="05" name="Plans" frames={[
      { label: "Light", theme: "light", node: <PlansScreen mode="list" /> },
      { label: "Dark",  theme: "dark",  node: <PlansScreen mode="list" /> },
      { label: "First load", theme: "light", node: <PlansScreen mode="loading" /> },
      { label: "Catalog failed", theme: "light", node: <PlansScreen mode="empty" /> },
    ]} purpose="The catalog. Pay-as-you-go data plans, cheapest first, two lines each. Reachable without an account so price discovery has zero friction."
      notes={["Skeleton shimmer 1.2s on first load", "Cards stagger 60ms / 250ms", "Pull-to-refresh: 2px fill → spinner", "Tap: scale 0.98 + haptic"]} />

    <ScreenBlock num="06" name="Sign-up sheet" frames={[
      { label: "Light", theme: "light", node: <SignUpSheet plan={PLANS[1]} /> },
      { label: "Dark",  theme: "dark",  node: <SignUpSheet plan={PLANS[1]} agreed /> },
    ]} purpose="Tapping a plan while logged-out raises a sheet that captures phone, password and consent, then hands off to PayPal — account creation and purchase in one motion."
      notes={["Spring up 260ms + backdrop fade", "Field stagger after open settles", "Checkbox: scale-in check 200ms", "Continue disabled until consent"]} />

    <ScreenBlock num="07" name="Auto-setup — repeat purchase" frames={[
      { label: "In progress", theme: "light", node: <AutoSetupScreen done={2} /> },
      { label: "Complete", theme: "dark", node: <AutoSetupScreen done={5} celebrate /> },
      { label: "Failure", theme: "light", node: <AutoSetupScreen done={2} failed /> },
    ]} purpose="The same provisioning ring, reused when an already-onboarded user buys another plan. Five visible steps keep the post-PayPal wait feeling like progress, then drops them onto Home."
      notes={["Ring fills clockwise per step", "In-progress: rotating 90° arc", "Done: check path 300ms", "Complete: all pulse + ring overshoot", "Fail: X + Retry slides in, rows → 50%"]} />

    <ScreenBlock num="08" name="Home — Connected" frames={[
      { label: "Light", theme: "light", node: <HomeScreen state="connected" /> },
      { label: "Dark",  theme: "dark",  node: <HomeScreen state="connected" /> },
    ]} purpose="The home base when the tunnel is live. One enormous power control, two honest stat cards, nothing else competing for attention."
      notes={["3 ripple rings, phased 800ms", "Quota fills 0→64% over 700ms", "Tap power → disconnect"]} />

    <ScreenBlock num="09" name="Home — Paused" frames={[
      { label: "Light", theme: "light", node: <HomeScreen state="paused" /> },
      { label: "Dark",  theme: "dark",  node: <HomeScreen state="paused" /> },
    ]} purpose="Active plan, tunnel off. The power button hollows out and a Reconnect button appears — the single obvious next action."
      notes={["Power: outlined, no rings", "Tap-down fills momentarily", "Reconnect pulses once on entry"]} />

    <ScreenBlock num="10" name="Home — No plan" frames={[
      { label: "Light", theme: "light", node: <HomeScreen state="noplan" /> },
      { label: "Dark",  theme: "dark",  node: <HomeScreen state="noplan" /> },
    ]} purpose="No active voucher. A calm empty state that names the situation and offers exactly one route out: browse plans."
      notes={["Icon fade-pulse 0.85→1.0 over 4s", "Stagger fade-up on entry"]} />

    <ScreenBlock num="11" name="Home — Expired" frames={[
      { label: "Light", theme: "light", node: <HomeScreen state="expired" /> },
      { label: "Dark",  theme: "dark",  node: <HomeScreen state="expired" /> },
    ]} purpose="Most recent plan lapsed. A faded, struck-through record of the old plan sits above renew / choose-new actions so re-purchase is one tap."
      notes={["Expired card at 50%, strikethrough", "Renew (primary) + Choose new (ghost)"]} />

    <ScreenBlock num="12" name="Account" frames={[
      { label: "Light", theme: "light", node: <AccountScreen /> },
      { label: "Dark",  theme: "dark",  node: <AccountScreen /> },
    ]} purpose="Identity and housekeeping. Dense but calm — editable profile rows, support links, and a sign-out treated as destructive through copy, not color."
      notes={["Avatar spring 0.8→1.0 (320ms)", "Edit row expands field (200ms)", "Sign out = ghost, not red"]} />
  </section>
);

/* ---------- Interactive live preview, driven by Tweaks ---------- */
const LivePreview = ({ t, setTweak }) => {
  const [conn, setConn] = useState(t.connection);
  const [sheet, setSheet] = useState(false);
  const [setupDone, setSetupDone] = useState(0);
  const [route, setRoute] = useState(t.screen); // internal nav: tweak screens + "onboard"

  useEffect(() => { setConn(t.connection); }, [t.connection]);
  // tweak screen change resets internal navigation
  useEffect(() => { setRoute(t.screen); setSheet(false); }, [t.screen]);

  // auto-advance the setup animation when that screen is shown
  useEffect(() => {
    if (route !== "autosetup") return;
    setSetupDone(0);
    const id = setInterval(() => setSetupDone((d) => (d >= 5 ? 0 : d + 1)), 900);
    return () => clearInterval(id);
  }, [route]);

  const tapPower = () => {
    if (conn === "connected") setConn("paused");
    else { setConn("connecting"); setTimeout(() => setConn("connected"), 1100); }
  };
  const go = (tab) => { setSheet(false); setRoute(tab); };

  let node;
  switch (route) {
    case "splash":   node = <SplashScreen live onDone={() => setRoute("welcome")} />; break;
    case "welcome":  node = <WelcomeScreen onStart={() => setRoute("onboard")} onSignIn={() => setRoute("signin")} />; break;
    case "onboard":  node = <OnboardingFlow
      onExit={() => setRoute("welcome")}
      onFinish={() => { setConn("connected"); setRoute("home"); }} />; break;
    case "signin":   node = <SignInScreen onNav={go} />; break;
    case "plans":    node = sheet
      ? <SignUpSheet plan={PLANS[1]} />
      : <PlansScreen mode="list" onTapPlan={() => setSheet(true)} onNav={go} />; break;
    case "autosetup":node = <AutoSetupScreen done={setupDone} celebrate={setupDone === 5} />; break;
    case "account":  node = <AccountScreen onNav={go} />; break;
    default:         node = <HomeWithLivePower state={conn} onTapPower={tapPower} onNav={go} />;
  }

  const liveLabel = route === "onboard" ? `get started · ${t.theme}` : `${route} · ${t.theme}`;

  return (
    <section className="section" id="live">
      <div className="section-head">
        <div className="section-num">04 — Live preview</div>
        <h2>Live preview</h2>
        <p>One real device, driven by the Tweaks panel (top-right). Set <strong>Screen → welcome</strong> and tap <strong>Get started</strong> to walk the full guided flow — choose plan, set a PIN, allow location &amp; VPN, review, then Start registers, signs in and drops you on a live Home. Or flip theme, connection state, safe-area and reduce-motion directly.</p>
      </div>
      <div style={{ display: "flex", justifyContent: "center", padding: "12px 0 8px" }}>
        <Phone theme={t.theme} density={t.density} reduce={t.reduce} animate={!t.reduce} time="9:41"
               label={liveLabel}>
          {node}
        </Phone>
      </div>
    </section>
  );
};

/* Home variant with a tappable power button for the live preview */
const HomeWithLivePower = ({ state, onTapPower, onNav }) => {
  if (state === "noplan" || state === "expired") return <HomeScreen state={state} onNav={onNav} />;
  return (
    <div className="col" style={{ flex: 1, minHeight: 0 }}>
      <div className="appbar"><Wordmark />
        <span className="pill"><span className={"pdot " + (state === "connected" ? "filled" : "hollow")} />
          {state === "connected" ? "Connected" : state === "connecting" ? "Connecting" : "Paused"}</span>
      </div>
      <div className="col" style={{ flex: 1, alignItems: "center" }}>
        <div style={{ height: 16 }} />
        <PowerButton state={state} onTap={onTapPower} />
        <div style={{ height: 16 }} />
        <div className="t-caption muted">{state === "connected" ? "Tap to disconnect" : state === "connecting" ? "Connecting…" : "Tap to connect"}</div>
        <div style={{ height: 32 }} />
        <div className="pad-x col" style={{ width: "100%", gap: "var(--s16)" }}>
          <div className="stat-card"><div className="lbl t-caption">Data left</div><div className="val t-body-em tnum">3.2 GB / 5 GB</div><div style={{ marginTop: "var(--s12)" }}><div className="quota"><div className="fill" style={{ width: "64%" }} /></div></div></div>
          <div className="stat-card"><div className="lbl t-caption">Time left</div><div className="val t-body-em tnum">21h 34m</div></div>
          {state === "paused" && <button className="btn btn-primary" onClick={onTapPower}>Reconnect</button>}
        </div>
        <div style={{ flex: 1 }} />
      </div>
      <BottomTabs active="Home" onNav={onNav} />
    </div>
  );
};

/* ---------- App ---------- */
const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "screen": "splash",
  "theme": "light",
  "connection": "connected",
  "density": "ios",
  "reduce": false
}/*EDITMODE-END*/;

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  return (
    <div className="doc">
      <header className="doc-hero">
        <div className="eyebrow">Sateva · Visual design system</div>
        <h1>Premium utility,<br/>in strict black &amp; white.</h1>
        <p>Sateva sells data plans for a portable Wi-Fi hotspot. This is the visual layer over the shipped Flutter structure — typography, density, hierarchy and motion for a tool that gets travelers online fast and stays out of the way.</p>
        <p>The brief is locked: no color, no mascots, no ornament. Personality comes entirely from type, spacing, precision of motion and restraint — the register of Mullvad and Linear, never a lifestyle app.</p>
        <div className="lede-note">
          The colorful flag-globe is the brand's one source of color — it leads the Welcome screen and pairs with the wordmark across app bars. Everything else stays strictly monochrome so the mark always reads as the focal point. One deliberate call, flagged for you: dark-mode hairlines use a subtle translucent white rather than the literal <code className="tok">#E5E5E5</code>, which reads as a bright outline on pure black. Reversible — say the word.
        </div>
      </header>

      <Foundations />
      <Components />
      <Screens />
      <LivePreview t={t} setTweak={setTweak} />

      <footer style={{ paddingTop: 72, marginTop: 56, borderTop: "1px solid #e0e0e0", color: "#999", fontSize: 13 }}>
        Sateva — animated splash · 11 screens · a guided onboarding flow · 11 components · light + dark. The flag-globe carries the color; everything else is black, white, and the space between.
      </footer>

      <TweaksPanel>
        <TweakSection label="Preview" />
        <TweakSelect label="Screen" value={t.screen}
          options={["splash","welcome","onboard","signin","plans","autosetup","home","account"]}
          onChange={(v) => setTweak("screen", v)} />
        <TweakSelect label="Connection (Home)" value={t.connection}
          options={["connected","paused","connecting","noplan","expired"]}
          onChange={(v) => setTweak("connection", v)} />
        <TweakSection label="Appearance" />
        <TweakRadio label="Theme" value={t.theme} options={["light","dark"]}
          onChange={(v) => setTweak("theme", v)} />
        <TweakRadio label="Safe-area" value={t.density} options={["ios","android"]}
          onChange={(v) => setTweak("density", v)} />
        <TweakToggle label="Reduce motion" value={t.reduce}
          onChange={(v) => setTweak("reduce", v)} />
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
