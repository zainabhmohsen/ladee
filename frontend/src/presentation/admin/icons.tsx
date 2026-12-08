const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const Icon = {
  home: () => <svg {...base}><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /></svg>,
  pages: () => <svg {...base}><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5M10 13h6M10 17h6" /></svg>,
  menu: () => <svg {...base}><path d="M4 6h16M4 12h16M4 18h10" /></svg>,
  text: () => <svg {...base}><path d="M5 6V4h14v2M12 4v16M9 20h6" /></svg>,
  directory: () => <svg {...base}><circle cx="9" cy="8" r="3.5" /><path d="M3 20c.8-3.5 3.2-5.5 6-5.5s5.2 2 6 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c1.6.8 2.6 2.6 3 5.5" /></svg>,
  groups: () => <svg {...base}><circle cx="8" cy="8" r="3" /><circle cx="16" cy="8" r="3" /><path d="M2.5 19c.6-3 2.8-5 5.5-5s4.9 2 5.5 5M13 14.3c.9-.2 1.9-.3 3-.3 2.7 0 4.9 2 5.5 5" /></svg>,
  phone: () => <svg {...base}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>,
  search: () => <svg {...base}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>,
  external: () => <svg {...base}><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>,
  plus: () => <svg {...base}><path d="M12 5v14M5 12h14" /></svg>,
  burger: () => <svg {...base}><path d="M4 7h16M4 12h16M4 17h16" /></svg>,
  close: () => <svg {...base}><path d="M6 6l12 12M18 6 6 18" /></svg>,
  back: () => <svg {...base}><path d="M15 6l-6 6 6 6" /></svg>,
  chevron: () => <svg {...base} className="ad-chev"><path d="m9 6 6 6-6 6" /></svg>,
  check: () => <svg {...base}><path d="m5 12 5 5 9-10" /></svg>,
};

export function Mark() {
  return (
    <svg viewBox="0 0 160 160" aria-hidden="true">
      <circle cx="80" cy="80" r="70" fill="#edf3f8" />
      <path d="M34 111q46 34 92 0" fill="none" stroke="#276482" strokeWidth="9" strokeLinecap="round" />
      <path d="M43 94a37 37 0 0 1 74 0" fill="none" stroke="#dda94d" strokeWidth="10" strokeLinecap="round" />
      <circle cx="80" cy="67" r="10" fill="#276482" />
      <circle cx="51" cy="91" r="9" fill="#48a096" />
      <circle cx="109" cy="91" r="9" fill="#48a096" />
      <path d="M63 108c1-27 33-27 34 0" fill="none" stroke="#276482" strokeWidth="9" strokeLinecap="round" />
    </svg>
  );
}
