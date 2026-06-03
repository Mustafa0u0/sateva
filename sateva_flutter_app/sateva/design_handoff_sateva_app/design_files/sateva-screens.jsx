/* global React, Icon, Wordmark, HeroSphere, Button, StatusPill, QuotaBar, PlanCard, PinInput, PowerButton, StatCard, Avatar */
const Sp = ({ h }) => <div style={{ height: h, flex: "none" }} />;
const Flex = () => <div style={{ flex: 1 }} />;

/* ============ 1. WELCOME ============ */
const WelcomeScreen = ({ onStart, onSignIn }) => (
  <div className="col" style={{ flex: 1, minHeight: 0, padding: "0 24px" }}>
    <Sp h={28} />
    <div className="center"><LogoGlobe size={156} /></div>
    <Sp h={22} />
    <div className="center"><span className="wordmark lg" style={{ fontSize: 26 }}>SATEVA</span></div>
    <Sp h={14} />
    <div className="center t-display">Internet on demand</div>
    <Sp h={8} />
    <div className="center t-body muted">Buy data. Tap connect.</div>
    <Sp h={16} />
    <div className="center">
      <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", border: "0.5px solid var(--hairline)", borderRadius: "12px", padding: "8px 12px", whiteSpace: "nowrap" }}>
        <Icon name="bolt" size={14} /><span className="t-caption muted">Fast internet, anywhere you go</span>
      </span>
    </div>
    <Flex />
    <div><Button onClick={onStart}>Get started</Button></div>
    <Sp h={12} />
    <div className="center t-caption muted">
      Already have an account? <a className="link" onClick={onSignIn}>Sign in</a>
    </div>
    <Sp h={24} />
  </div>
);

/* ============ 2. SIGN-IN ============ */
const SignInScreen = ({ error = false, onNav }) => {
  const C = window.COUNTRIES || [{ code: "US", dial: "+1", flag: "🇺🇸", name: "United States" }];
  const Sheet = window.CountrySheet;
  const [country, setCountry] = React.useState(C[0]);
  const [phone, setPhone] = React.useState("555 0142");
  const [pw, setPw] = React.useState(error ? "trip2024" : "");
  const [showPw, setShowPw] = React.useState(false);
  const [ccOpen, setCcOpen] = React.useState(false);
  return (
    <div className="col" style={{ flex: 1, minHeight: 0, position: "relative" }}>
      <div className="appbar" style={{ justifyContent: "flex-start" }}>
        <span onClick={() => onNav && onNav("welcome")} style={{ cursor: "pointer", display: "flex" }}><Icon name="arrowLeft" size={24} /></span>
      </div>
      <div className="pad-x col" style={{ flex: 1 }}>
        <Sp h={16} />
        <div className="t-heading">Welcome back</div>
        <Sp h={8} />
        <div className="t-caption muted">Enter your phone and password</div>
        <Sp h={32} />
        <label className="field-label">Phone number</label>
        <div className="phone-row">
          <button className="cc-btn" onClick={() => setCcOpen(true)}>
            <span className="flag">{country.flag}</span>
            <span className="tnum">{country.dial}</span>
            <Icon name="chevronDown" size={14} />
          </button>
          <input className="ph-input tnum" type="tel" inputMode="numeric" placeholder="555 0142"
                 value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^0-9 ]/g, ""))} />
        </div>
        <Sp h={16} />
        <label className="field-label">Password</label>
        <div className="field pw-field" data-shake={error ? "true" : "false"} style={error ? { borderColor: "var(--fg)" } : undefined}>
          <input type={showPw ? "text" : "password"} placeholder="Your password"
                 value={pw} onChange={(e) => setPw(e.target.value)} />
          <button className="pw-eye" onClick={() => setShowPw((s) => !s)} aria-label="Toggle password visibility">
            <Icon name={showPw ? "eyeOff" : "eye"} size={18} />
          </button>
        </div>
        {error && <div className="field-error">Incorrect password. Try again.</div>}
        <Sp h={24} />
        <Button onClick={() => onNav && onNav("home")}>Sign in</Button>
        <Flex />
        <div className="center t-caption muted"><a className="link" onClick={() => onNav && onNav("plans")}>New here? Browse plans</a></div>
        <Sp h={24} />
      </div>
      {ccOpen && Sheet && <Sheet current={country}
        onPick={(c) => { setCountry(c); setCcOpen(false); }}
        onClose={() => setCcOpen(false)} />}
    </div>
  );
};

