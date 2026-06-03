/* global React */
// SATEVA icon set — outlined, stroke 1.5. Filled variants for active state only.

const Svg = ({ size = 24, children, fill = "none", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill}
       stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
       style={style} aria-hidden="true">
    {children}
  </svg>
);

const Icon = ({ name, size = 24, fill = "none", style }) => {
  const p = {
    power: <><path d="M12 3v9" /><path d="M6.4 6.4a8 8 0 1 0 11.2 0" /></>,
    powerFilled: <><circle cx="12" cy="12" r="9" fill="currentColor" stroke="none" /></>,
    chevronRight: <path d="m9 5 7 7-7 7" />,
    bolt: <path d="M13 2 4.5 13.5H11l-1 8.5L19.5 10H13l0-8Z" />,
    cloudOff: <><path d="m2 2 20 20" /><path d="M5.8 10A5 5 0 0 0 7 19h9a4 4 0 0 0 1.5-.3" /><path d="M9.5 5.5A5 5 0 0 1 18 9a4 4 0 0 1 1.2 7.5" /></>,
    wifiOff: <><path d="m2 2 20 20" /><path d="M8.5 16.5a5 5 0 0 1 7 0" /><path d="M2 8.8a16 16 0 0 1 5-3" /><path d="M22 8.8a16 16 0 0 0-9-3.6" /><path d="M5 12.5a11 11 0 0 1 3-1.9" /><path d="M19 12.5a11 11 0 0 0-3.6-2.3" /><path d="M12 20h.01" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z" /></>,
    arrowLeft: <><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></>,
    check: <path d="m4 12 5 5L20 6" />,
    x: <><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>,
    home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.2 9.2a3 3 0 0 1 5.6 1.3c0 2-3 2.5-3 4.5" /><path d="M12 18h.01" /></>,
    shield: <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />,
    signOut: <><path d="M9 21H5V3h4" /><path d="M16 16l5-4-5-4" /><path d="M21 12H9" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    data: <><path d="M3 6h18" /><path d="M3 12h18" /><path d="M3 18h18" /></>,
    language: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3c2.5 2.4 4 5.6 4 9s-1.5 6.6-4 9c-2.5-2.4-4-5.6-4-9s1.5-6.6 4-9Z" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 7 8.5 6 8.5-6" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>,
    eyeOff: <><path d="m2 2 20 20" /><path d="M6.7 6.7C4 8.3 2 12 2 12s3.5 7 10 7c2 0 3.7-.6 5.2-1.5" /><path d="M9.5 5.4A9.6 9.6 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.4 3.3" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
    chevronDown: <path d="m5 9 7 7 7-7" />,
  }[name] || null;
  return <Svg size={size} fill={name === "powerFilled" ? "currentColor" : fill} style={style}>{p}</Svg>;
};

window.Icon = Icon;
window.Svg = Svg;
