/* global React, Icon, Button, PLANS, Wordmark */
const { useState: useStateOB, useEffect: useEffectOB } = React;

const OB_STEPS = [
  { key: "language", num: "1" },
  { key: "plan",     num: "2" },
  { key: "info",     num: "3" },
  { key: "location", num: "4" },
  { key: "vpn",      num: "5" },
  { key: "review",   num: "6" },
];

const LANGUAGES = [
  { code: "en", native: "English",    name: "English" },
  { code: "es", native: "Español",    name: "Spanish" },
  { code: "fr", native: "Français",   name: "French" },
  { code: "de", native: "Deutsch",    name: "German" },
  { code: "it", native: "Italiano",   name: "Italian" },
  { code: "pt", native: "Português",  name: "Portuguese" },
  { code: "nl", native: "Nederlands", name: "Dutch" },
  { code: "ja", native: "日本語",      name: "Japanese" },
  { code: "ko", native: "한국어",       name: "Korean" },
  { code: "zh", native: "中文",         name: "Chinese" },
  { code: "ar", native: "العربية",      name: "Arabic" },
  { code: "hi", native: "हिन्दी",        name: "Hindi" },
  { code: "ru", native: "Русский",     name: "Russian" },
];

/* Country codes — flags rendered grayscale to respect the B&W system */
const COUNTRIES = [
  { code: "US", dial: "+1",   flag: "🇺🇸", name: "United States" },
  { code: "GB", dial: "+44",  flag: "🇬🇧", name: "United Kingdom" },
  { code: "CA", dial: "+1",   flag: "🇨🇦", name: "Canada" },
  { code: "FR", dial: "+33",  flag: "🇫🇷", name: "France" },
  { code: "DE", dial: "+49",  flag: "🇩🇪", name: "Germany" },
  { code: "ES", dial: "+34",  flag: "🇪🇸", name: "Spain" },
  { code: "IT", dial: "+39",  flag: "🇮🇹", name: "Italy" },
  { code: "NL", dial: "+31",  flag: "🇳🇱", name: "Netherlands" },
  { code: "JP", dial: "+81",  flag: "🇯🇵", name: "Japan" },
  { code: "KR", dial: "+82",  flag: "🇰🇷", name: "South Korea" },
  { code: "IN", dial: "+91",  flag: "🇮🇳", name: "India" },
  { code: "BR", dial: "+55",  flag: "🇧🇷", name: "Brazil" },
  { code: "MX", dial: "+52",  flag: "🇲🇽", name: "Mexico" },
  { code: "AU", dial: "+61",  flag: "🇦🇺", name: "Australia" },
  { code: "AE", dial: "+971", flag: "🇦🇪", name: "United Arab Emirates" },
  { code: "SG", dial: "+65",  flag: "🇸🇬", name: "Singapore" },
];

const PLAN_CATS = [
  { key: "all",   label: "All" },
  { key: "hours", label: "Hourly" },
  { key: "days",  label: "Daily +" },
];

/* ---- Top stepper: numbers become checks as steps complete ---- */
const Stepper = ({ index, done }) => (
  <div className="stepper">
    {OB_STEPS.map((s, i) => {
      const isDone = done.includes(i);
      const state = isDone ? "done" : i === index ? "current" : "pending";
      return (
        <React.Fragment key={s.key}>
          <div className="stepper-node" data-state={state}>
            <span className="sn-circle">{isDone ? <Icon name="check" size={13} /> : s.num}</span>
          </div>
          {i < OB_STEPS.length - 1 && <span className="stepper-bar" data-on={isDone ? "true" : "false"} />}
        </React.Fragment>
      );
    })}
  </div>
);

/* ---- Selectable plan row ---- */
const PlanPick = ({ p, selected, onTap }) => (
  <div className="plan-pick" data-selected={selected ? "true" : "false"} onClick={onTap}>
    <div className="col">
      <div className="t-body-em tnum">{p.data} · {p.time}</div>
      <div className="t-caption muted tnum" style={{ marginTop: 2 }}>{p.price}</div>
    </div>
    <span className="radio">{selected && <Icon name="check" size={14} />}</span>
  </div>
);

