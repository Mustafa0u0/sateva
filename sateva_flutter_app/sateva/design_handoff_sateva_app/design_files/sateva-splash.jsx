/* global React */
const { useEffect: useEffectSP } = React;

/* ============ SPLASH SCREEN ============
   iOS launch-style: 3D globe entrance + orbital float, monochrome ambient
   background (rings, glow, drifting motes), letter-revealed wordmark, then
   hands off to Welcome. Color lives only in the globe. */
const SplashScreen = ({ live = false, onDone }) => {
  useEffectSP(() => {
    if (!live) return;
    const t = setTimeout(() => onDone && onDone(), 3600);
    return () => clearTimeout(t);
  }, [live]);

  const motes = Array.from({ length: 14 });

  return (
    <div className="splash" onClick={() => live && onDone && onDone()}>
      {/* ambient background */}
      <div className="splash-bg">
        <span className="sbg-glow" />
        <span className="sbg-ripple r1" />
        <span className="sbg-ripple r2" />
        <span className="sbg-ripple r3" />
        <div className="splash-motes">
          {motes.map((_, i) => (
            <span key={i} className="mote" style={{
              left: (7 + (i * 6.4) % 86) + "%",
              top: (12 + (i * 37) % 76) + "%",
              animationDelay: (i * 0.37) + "s",
              animationDuration: (3.4 + (i % 5) * 0.6) + "s",
              transform: `scale(${0.6 + (i % 4) * 0.22})`,
            }} />
          ))}
        </div>
      </div>

      {/* hero stage */}
      <div className="splash-stage">
        <div className="splash-orbit">
          <span className="o-ring oa"><span className="o-node" /></span>
          <span className="o-ring ob"><span className="o-node nb" /></span>
          <span className="globe-halo" />
          <div className="globe-enter">
            <img className="splash-globe" src="assets/sateva-globe.png" alt="Sateva" />
          </div>
        </div>

        <div className="splash-word" aria-label="Sateva">
          {"SATEVA".split("").map((c, i) => (
            <span key={i} style={{ animationDelay: (1000 + i * 75) + "ms" }}>{c}</span>
          ))}
        </div>
        <div className="splash-tag">Fast internet, anywhere you go</div>
      </div>

      <div className="splash-loader">
        <span style={{ animationDelay: "0ms" }} />
        <span style={{ animationDelay: "160ms" }} />
        <span style={{ animationDelay: "320ms" }} />
      </div>
    </div>
  );
};

window.SplashScreen = SplashScreen;
