/**
 * When the address names a part of the page (#something): open the folded sections
 * around it, select its condition card, and scroll to it.
 */
export function revealTarget() {
  const run = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    const card = target.closest<HTMLElement>(".condition-card");
    if (card && !card.classList.contains("ladee-selected")) card.click();
    if (target instanceof HTMLDetailsElement) target.open = true;
    for (let p = target.parentElement; p; p = p.parentElement) if (p instanceof HTMLDetailsElement) p.open = true;
    requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
  };
  run();
  window.addEventListener("hashchange", run);
  return () => window.removeEventListener("hashchange", run);
}