/* ---- Country picker sheet (searchable) ---- */
const CountrySheet = ({ current, onPick, onClose }) => {
  const [q, setQ] = useStateOB("");
  const list = COUNTRIES.filter((c) =>
    (c.name + " " + c.dial + " " + c.code).toLowerCase().includes(q.toLowerCase().trim()));
  return (
    <>
      <div className="sheet-scrim" onClick={onClose} />
      <div className="sheet">
        <div className="sheet-handle" />
        <div className="t-subheading">Select country</div>
        <div style={{ height: 14 }} />
        <div className="search-field">
          <Icon name="search" size={16} />
          <input placeholder="Search country or code" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button className="search-clear" onClick={() => setQ("")}><Icon name="x" size={14} /></button>}
        </div>
        <div style={{ height: 8 }} />
        <div className="cc-list">
          {list.map((c) => (
            <button key={c.code} className="cc-row" data-active={c.code === current.code} onClick={() => onPick(c)}>
              <span className="flag">{c.flag}</span>
              <span className="cc-name t-body">{c.name}</span>
              <span className="t-caption muted tnum">{c.dial}</span>
              {c.code === current.code && <span className="cc-check"><Icon name="check" size={15} /></span>}
            </button>
          ))}
          {list.length === 0 && <div className="t-caption muted" style={{ padding: "18px 4px" }}>No matches for “{q}”.</div>}
        </div>
      </div>
    </>
  );
};

/* ---- Permission step body (location / VPN) ---- */
const PermBody = ({ icon, title, desc, state }) => (
  <div className="center col" style={{ flex: 1, justifyContent: "center", gap: 0, padding: "0 8px" }}>
    <div className="perm-icon" data-granted={state === "granted" ? "true" : "false"}>
      {state === "granted"
        ? <span className="grant-check"><Icon name="check" size={40} /></span>
        : <Icon name={icon} size={56} />}
    </div>
    <div style={{ height: 24 }} />
    <div className="t-subheading">{state === "granted" ? "Allowed" : title}</div>
    <div style={{ height: 8 }} />
    <div className="t-caption muted" style={{ maxWidth: 230, lineHeight: 1.5 }}>{desc}</div>
  </div>
);

