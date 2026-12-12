import { markSeen, parseState, STORE_KEY, visitList, type SeenState } from '../lib/newposts';

function load(): SeenState | undefined {
  try {
    return parseState(localStorage.getItem(STORE_KEY));
  } catch {
    return undefined;
  }
}

function save(state: SeenState) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: no dots, the list works as before */
  }
}

/** A post page was opened: it is no longer new. Does nothing for a browser that has never seen the list. */
export function markPostSeen(url: string) {
  const state = load();
  if (state) save(markSeen(state, url));
}

/** The list on the homepage: show a dot on posts that are new since the previous visit, until they are opened. */
export function initNewDots() {
  const rows = new Map<string, HTMLElement>();
  document.querySelectorAll<HTMLElement>('.day[data-post]').forEach((li) => rows.set(li.dataset.post!, li));
  if (rows.size === 0) return;

  const state = visitList(load(), [...rows.keys()]);
  save(state);
  for (const url of state.fresh) rows.get(url)!.classList.add('is-new');

  const seen = (li: HTMLElement) => {
    if (!li.classList.contains('is-new')) return;
    li.classList.remove('is-new');
    markPostSeen(li.dataset.post!);
  };
  // Opened in the list (a tap, or a dot on the globe) or followed to its page.
  const observer = new MutationObserver((changes) => {
    for (const { target } of changes) if (target instanceof HTMLElement && target.classList.contains('is-open')) seen(target);
  });
  for (const li of rows.values()) {
    if (!li.classList.contains('is-new')) continue;
    if (li.classList.contains('is-open')) seen(li);
    else observer.observe(li, { attributes: true, attributeFilter: ['class'] });
    li.addEventListener('click', (e) => {
      if (e.target instanceof Element && e.target.closest('a')) seen(li);
    });
  }
}
