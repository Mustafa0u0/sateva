/* global React, Icon, Button, StatusPill, QuotaBar, PlanCard, PinInput, PowerButton, StatCard, Avatar */

/* a themed mini-surface to mount a component specimen on */
const Surface = ({ theme = "light", children, pad = 24, h }) => (
  <div className="scene" data-theme={theme} data-density="ios"
       style={{ background: "var(--bg)", color: "var(--fg)", borderRadius: 14,
                border: theme === "dark" ? "1px solid #000" : "1px solid #e4e4e4",
                padding: pad, minHeight: h, display: "flex", flexDirection: "column",
                justifyContent: "center", gap: 16 }}>
    {children}
  </div>
);

const CompRow = ({ name, spec, render, h = 150 }) => (
  <div style={{ display: "grid", gridTemplateColumns: "230px 1fr 1fr", gap: 16, alignItems: "stretch", marginBottom: 16 }}>
    <div style={{ paddingTop: 4 }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: "#000" }}>{name}</div>
      <div className="anno" style={{ marginTop: 8 }}>{spec}</div>
    </div>
    <Surface theme="light" h={h}>{render("light")}</Surface>
    <Surface theme="dark" h={h}>{render("dark")}</Surface>
  </div>
);

const Components = () => (
  <section className="section" id="components">
    <div className="section-head">
      <div className="section-num">02 — Components</div>
      <h2>Components</h2>
      <p>The primitives, built once and reused on every screen. Each inverts cleanly between light and dark — filled black on white becomes filled white on black. Color appears only in the brand globe.</p>
    </div>

    <CompRow name="SatevaButton"
      spec="Primary (filled), Ghost (0.5px border). Sizes lg 48 / md 40 / sm 32. Text 15/500, radius 10. Press scale 0.97, release elasticOut."
      render={() => (<><Button>Primary</Button><Button variant="ghost">Ghost</Button><div style={{ display: "flex", gap: 8 }}><Button size="sm" style={{ width: "auto" }}>sm</Button><Button size="md" variant="ghost" style={{ width: "auto" }}>md</Button></div></>)}
      h={210}
    />
    <CompRow name="SatevaTextField"
      spec="48 tall, radius 10, hairline border. Empty: gray border. Focus: black border (150ms). Error: black border + message below (never red)."
      render={() => (<>
        <div><label className="field-label">Email</label><div className="field" data-focus="true"><input type="email" defaultValue="maya@email.com" readOnly style={{ flex: 1, border: "none", background: "transparent", color: "var(--fg)", outline: "none", fontFamily: "inherit", fontSize: "var(--t-body)" }} /></div></div>
        <div><label className="field-label">Email</label><div className="field" style={{ borderColor: "var(--fg)" }}><span className="ph">name@</span></div><div className="field-error">Enter a valid email.</div></div>
      </>)}
      h={210}
    />
    <CompRow name="PhoneField — country code"
      spec="Phone row joins a country picker (grayscale flag + dial code + chevron) to the number input. Tapping the flag opens the searchable country sheet. Flags are the lone exception desaturated to fit the B&W system."
      render={() => (<div style={{ width: "100%" }}>
        <label className="field-label">Phone number</label>
        <div className="phone-row">
          <span className="cc-btn"><span className="flag">🇺🇸</span><span className="tnum">+1</span><Icon name="chevronDown" size={14} /></span>
          <span className="ph-input tnum" style={{ display: "flex", alignItems: "center" }}>555 0142</span>
        </div>
      </div>)}
      h={150}
    />
    <CompRow name="PasswordField"
      spec="Replaces the old PIN. Masked by default, show/hide eye toggle, min 6 characters. Same 48-tall field; eye is a 36² ghost button on the right."
      render={() => (<div className="col" style={{ width: "100%", gap: 14 }}>
        <div><label className="field-label">Password</label><div className="field pw-field"><span style={{ flex: 1, letterSpacing: "0.14em", color: "var(--fg)" }}>••••••••</span><span className="pw-eye"><Icon name="eye" size={18} /></span></div></div>
        <div><label className="field-label">Password (revealed)</label><div className="field pw-field"><span style={{ flex: 1, color: "var(--fg)" }}>trip2024</span><span className="pw-eye"><Icon name="eyeOff" size={18} /></span></div></div>
      </div>)}
      h={210}
    />
    <CompRow name="SearchField &amp; filters"
      spec="Search field (surface fill, leading magnifier, clear button) over pill filter chips. Active chip fills black. Used to search the plan catalog, the country list and languages."
      render={() => (<div className="col" style={{ width: "100%", gap: 12 }}>
        <div className="search-field"><Icon name="search" size={16} /><span style={{ flex: 1, color: "var(--muted)" }}>Search data or duration</span></div>
        <div className="chips"><span className="chip-btn" data-active="true">All</span><span className="chip-btn">Hourly</span><span className="chip-btn">Daily +</span></div>
      </div>)}
      h={170}
    />
    <CompRow name="Stepper"
      spec="Top-of-flow progress for the 6-step onboarding. Numbers become filled checks on completion (300ms pop); the connector bar fills left-to-right. Current step is outlined."
      render={() => {
        const states = ["done","done","current","pending","pending","pending"];
        return (<div className="stepper" style={{ width: "100%" }}>
          {states.map((st, i) => (
            <React.Fragment key={i}>
              <div className="stepper-node" data-state={st}><span className="sn-circle">{st === "done" ? <Icon name="check" size={13} /> : i + 1}</span></div>
              {i < 5 && <span className="stepper-bar" data-on={st === "done" ? "true" : "false"} />}
            </React.Fragment>
          ))}
        </div>);
      }}
      h={120}
    />
    <CompRow name="PlanCard / PlanPick"
      spec="Display card (chevron) and selectable variant (radio → filled check). Hairline border, radius 12, 16 padding. Data·duration (15/600) over price (muted). Tap scale 0.98 + haptic."
      render={() => (<div className="col" style={{ width: "100%", gap: 12 }}>
        <PlanCard data="5 GB" time="24 hours" price="$4.00" />
        <div className="plan-pick" data-selected="true"><div className="col"><div className="t-body-em tnum">5 GB · 24 hours</div><div className="t-caption muted tnum" style={{ marginTop: 2 }}>$4.00</div></div><span className="radio"><Icon name="check" size={14} /></span></div>
      </div>)}
      h={190}
    />
    <CompRow name="StatusPill"
      spec="Pill, 0.5px border, 11/500, 6px dot. Connected (filled dot) · Paused/Saved (hollow) · Expired (no dot, faded)."
      render={() => (<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><StatusPill state="connected" /><StatusPill state="paused" /><StatusPill state="saved" /><StatusPill state="expired" /></div>)}
    />
    <CompRow name="PowerButton"
      spec="120 circle (96 small). Connected: filled + 3 ripple rings. Paused: outlined. Connecting: rotating ring. Tap target +24px."
      render={() => (<div style={{ display: "flex", gap: 28, justifyContent: "center" }}><PowerButton state="connected" /><PowerButton state="paused" /><PowerButton state="connecting" /></div>)}
      h={210}
    />
    <CompRow name="QuotaBar"
      spec="4 tall, full width. Track border-gray, fill black, both 999 radius. Animates 700ms first render, 300ms on live update."
      render={() => (<div className="col" style={{ gap: 14, width: "100%" }}><QuotaBar pct={64} /><QuotaBar pct={22} /><QuotaBar pct={92} /></div>)}
    />
    <CompRow name="SatevaBottomSheet"
      spec="Drag handle on top, 18px top corners, 24 padding, backdrop 35% black. Spring up 260ms, dismiss by drag-down / backdrop tap. Hosts sign-up, country and plan-detail sheets."
      render={() => (<div style={{ border: "var(--hair) solid var(--hairline)", borderRadius: "18px 18px 0 0", padding: 20, width: "100%" }}><div className="sheet-handle" /><div className="t-subheading">Sign up to buy</div><div className="t-caption muted" style={{ marginTop: 4 }}>5 GB · 24h · $4.00</div></div>)}
      h={170}
    />
    <CompRow name="Skeleton"
      spec="Shimmer block, 1.2s linear loop, gradient sweep surface-gray → border-gray → surface-gray. Used for first-load plan cards."
      render={() => (<div className="col" style={{ gap: 10, width: "100%" }}><div className="skel" style={{ height: 56 }} /><div className="skel" style={{ height: 56 }} /></div>)}
    />
    <CompRow name="Avatar / profile"
      spec="64 circle, filled black, white initials 22/600. Entrance scale 0.8→1.0 spring (easeOutBack, 320ms)."
      render={() => (<div style={{ display: "flex", alignItems: "center", gap: 16 }}><Avatar initials="MA" /><div className="col"><span className="t-body-em">Maya Adler</span><span className="t-caption muted tnum">+1 555 0142</span></div></div>)}
    />
  </section>
);

window.Components = Components;
