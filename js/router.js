// Hash routing (#/home, #/studio/cr-3 ...). A refresh never asks the server for a path,
// so the site works from any folder on GitHub Pages.

const routes = [];
let renderer = () => {};
let current = { path: 'home', params: {}, route: null, query: {} };

/**
 * Register a route.
 * @param pattern e.g. 'campaigns/:id'
 * @param definition {view, roles?: string[], chrome?: boolean, nav?: string, public?: boolean}
 *   roles: who may open it when signed in; public: open without signing in.
 */
export function route(pattern, definition) {
  const keys = [];
  const source = pattern.replace(/:[a-z]+/gi, (m) => {
    keys.push(m.slice(1));
    return '([^/]+)';
  });
  routes.push({ pattern, keys, re: new RegExp(`^${source}$`), ...definition });
  // Fixed paths win over patterns: 'campaigns/new' is tried before 'campaigns/:id'.
  routes.sort((x, y) => x.keys.length - y.keys.length);
}

/** Split location.hash into a path and its query: "#/pricing?tab=calc" */
export function parseHash(hash = location.hash) {
  const raw = hash.replace(/^#\/?/, '');
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = pathPart.replace(/\/+$/, '') || 'home';
  const query = Object.fromEntries(new URLSearchParams(queryPart).entries());
  return { path, query };
}

export function match(path) {
  for (const r of routes) {
    const m = r.re.exec(path);
    if (m) {
      const params = {};
      r.keys.forEach((key, i) => { params[key] = decodeURIComponent(m[i + 1]); });
      return { route: r, params };
    }
  }
  return null;
}

export const setRenderer = (fn) => { renderer = fn; };
export const setCurrent = (value) => { current = value; };
export const currentRoute = () => current;

/** Go to a path such as 'campaigns/ca-3'. Re-renders when already there. */
export function go(path) {
  const target = '#/' + String(path).replace(/^#?\/?/, '');
  if (location.hash === target) renderer({ keep: true });
  else location.hash = target;
}

/** Replace the current history entry (no extra step for the back button). */
export function replace(path) {
  const target = '#/' + String(path).replace(/^#?\/?/, '');
  history.replaceState(null, '', target);
  renderer({ keep: false });
}

/** Draw the current view again, keeping scroll position and keyboard focus. */
export const refresh = () => renderer({ keep: true });

/** Replace the contents of every [data-region="name"] element. */
export function setRegion(name, html) {
  for (const el of document.querySelectorAll(`[data-region="${name}"]`)) el.innerHTML = html;
}
