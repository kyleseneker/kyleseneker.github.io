// Only send paths supplied by Astro. The address bar can contain a visitor's own work.
type Action = 'homelab' | 'radio-play' | 'notebook' | 'resume-pdf';
const counted = new Set<Action>();
let previous = '';

function counter() {
  const tag = document.querySelector<HTMLMetaElement>('meta[name=goatcounter]');
  const privacy = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (!tag || tag.dataset.origin !== location.origin || window.top !== window ||
      privacy.globalPrivacyControl || navigator.doNotTrack === '1' || navigator.webdriver) return;
  return tag;
}

function send(tag: HTMLMetaElement, path: string, event = false) {
  const url = new URL(`https://${tag.content}.goatcounter.com/count`);
  url.searchParams.set('p', path);
  if (event) url.searchParams.set('e', '1');
  else if (!previous && document.referrer) {
    const source = new URL(document.referrer);
    if (source.origin !== location.origin && /^https?:$/.test(source.protocol)) {
      url.searchParams.set('r', source.protocol + '//' + source.hostname);
    }
  }
  void fetch(url, {
    mode: 'no-cors', credentials: 'omit', referrerPolicy: 'origin', keepalive: true, cache: 'no-store',
  }).catch(() => {});
}

export function countAction(action: Action) {
  if (counted.has(action)) return;
  const tag = counter();
  if (!tag) return;
  counted.add(action);
  send(tag, action, true);
}

export function countVisits() {
  function page() {
    const tag = counter();
    const path = tag?.dataset.path;
    if (!tag || !path || path === previous) return;
    send(tag, path);
    previous = path;
  }
  page();
  document.addEventListener('astro:after-swap', page);
  document.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('a[href="/resume.pdf"]')) countAction('resume-pdf');
  });
}