/* ============ 3. PLANS (list / loading / empty) ============ */
const PLANS = [
  { data: "3 GB", time: "12 hours", price: "$2.50" },
  { data: "5 GB", time: "24 hours", price: "$4.00" },
  { data: "20 GB", time: "7 days",  price: "$12.00" },
  { data: "50 GB", time: "30 days", price: "$28.00" },
];
const PlansScreen = ({ mode = "list", onTapPlan, onNav }) => (
  <div className="col" style={{ flex: 1, minHeight: 0 }}>
    <div className="appbar"><Wordmark /></div>
    <div className="pad-x" style={{ paddingTop: "var(--s8)" }}>
      <div className="t-heading">Plans</div>
      <Sp h={8} />
      <div className="t-caption muted">Pay only for what you need</div>
    </div>
    <Sp h={20} />
    <div style={{ flex: 1, overflowY: "auto", padding: "0 var(--s16)" }}>
      {mode === "empty" ? (
        <div className="center col" style={{ height: "70%", justifyContent: "center", gap: "var(--s8)" }}>
          <Icon name="cloudOff" size={56} />
          <div className="t-subheading" style={{ marginTop: "var(--s8)" }}>Couldn't load plans</div>
          <div className="t-caption muted">Pull down to retry</div>
        </div>
      ) : mode === "loading" ? (
        <div className="col" style={{ gap: "var(--s12)" }}>
          {[0,1,2,3].map(i => <div key={i} className="skel" style={{ height: 74 }} />)}
        </div>
      ) : (
        <div className="col" style={{ gap: "var(--s12)" }}>
          {PLANS.map((p, i) => (
            <PlanCard key={i} {...p} onTap={() => onTapPlan && onTapPlan(p)} />
          ))}
        </div>
      )}
    </div>
    <BottomTabs active="Plans" onNav={onNav} />
  </div>
);

/* ============ 4. SIGN-UP SHEET (over Plans) ============ */
const SignUpSheet = ({ plan = PLANS[1], agreed = false }) => (
  <div style={{ flex: 1, minHeight: 0, position: "relative" }}>
    <div style={{ filter: "saturate(0)", position: "absolute", inset: 0 }}><PlansScreen /></div>
    <div className="sheet-scrim" />
    <div className="sheet">
      <div className="sheet-handle" />
      <div className="t-subheading">Sign up to buy</div>
      <Sp h={4} />
      <div className="t-caption muted tnum">{plan.data} · {plan.time} · {plan.price}</div>
      <Sp h={24} />
      <label className="field-label">Phone number</label>
      <div className="phone-row">
        <span className="cc-btn"><span className="flag">🇺🇸</span><span className="tnum">+1</span><Icon name="chevronDown" size={14} /></span>
        <span className="ph-input tnum" style={{ display: "flex", alignItems: "center" }}>555 0142</span>
      </div>
      <Sp h={12} />
      <label className="field-label">Password</label>
      <div className="field pw-field">
        <span style={{ color: "var(--fg)", flex: 1, letterSpacing: "0.12em" }}>••••••••</span>
        <span className="pw-eye"><Icon name="eye" size={18} /></span>
      </div>
      <Sp h={16} />
      <div style={{ display: "flex", alignItems: "center", gap: "var(--s12)" }}>
        <span style={{ width: 16, height: 16, borderRadius: 4, border: "var(--hair) solid var(--fg)", flex: "none", display: "grid", placeItems: "center", background: agreed ? "var(--accent)" : "transparent", color: "var(--on-accent)" }}>
          {agreed && <Icon name="check" size={12} />}
        </span>
        <span className="t-caption">I agree to the <a className="link">terms</a></span>
      </div>
      <Sp h={24} />
      <Button disabled={!agreed}>Continue to PayPal</Button>
      <Sp h={12} />
    </div>
  </div>
);

/* ============ 5. AUTO-SETUP ============ */
const SETUP_STEPS = ["Payment confirmed", "Voucher created", "Configuring tunnel", "Activating plan", "Connecting"];
const SetupRing = ({ pct }) => {
  const r = 38, c = 2 * Math.PI * r;
  return (
    <svg width="80" height="80" viewBox="0 0 80 80" style={{ transform: "rotate(-90deg)" }}>
      <circle cx="40" cy="40" r={r} fill="none" stroke="var(--hairline)" strokeWidth="2" />
      <circle cx="40" cy="40" r={r} fill="none" stroke="var(--fg)" strokeWidth="2" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: "stroke-dashoffset 400ms cubic-bezier(.22,.61,.36,1)" }} />
    </svg>
  );
};
const StepIndicator = ({ status, celebrate }) => (
  <div className="step-ind" data-status={status} data-celebrate={celebrate ? "true" : "false"}>
    <div className="circ" />
    {status === "inprogress" && <span className="arc" />}
    {status === "done" && <span className="mk"><Icon name="check" size={13} /></span>}
    {status === "failed" && <span className="mk"><Icon name="x" size={12} /></span>}
  </div>
);
const AutoSetupScreen = ({ done = 2, failed = false, celebrate = false }) => {
  const total = SETUP_STEPS.length;
  const current = Math.min(done, total - 1);
  return (
    <div className="col" style={{ flex: 1, minHeight: 0, alignItems: "center" }}>
      <Flex />
      <div className="setup-ring-wrap">
        <SetupRing pct={done / total} />
        <div className="setup-count t-subheading tnum">{done}/{total}</div>
      </div>
      <Sp h={24} />
      <div className="t-subheading">{failed ? "Couldn't connect" : SETUP_STEPS[current]}</div>
      <Sp h={32} />
      <div className="col" style={{ gap: "var(--s12)", width: "100%", paddingLeft: "24%" }}>
        {SETUP_STEPS.map((s, i) => {
          let status = "pending";
          if (i < done) status = "done";
          else if (i === done) status = failed ? "failed" : "inprogress";
          return (
            <div key={i} className="step-row" data-on={status !== "pending"}>
              <StepIndicator status={status} celebrate={celebrate && status === "done"} />
              <span className="step-label t-body">{s}</span>
            </div>
          );
        })}
      </div>
      <Flex />
      {failed && <div className="pad-x" style={{ width: "100%" }}><Button>Retry</Button></div>}
      <Sp h={24} />
    </div>
  );
};