/* ---- Register / login sequence after Start ---- */
const REG_STEPS = ["Creating account", "Signing in", "Activating plan", "Connecting"];
const RegRing = ({ pct }) => {
  const r = 36, c = 2 * Math.PI * r;
  return (
    <svg width="84" height="84" viewBox="0 0 84 84" style={{ transform: "rotate(-90deg)" }}>
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--hairline)" strokeWidth="2" />
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--fg)" strokeWidth="2" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
        style={{ transition: "stroke-dashoffset 400ms cubic-bezier(.22,.61,.36,1)" }} />
    </svg>
  );
};
const Registering = ({ onFinish }) => {
  const [n, setN] = useStateOB(0);
  useEffectOB(() => {
    if (n >= REG_STEPS.length) { const t = setTimeout(onFinish, 700); return () => clearTimeout(t); }
    const t = setTimeout(() => setN((x) => x + 1), 820);
    return () => clearTimeout(t);
  }, [n]);
  return (
    <div className="center col" style={{ flex: 1, justifyContent: "center", gap: 0 }}>
      <div className="reg-ring-wrap">
        <RegRing pct={n / REG_STEPS.length} />
        <span className="reg-ring-mark">{n >= REG_STEPS.length ? <Icon name="check" size={28} /> : null}</span>
      </div>
      <div style={{ height: 28 }} />
      <div className="col" style={{ gap: 12, width: 220 }}>
        {REG_STEPS.map((s, i) => {
          const status = i < n ? "done" : i === n ? "inprogress" : "pending";
          return (
            <div key={i} className="step-row" data-on={status !== "pending"}>
              <div className="step-ind" data-status={status} data-celebrate={i < n ? "true" : "false"}>
                <div className="circ" />
                {status === "inprogress" && <span className="arc" />}
                {status === "done" && <span className="mk"><Icon name="check" size={13} /></span>}
              </div>
              <span className="step-label t-body">{s}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============ ONBOARDING FLOW ============ */
const OnboardingFlow = ({ initialIndex = 0, initialDone = [], initialPlanIdx = null,
                          initialLoc = "idle", initialVpn = "idle",
                          initialPhone = "", initialEmail = "", initialPw = "",
                          initialCountry = "US", initialLang = "en",
                          onExit, onFinish }) => {
  const [index, setIndex] = useStateOB(initialIndex);
  const [done, setDone] = useStateOB(initialDone);
  const [planIdx, setPlanIdx] = useStateOB(initialPlanIdx);
  const [query, setQuery] = useStateOB("");
  const [cat, setCat] = useStateOB("all");
  const [lang, setLang] = useStateOB(initialLang);
  const [langQuery, setLangQuery] = useStateOB("");
  const [country, setCountry] = useStateOB(COUNTRIES.find((c) => c.code === initialCountry) || COUNTRIES[0]);
  const [phone, setPhone] = useStateOB(initialPhone);
  const [email, setEmail] = useStateOB(initialEmail);
  const [pw, setPw] = useStateOB(initialPw);
  const [showPw, setShowPw] = useStateOB(false);
  const [ccOpen, setCcOpen] = useStateOB(false);
  const [loc, setLoc] = useStateOB(initialLoc);
  const [vpn, setVpn] = useStateOB(initialVpn);
  const [phase, setPhase] = useStateOB("steps");

  const step = OB_STEPS[index].key;
  const plan = planIdx != null ? PLANS[planIdx] : null;
  const phoneDigits = phone.replace(/\D/g, "");
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const infoValid = phoneDigits.length >= 6 && emailValid && pw.length >= 6;

  const filteredPlans = PLANS.map((p, i) => ({ p, i })).filter(({ p }) => {
    const inCat = cat === "all" || (cat === "hours" ? p.time.includes("hour") : p.time.includes("day"));
    const q = query.trim().toLowerCase();
    const inQ = !q || (p.data + " " + p.time + " " + p.price).toLowerCase().includes(q);
    return inCat && inQ;
  });
  const filteredLangs = LANGUAGES.filter((l) =>
    (l.native + " " + l.name).toLowerCase().includes(langQuery.toLowerCase().trim()));

  const markDone = (i) => setDone((d) => (d.includes(i) ? d : [...d, i]));
  const next = () => { markDone(index); setIndex((i) => Math.min(i + 1, OB_STEPS.length - 1)); };
  const back = () => { if (index > 0) setIndex((i) => i - 1); else onExit && onExit(); };

  const requestPerm = (which) => {
    const set = which === "loc" ? setLoc : setVpn;
    set("requesting");
    setTimeout(() => { set("granted"); setTimeout(next, 850); }, 1000);
  };

  if (phase === "registering") {
    return (
      <div className="col" style={{ flex: 1, minHeight: 0 }}>
        <div className="appbar"><Wordmark /></div>
        <Registering onFinish={onFinish} />
        <div style={{ height: 24 }} />
      </div>
    );
  }

  /* footer button config per step */
  let footer = null;
  if (step === "language")
    footer = <Button disabled={!lang} onClick={next}>Continue</Button>;
  else if (step === "plan")
    footer = <Button disabled={planIdx == null} onClick={next}>Continue</Button>;
  else if (step === "info")
    footer = <Button disabled={!infoValid} onClick={next}>Continue</Button>;
  else if (step === "location")
    footer = <Button disabled={loc === "requesting"} onClick={() => loc === "idle" && requestPerm("loc")}>
      {loc === "idle" ? "Allow location" : loc === "requesting" ? "Requesting…" : "Allowed"}</Button>;
  else if (step === "vpn")
    footer = <Button disabled={vpn === "requesting"} onClick={() => vpn === "idle" && requestPerm("vpn")}>
      {vpn === "idle" ? "Allow VPN" : vpn === "requesting" ? "Requesting…" : "Allowed"}</Button>;
  else if (step === "review")
    footer = <Button onClick={() => setPhase("registering")}>Start</Button>;

  return (
    <div className="col" style={{ flex: 1, minHeight: 0, position: "relative" }}>
      <div className="appbar">
        <span onClick={back} style={{ cursor: "pointer", display: "flex" }}><Icon name="arrowLeft" size={22} /></span>
        <span className="t-caption muted tnum">Step {index + 1} of {OB_STEPS.length}</span>
        <span style={{ width: 22 }} />
      </div>
      <div style={{ paddingTop: 6, paddingBottom: 18 }}><Stepper index={index} done={done} /></div>

      <div className="pad-x col" style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
        {step === "language" && (
          <>
            <div className="t-subheading">Choose your language</div>
            <div className="t-caption muted" style={{ marginTop: 6 }}>You can change this later in Account</div>
            <div style={{ height: 16 }} />
            <div className="search-field">
              <Icon name="search" size={16} />
              <input placeholder="Search language" value={langQuery} onChange={(e) => setLangQuery(e.target.value)} />
              {langQuery && <button className="search-clear" onClick={() => setLangQuery("")}><Icon name="x" size={14} /></button>}
            </div>
            <div style={{ height: 14 }} />
            <div className="ob-scroll col" style={{ flex: 1, minHeight: 0, overflowY: "auto", gap: 10, margin: "0 -2px", padding: "0 2px 4px" }}>
              {filteredLangs.map((l) => (
                <div key={l.code} className="plan-pick" data-selected={lang === l.code ? "true" : "false"} onClick={() => setLang(l.code)}>
                  <div className="col">
                    <div className="t-body-em">{l.native}</div>
                    <div className="t-caption muted" style={{ marginTop: 2 }}>{l.name}</div>
                  </div>
                  <span className="radio">{lang === l.code && <Icon name="check" size={14} />}</span>
                </div>
              ))}
              {filteredLangs.length === 0 && (
                <div className="center col" style={{ padding: "30px 0", gap: 10 }}>
                  <Icon name="search" size={30} />
                  <div className="t-caption muted">No languages match your search</div>
                </div>
              )}
            </div>
          </>
        )}

        {step === "plan" && (
          <>
            <div className="t-subheading">Choose a plan</div>
            <div className="t-caption muted" style={{ marginTop: 6 }}>Pay only for what you need</div>
            <div style={{ height: 16 }} />
            <div className="search-field">
              <Icon name="search" size={16} />
              <input placeholder="Search data or duration" value={query} onChange={(e) => setQuery(e.target.value)} />
              {query && <button className="search-clear" onClick={() => setQuery("")}><Icon name="x" size={14} /></button>}
            </div>
            <div style={{ height: 10 }} />
            <div className="chips">
              {PLAN_CATS.map((c) => (
                <button key={c.key} className="chip-btn" data-active={cat === c.key} onClick={() => setCat(c.key)}>{c.label}</button>
              ))}
            </div>
            <div style={{ height: 14 }} />
            <div className="ob-scroll col" style={{ flex: 1, minHeight: 0, overflowY: "auto", gap: 10, margin: "0 -2px", padding: "0 2px 4px" }}>
              {filteredPlans.map(({ p, i }) => (
                <PlanPick key={i} p={p} selected={planIdx === i} onTap={() => setPlanIdx(i)} />
              ))}
              {filteredPlans.length === 0 && (
                <div className="center col" style={{ padding: "30px 0", gap: 10 }}>
                  <Icon name="search" size={30} />
                  <div className="t-caption muted">No plans match your search</div>
                </div>
              )}
            </div>
          </>
        )}

        {step === "info" && (
          <>
            <div className="t-subheading">Your details</div>
            <div className="t-caption muted" style={{ marginTop: 6 }}>Create your account to continue</div>
            <div style={{ height: 18 }} />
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
            <div style={{ height: 14 }} />
            <label className="field-label">Email</label>
            <div className="field">
              <input type="email" inputMode="email" autoCapitalize="none" placeholder="you@email.com"
                     value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div style={{ height: 14 }} />
            <label className="field-label">Password</label>
            <div className="field pw-field">
              <input type={showPw ? "text" : "password"} placeholder="At least 6 characters"
                     value={pw} onChange={(e) => setPw(e.target.value)} />
              <button className="pw-eye" onClick={() => setShowPw((s) => !s)} aria-label="Toggle password visibility">
                <Icon name={showPw ? "eyeOff" : "eye"} size={18} />
              </button>
            </div>
            <div className="t-micro muted" style={{ marginTop: 8 }} data-on={pw.length >= 6 ? "true" : "false"}>
              Use at least 6 characters.
            </div>
          </>
        )}

        {step === "location" && (
          <PermBody icon="globe" state={loc}
            title="Allow location"
            desc="Sateva uses your location to connect you to the fastest nearby gateway." />
        )}

        {step === "vpn" && (
          <PermBody icon="shield" state={vpn}
            title="Allow VPN"
            desc="A VPN configuration is required to route your device through the secure tunnel." />
        )}

        {step === "review" && (
          <>
            <div className="t-subheading">Review</div>
            <div className="t-caption muted" style={{ marginTop: 6 }}>Confirm and start your connection</div>
            <div style={{ height: 18 }} />
            <div className="review-card">
              <ReviewRow label="Plan" value={plan ? `${plan.data} · ${plan.time}` : "—"} sub={plan ? plan.price : ""} />
              <ReviewRow label="Account" value={`${country.dial} ${phone || "555 0142"}`} sub={email || "you@email.com"} />
              <ReviewRow label="Location" value="Allowed" check />
              <ReviewRow label="VPN" value="Allowed" check last />
            </div>
            <div style={{ height: 16 }} />
            <div className="t-caption muted" style={{ lineHeight: 1.5 }}>
              Tapping Start creates your account, signs you in and activates the plan.
            </div>
          </>
        )}
      </div>

      <div className="pad-x" style={{ paddingTop: 12, paddingBottom: 24 }}>{footer}</div>

      {ccOpen && <CountrySheet current={country}
        onPick={(c) => { setCountry(c); setCcOpen(false); }}
        onClose={() => setCcOpen(false)} />}
    </div>
  );
};

const ReviewRow = ({ label, value, sub, check, last }) => (
  <div className="review-row" data-last={last ? "true" : "false"}>
    <span className="t-caption muted">{label}</span>
    <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span className="col" style={{ alignItems: "flex-end" }}>
        <span className="t-body-em tnum">{value}</span>
        {sub && <span className="t-micro muted tnum" style={{ whiteSpace: "nowrap" }}>{sub}</span>}
      </span>
      {check && <span className="review-check"><Icon name="check" size={13} /></span>}
    </span>
  </div>
);

Object.assign(window, { OnboardingFlow, COUNTRIES, CountrySheet });
