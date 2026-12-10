import { cleanName, isVisitorId, likedByText, type LikeSummary } from '../lib/likes';

/**
 * Who this browser is: a random id, and the name it likes with. `name` is undefined until the reader has been
 * asked, '' when they chose to like without a name. Kept in localStorage and, as a fallback, in a cookie.
 * (Safari clears both after 7 days without a visit; the reader is then simply asked again.)
 */
interface Identity {
  visitor: string;
  name?: string;
}

const STORE_KEY = 'likes';
const COOKIE = 'reisblog_likes';
const YEAR = 365 * 24 * 60 * 60;

function parse(raw: string | null | undefined): Identity | undefined {
  try {
    const data: unknown = JSON.parse(raw ?? '');
    if (!data || typeof data !== 'object') return undefined;
    const { visitor, name } = data as Record<string, unknown>;
    if (!isVisitorId(visitor)) return undefined;
    return { visitor, name: typeof name === 'string' ? (cleanName(name) ?? '') : undefined };
  } catch {
    return undefined;
  }
}

function loadIdentity(): Identity {
  let stored: Identity | undefined;
  try {
    stored = parse(localStorage.getItem(STORE_KEY));
  } catch {}
  const cookie = document.cookie
    .split('; ')
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  stored ??= parse(cookie ? decodeURIComponent(cookie) : undefined);
  const identity = stored ?? { visitor: crypto.randomUUID() };
  saveIdentity(identity);
  return identity;
}

function saveIdentity(identity: Identity) {
  const raw = JSON.stringify(identity);
  try {
    localStorage.setItem(STORE_KEY, raw);
  } catch {}
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE}=${encodeURIComponent(raw)}; Max-Age=${YEAR}; Path=/; SameSite=Lax${secure}`;
}

export function initLikes(root: HTMLElement) {
  const api = root.dataset.api!.replace(/\/$/, '');
  const post = root.dataset.post!;
  const button = root.querySelector<HTMLButtonElement>('[data-like]')!;
  const who = root.querySelector<HTMLElement>('[data-who]')!;
  const me = root.querySelector<HTMLElement>('[data-me]')!;
  const meLabel = root.querySelector<HTMLElement>('[data-me-label]')!;
  const meName = root.querySelector<HTMLElement>('[data-me-name]')!;
  const form = root.querySelector<HTMLFormElement>('[data-ask]')!;
  const input = form.querySelector<HTMLInputElement>('input')!;
  const submit = form.querySelector<HTMLButtonElement>('[type=submit]')!;
  const anonymous = form.querySelector<HTMLButtonElement>('[data-anonymous]')!;
  const error = root.querySelector<HTMLElement>('[data-error]')!;

  const identity = loadIdentity();
  let state: LikeSummary = { liked: false, names: [], anonymous: 0 };
  // 'like': the form asks for a name before the first like; 'rename': it changes the name.
  let formMode: 'like' | 'rename' = 'like';

  const render = () => {
    button.setAttribute('aria-pressed', String(state.liked));
    who.textContent = likedByText(state);
    me.hidden = identity.name === undefined || !form.hidden;
    meLabel.textContent = identity.name ? 'Je liket als' : 'Je liket zonder naam';
    meName.textContent = identity.name ?? '';
    meName.hidden = !identity.name;
  };

  const fail = (message = 'Dat lukte niet. Probeer het straks nog eens.') => {
    error.textContent = message;
    error.hidden = false;
  };

  const request = async (method: string, path: string, body?: unknown) => {
    error.hidden = true;
    const res = await fetch(api + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? res.statusText);
    return data;
  };

  const query = `?post=${encodeURIComponent(post)}&visitor=${identity.visitor}`;

  const setLiked = async (liked: boolean) => {
    const before = state;
    state = { ...state, liked };
    render();
    try {
      state = liked
        ? await request('POST', '/likes', { post, visitor: identity.visitor, name: identity.name })
        : await request('DELETE', `/likes${query}`);
    } catch (e) {
      state = before;
      fail(e instanceof Error && e.message ? e.message : undefined);
    }
    render();
  };

  const openForm = (mode: typeof formMode) => {
    formMode = mode;
    input.value = identity.name ?? '';
    submit.textContent = mode === 'like' ? 'Vind ik leuk' : 'Opslaan';
    anonymous.textContent = mode === 'like' ? 'Liever zonder naam' : 'Zonder naam verder';
    form.hidden = false;
    render();
    input.focus();
  };

  const choose = async (name: string) => {
    const previous = identity.name;
    identity.name = cleanName(name) ?? '';
    saveIdentity(identity);
    form.hidden = true;
    render();
    if (formMode === 'like') {
      await setLiked(true);
    } else if (identity.name !== previous) {
      try {
        await request('POST', '/name', { visitor: identity.visitor, name: identity.name });
        state = await request('GET', `/likes${query}`);
      } catch {
        fail();
      }
      render();
    }
  };

  button.addEventListener('click', () => {
    if (state.liked) setLiked(false);
    else if (identity.name === undefined) openForm('like');
    else setLiked(true);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    choose(input.value);
  });
  anonymous.addEventListener('click', () => choose(''));
  form.querySelector('[data-cancel]')!.addEventListener('click', () => {
    form.hidden = true;
    render();
    button.focus();
  });
  root.querySelector('[data-change]')!.addEventListener('click', () => openForm('rename'));

  request('GET', `/likes${query}`)
    .then((data: LikeSummary) => {
      state = data;
      render();
      root.hidden = false;
    })
    .catch(() => {
      // The like service is unreachable: leave the button out rather than show one that does nothing.
    });
}