/* ============ 6–9. HOME (states) ============ */
const HomeScreen = ({ state = "connected", onNav }) => {
  const isActive = state === "connected" || state === "paused" || state === "connecting";
  return (
    <div className="col" style={{ flex: 1, minHeight: 0 }}>
      <div className="appbar">
        <Wordmark />
        {state === "noplan" ? <span className="t-caption muted">No active plan</span> : <StatusPill state={state} />}
      </div>
      {isActive ? (
        <div className="col" style={{ flex: 1, alignItems: "center" }}>
          <Sp h={16} />
          <PowerButton state={state} />
          <Sp h={16} />
          <div className="t-caption muted">
            {state === "connected" ? "Tap to disconnect" : state === "connecting" ? "Connecting…" : "Tunnel is off"}
          </div>
          <Sp h={32} />
          <div className="pad-x col" style={{ width: "100%", gap: "var(--s16)" }}>
            <StatCard label="Data left" value="3.2 GB / 5 GB" quota={64} />
            <StatCard label="Time left" value="21h 34m" />
            {state === "paused" && <Button>Reconnect</Button>}
          </div>
          <Flex />
        </div>
      ) : (
        <div className="col center" style={{ flex: 1, justifyContent: "center", padding: "0 var(--s24)" }}>
          {state === "expired" && (
            <div className="pad-x col" style={{ width: "100%", gap: "var(--s12)", marginBottom: "var(--s32)" }}>
              <PlanCard data="5 GB" time="24 hours" price="Expired May 28" expired />
              <Button>Renew this plan</Button>
              <Button variant="ghost">Choose new plan</Button>
            </div>
          )}
          {state !== "expired" && (
            <>
              <span className="fade-pulse"><Icon name="wifiOff" size={96} /></span>
              <Sp h={16} />
              <div className="t-subheading">You're not connected</div>
              <Sp h={8} />
              <div className="t-caption muted">Pick a plan to get online</div>
              <Sp h={24} />
              <div style={{ width: 200 }}><Button>Browse plans</Button></div>
            </>
          )}
        </div>
      )}
      <BottomTabs active="Home" onNav={onNav} />
    </div>
  );
};

/* ============ 10. ACCOUNT ============ */
const AcctRow = ({ label, value, icon }) => (
  <div className="acct-row">
    <span className="t-body">{label}</span>
    <span className="rv t-body">{value}{icon || <Icon name="chevronRight" size={16} />}</span>
  </div>
);
const AccountScreen = ({ onNav }) => (
  <div className="col" style={{ flex: 1, minHeight: 0 }}>
    <div className="appbar"><Wordmark /></div>
    <div className="pad-x" style={{ paddingTop: "var(--s8)" }}><div className="t-heading">Account</div></div>
    <Sp h={20} />
    <div className="pad-x" style={{ display: "flex", alignItems: "center", gap: "var(--s16)" }}>
      <Avatar initials="MA" />
      <div className="col">
        <span className="t-body-em">Maya Adler</span>
        <span className="t-caption muted tnum">+1 555 0142</span>
      </div>
    </div>
    <Sp h={24} />
    <div className="pad-x col" style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
      <div className="t-caption muted" style={{ letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 4 }}>Profile</div>
      <AcctRow label="Name" value="Maya Adler" />
      <AcctRow label="Email" value="maya@mail.com" />
      <AcctRow label="Language" value="English" />
      <Sp h={20} />
      <div className="t-caption muted" style={{ letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 4 }}>Support</div>
      <AcctRow label="Help" value="" />
      <AcctRow label="Terms & privacy" value="" />
      <Sp h={20} />
      <Button variant="ghost">Sign out</Button>
      <Sp h={16} />
      <div className="center t-micro muted">Sateva 1.0.0</div>
      <Sp h={8} />
    </div>
    <BottomTabs active="Account" onNav={onNav} />
  </div>
);

const BottomTabs = ({ active, onNav }) => (
  <div className="tabbar">
    {[["Home","home"],["Plans","layers"],["Account","user"]].map(([l,ic]) => (
      <button key={l} className="tb" data-active={l === active} onClick={() => onNav && onNav(l.toLowerCase())}>
        <Icon name={ic} size={22} /><span>{l}</span>
      </button>
    ))}
  </div>
);

Object.assign(window, {
  WelcomeScreen, SignInScreen, PlansScreen, SignUpSheet, AutoSetupScreen,
  HomeScreen, AccountScreen, BottomTabs, SETUP_STEPS, PLANS,
});
