/** Filtrado cruzado en cliente: chips + búsqueda + selects, sincronizado con la URL. */
const bar = document.querySelector<HTMLElement>("[data-filter-bar]");
if (bar) {
  bar.addEventListener("submit", (e) => e.preventDefault());
  const cards = [...document.querySelectorAll<HTMLElement>("[data-card]")];
  const empty = document.getElementById("filter-empty");
  const count = bar.querySelector<HTMLElement>("[data-filter-count]")!;
  const reset = bar.querySelector<HTMLElement>("[data-filter-reset]")!;
  const input = bar.querySelector<HTMLInputElement>('input[name="q"]')!;
  const selects = [...bar.querySelectorAll<HTMLSelectElement>("select")];
  const chips = [...bar.querySelectorAll<HTMLButtonElement>("[data-chip-name]")];
  const chipName = chips[0]?.dataset.chipName ?? "";
  const noun = bar.dataset.noun ?? "";
  const of = bar.dataset.of ?? "/";
  const state: Record<string, string> = { q: "" };

  const params = new URLSearchParams(location.search);
  const read = (k: string) => params.get(k) ?? "";
  state.q = read("q"); input.value = state.q;
  state[chipName] = read(chipName);
  selects.forEach((s) => { state[s.name] = read(s.name); if ([...s.options].some((o) => o.value === state[s.name])) s.value = state[s.name]; else state[s.name] = ""; });

  const apply = () => {
    const q = state.q.trim().toLowerCase();
    let visible = 0;
    cards.forEach((card) => {
      const ok =
        (!q || (card.dataset.search ?? "").includes(q)) &&
        (!state[chipName] || (card.dataset[chipName] ?? "").split(" ").includes(state[chipName])) &&
        selects.every((s) => !state[s.name] || (card.dataset[s.name] ?? "").split(" ").includes(state[s.name]));
      card.parentElement!.hidden = !ok; // el <li> contenedor
      if (ok) visible++;
    });
    chips.forEach((c) => c.setAttribute("aria-pressed", String((c.dataset.chipValue ?? "") === state[chipName])));
    count.textContent = `${visible} ${of} ${cards.length} ${noun}`;
    if (empty) empty.hidden = visible > 0;
    const active = Object.values(state).some(Boolean);
    reset.hidden = !active;

    const next = new URLSearchParams();
    Object.entries(state).forEach(([k, v]) => v && next.set(k, v));
    const qs = next.toString();
    history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
  };

  input.addEventListener("input", () => { state.q = input.value; apply(); });
  selects.forEach((s) => s.addEventListener("change", () => { state[s.name] = s.value; apply(); }));
  chips.forEach((c) => c.addEventListener("click", () => { state[chipName] = c.dataset.chipValue ?? ""; apply(); }));
  reset.addEventListener("click", () => {
    Object.keys(state).forEach((k) => (state[k] = ""));
    input.value = ""; selects.forEach((s) => (s.value = ""));
    apply();
  });
  apply();
}
