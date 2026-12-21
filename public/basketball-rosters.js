/* Preserve direct links to each level, while defaulting to varsity. With JS disabled, the links scroll to each visible roster. */
(() => {
  const links = [...document.querySelectorAll(".basketball-level-button")];
  const panels = [...document.querySelectorAll(".basketball-level-panel")];
  if (!links.length || !panels.length) return;
  function render() {
    const requested = location.hash.slice(1);
    const selected = panels.some(panel => panel.id === requested) ? requested : "varsity";
    panels.forEach(panel => { panel.hidden = panel.id !== selected; });
    links.forEach(link => {
      if (link.hash === "#" + selected) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }
  links.forEach(link => link.addEventListener("click", event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    render();
  }));
  window.addEventListener("hashchange", render);
  window.addEventListener("popstate", render);
  render();
})();
