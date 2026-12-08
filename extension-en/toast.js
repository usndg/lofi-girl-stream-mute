// Runs in the active tab's isolated world after an explicit command.
function renderStreamToast(title, status, avatarUrl, author, corner, seconds) {
  const marker = 'data-lofi-stream-mute-toast';
  document.querySelector('[' + marker + ']')?.remove();

  const host = document.createElement('div');
  host.setAttribute(marker, '');
  const [vertical, horizontal] = corner.split('-');
  host.style.setProperty('all', 'initial');
  for (const [name, value] of Object.entries({
    position: 'fixed', [vertical]: '20px', [horizontal]: '20px', 'z-index': '2147483647',
    'pointer-events': 'none', display: 'block'
  })) host.style.setProperty(name, value, 'important');

  const shadow = host.attachShadow({ mode: 'closed' });
  const card = document.createElement('div');
  card.setAttribute('role', 'status');
  Object.assign(card.style, {
    font: '14px system-ui, sans-serif', color: '#fff2e1', background: '#282234',
    border: '1px solid #756384', borderRadius: '16px', display: 'flex', alignItems: 'center',
    gap: '12px', padding: '12px 15px', boxShadow: '0 8px 26px #0006',
    maxWidth: 'min(340px, calc(100vw - 72px))', direction: 'ltr'
  });
  const icon = document.createElement('div');
  Object.assign(icon.style, {
    width: '42px', height: '42px', borderRadius: '50%', flex: 'none',
    display: 'grid', placeItems: 'center', background: '#4d3e61', overflow: 'hidden'
  });
  icon.textContent = Array.from(author.trim())[0]?.toUpperCase() || '♫';
  try {
    const url = new URL(avatarUrl);
    if (url.protocol === 'https:' && ['yt3.ggpht.com', 'yt3.googleusercontent.com'].includes(url.hostname)) {
      const image = document.createElement('img');
      image.alt = '';
      image.referrerPolicy = 'no-referrer';
      Object.assign(image.style, { width: '100%', height: '100%', objectFit: 'cover' });
      image.addEventListener('load', () => icon.replaceChildren(image), { once: true });
      image.src = url.href;
    }
  } catch {
    // The initial remains visible when an avatar is unavailable.
  }

  const text = document.createElement('div');
  const heading = document.createElement('strong');
  heading.textContent = title;
  heading.dir = 'auto';
  heading.style.overflowWrap = 'anywhere';
  const detail = document.createElement('div');
  detail.textContent = status;
  detail.style.color = '#dbc6e7';
  detail.style.marginTop = '3px';
  text.append(heading, detail);
  card.append(icon, text);
  shadow.append(card);
  (document.fullscreenElement || document.documentElement).append(host);

  setTimeout(() => {
    if (!host.isConnected) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      host.remove();
      return;
    }
    const fade = host.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, fill: 'forwards' });
    fade.finished.then(() => host.remove(), () => host.remove());
  }, seconds * 1000);
}
