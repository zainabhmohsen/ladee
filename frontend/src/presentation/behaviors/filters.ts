/** A row of filter buttons: the pressed one decides which cards show. */
function buttonFilter(buttons: HTMLButtonElement[], apply: (value: string) => void, attr: string) {
  for (const btn of buttons) {
    btn.addEventListener("click", () => {
      for (const b of buttons) {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-pressed", String(b === btn));
      }
      apply(btn.getAttribute(attr) ?? "all");
    });
  }
}

/** Treatments page: research pipeline and medicine filters. */
export function treatmentFilters() {
  buttonFilter(
    [...document.querySelectorAll<HTMLButtonElement>("#pipelineFilters button")],
    (f) => document.querySelectorAll<HTMLElement>("#pipeline .filter-card").forEach((c) => (c.hidden = f !== "all" && c.dataset.group !== f)),
    "data-filter",
  );
  buttonFilter(
    [...document.querySelectorAll<HTMLButtonElement>("#drugFilters button")],
    (f) =>
      document.querySelectorAll<HTMLElement>(".drug-card").forEach((c) => {
        c.style.display = f === "all" || (c.dataset.drugs ?? "").split(" ").includes(f) ? "block" : "none";
      }),
    "data-drug-filter",
  );
}

/** Governance page: one tab per part (mission, board, …), linked from the address. */
export function governanceTabs() {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>("[data-gov]")];
  const panes = [...document.querySelectorAll<HTMLElement>("[data-pane]")];
  if (!buttons.length) return;
  const show = (key: string, updateHash = true) => {
    for (const b of buttons) {
      const active = b.dataset.gov === key;
      b.classList.toggle("selected", active);
      b.setAttribute("aria-selected", String(active));
      b.setAttribute("role", "tab");
    }
    for (const p of panes) p.hidden = p.dataset.pane !== key;
    if (updateHash) history.replaceState(null, "", `#${key}`);
  };
  buttons.forEach((b) => b.addEventListener("click", () => show(b.dataset.gov!)));
  const linked = () => {
    const key = location.hash.slice(1);
    const pane = key ? document.getElementById(key)?.closest<HTMLElement>(".gov-pane") : null;
    show(pane?.dataset.pane ?? (buttons.some((b) => b.dataset.gov === key) ? key : "mission"), false);
    if (pane) requestAnimationFrame(() => document.getElementById(key)?.scrollIntoView({ block: "start" }));
  };
  linked();
  window.addEventListener("hashchange", linked);
}
