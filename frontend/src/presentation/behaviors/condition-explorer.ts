/** Condition explorer: filter the cards by gene or syndrome, open one card as a full page. */
export function conditionExplorer(readAbout: string) {
  const cards = [...document.querySelectorAll<HTMLElement>(".condition-card")];
  if (!cards.length) return;
  const input = document.getElementById("conditionSearch") as HTMLInputElement | null;
  const back = document.getElementById("conditionBack");

  const filter = () => {
    const q = (input?.value ?? "").trim().toLowerCase();
    for (const c of cards) c.style.display = !q || (c.dataset.condition ?? "").includes(q) ? "flex" : "none";
  };
  const select = (i: number) => {
    cards.forEach((c, j) => c.classList.toggle("ladee-selected", j === i));
    document.body.classList.toggle("ladee-condition-selected", i >= 0);
    if (i >= 0) {
      history.replaceState(null, "", `#condition-${i + 1}`);
      window.scrollTo(0, 0);
    } else {
      history.replaceState(null, "", location.pathname + location.search);
      if (input) {
        input.value = "";
        filter();
      }
    }
  };

  input?.addEventListener("input", filter);
  cards.forEach((c, i) => {
    c.style.cursor = "pointer";
    c.tabIndex = 0;
    c.setAttribute("role", "button");
    c.setAttribute("aria-label", `${readAbout} ${c.querySelector("h3")?.textContent ?? ""}`.trim());
    c.addEventListener("click", (e) => {
      if (!(e.target as HTMLElement).closest("a")) select(i);
    });
    c.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        select(i);
      }
    });
  });
  back?.addEventListener("click", () => select(-1));
  const m = /^#condition-(\d+)$/.exec(location.hash);
  if (m) select(Number(m[1]) - 1);
}
