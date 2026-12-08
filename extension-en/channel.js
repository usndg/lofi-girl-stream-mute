const DEFAULT_CHANNEL = 'https://www.youtube.com/@LofiGirl/';
const TOAST_DEFAULTS = { toastEnabled: true, toastSeconds: 3, toastCorner: 'top-right' };
const TOAST_CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
const AUTO_PAUSE_DEFAULTS = { autoPauseEnabled: false, autoPauseMinutes: 15 };

function channelPath(value) {
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol) || url.port || url.username ||
        url.password || !['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) return null;
    const match = url.pathname.match(/^\/(@[^/]+|(?:channel|c|user)\/[^/]+)(?:\/(?:featured|videos|streams|shorts|playlists|community|posts|about|live|podcasts))?\/?$/i);
    if (!match) return null;
    const parts = match[1].split('/');
    const name = decodeURIComponent(parts.pop());
    if (!name || name === '@' || /[\/\\?#%\s\u0000-\u001f]/u.test(name) ||
        name === '.' || name === '..') return null;
    if (parts[0]?.toLowerCase() === 'channel' && !/^UC[\w-]{22}$/.test(name)) return null;
    return '/' + [...parts.map(part => part.toLowerCase()), encodeURIComponent(name).replace(/^%40/, '@')].join('/');
  } catch {
    return null;
  }
}

function channelKey(path) {
  return /^\/channel\//.test(path) ? path : path?.toLowerCase();
}

function streamsUrl(path) {
  return 'https://www.youtube.com' + path + '/streams';
}

