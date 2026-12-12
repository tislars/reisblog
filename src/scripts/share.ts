const FEEDBACK_MS = 2500;

/** Copies text to the clipboard; false where that isn't allowed (an old browser, or no permission). */
async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function initShare(root: HTMLElement) {
  const title = root.dataset.title ?? document.title;
  const url = root.dataset.url ?? location.href;
  const button = root.querySelector<HTMLButtonElement>('[data-share-button]')!;
  const status = root.querySelector<HTMLElement>('[data-share-status]')!;
  let timer: number | undefined;

  const say = (text: string) => {
    clearTimeout(timer);
    status.textContent = text;
    status.classList.add('shown');
    timer = window.setTimeout(() => {
      status.classList.remove('shown');
      // Empty again after the fade, so a second copy is announced again.
      timer = window.setTimeout(() => (status.textContent = ''), 250);
    }, FEEDBACK_MS);
  };

  button.addEventListener('click', async () => {
    const data = { title, url };
    if (navigator.share && (navigator.canShare?.(data) ?? true)) {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        // Closing the share sheet is not an error; anything else falls back to copying.
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    say((await copy(url)) ? 'Link gekopieerd' : `Kopiëren lukte niet. De link: ${url}`);
  });
}
