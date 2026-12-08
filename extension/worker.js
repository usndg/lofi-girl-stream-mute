importScripts('channel.js', 'player.js', 'toast.js');

const YOUTUBE = 'https://www.youtube.com/*';
const PREFIX = 'Lofi Girl — Stream Mute';
const AUTO_PAUSE_PREFIX = 'auto-pause:';
const SETTINGS_DEFAULTS = { channelUrl: DEFAULT_CHANNEL, ...TOAST_DEFAULTS, ...AUTO_PAUSE_DEFAULTS };
let queue = Promise.resolve();
let refreshing = false;

function enqueue(work) {
  queue = queue.then(work).catch(error => console.warn(PREFIX, error));
}
function refresh() {
  if (refreshing) return;
  refreshing = true;
  enqueue(async () => {
    refreshing = false;
    await update(false);
  });
}

async function probe(tab, path, videoId, operation) {
  try {
    const [frame] = await chrome.scripting.executeScript({
      target: { tabId: tab.id }, world: 'MAIN', func: inspectPlayer, args: [path, videoId ?? null, operation ?? 'toggle']
    });
    return frame?.result ?? { reason: 'empty-player-response' };
  } catch (error) {
    return { reason: 'script-unavailable', error: error.message };
  }
}

function autoPauseDelay(settings) {
  const minutes = settings.autoPauseMinutes;
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= 180 ? minutes : AUTO_PAUSE_DEFAULTS.autoPauseMinutes;
}

async function syncAutoPause(matches, settings) {
  const minutes = autoPauseDelay(settings);
  const wanted = new Set(settings.autoPauseEnabled ? matches
    .filter(({ state }) => state.muted && !state.paused)
    .map(({ tab, state }) => AUTO_PAUSE_PREFIX + tab.id + ':' + state.videoId + ':' + minutes) : []);
  const current = new Set((await chrome.alarms.getAll())
    .map(alarm => alarm.name).filter(name => name.startsWith(AUTO_PAUSE_PREFIX)));
  await Promise.all([
    ...[...current].filter(name => !wanted.has(name)).map(name => chrome.alarms.clear(name)),
    ...[...wanted].filter(name => !current.has(name)).map(name =>
      chrome.alarms.create(name, { delayInMinutes: minutes }))
  ]);
}

async function pauseWhenDue(name) {
  const [tabId, videoId, minutes] = name.slice(AUTO_PAUSE_PREFIX.length).split(':');
  const settings = await chrome.storage.local.get(SETTINGS_DEFAULTS);
  if (settings.autoPauseEnabled && Number(minutes) === autoPauseDelay(settings)) {
    const path = channelPath(settings.channelUrl) ?? channelPath(DEFAULT_CHANNEL);
    await probe({ id: Number(tabId) }, path, videoId, 'auto-pause');
  }
  await update(false);
}

async function candidates(tabs, path, diagnose) {
  const watchTabs = tabs.filter(tab => tab.url && !tab.discarded && !tab.frozen && new URL(tab.url).pathname === '/watch');
  const states = await Promise.all(watchTabs.map(async tab => ({ tab, state: await probe(tab, path) })));
  const matches = states.filter(entry => entry.state?.videoId);
  if (diagnose && !matches.length) {
    console.info(PREFIX, 'No matching live player', states.length
      ? states.map(({ tab, state }) => ({ tabId: tab.id, ...state }))
      : 'No accessible watch tabs');
  }
  return matches.sort((a, b) =>
    Number(b.state.playing) - Number(a.state.playing) ||
    (b.tab.lastAccessed ?? 0) - (a.tab.lastAccessed ?? 0) ||
    Number(b.tab.active) - Number(a.tab.active));
}

async function show(state) {
  const sound = state?.muted || state?.volume === 0 ? 'muted' : 'sound';
  const icon = !state ? 'idle' : state.paused ? 'paused-' + sound : sound;
  const audio = !state ? 'Нет открытой прямой трансляции' :
    state.muted ? 'Звук выключен' : state.volume === 0 ? 'Громкость 0' : 'Звук включён';
  const label = state?.paused ? 'На паузе · ' + audio : audio;
  const title = state ? PREFIX + '\n' + state.title + '\n' + label : PREFIX + '\n' + label;
  await Promise.all([
    chrome.action.setIcon({ path: { 16: 'icons/' + icon + '-16.png', 32: 'icons/' + icon + '-32.png' } }),
    chrome.action.setTitle({ title })
  ]);
}

async function showFeedback(tabId, state, settings) {
  const labels = {
    resumed: 'Трансляция возобновлена',
    'resumed-unmuted': state.volume === 0
      ? 'Трансляция возобновлена · громкость 0' : 'Трансляция возобновлена · звук включён',
    'resume-pending': 'Возобновление трансляции…',
    muted: 'Звук выключен',
    unmuted: state.volume === 0 ? 'Громкость 0' : 'Звук включён'
  };
  const status = labels[state.action];
  if (!status || !settings.toastEnabled) return;
  try {
    const windows = await chrome.windows.getAll();
    if (!windows.some(window => window.focused)) {
      await chrome.notifications.create('lofi-stream-feedback', {
        type: 'basic',
        iconUrl: 'icons/idle-128.png',
        title: state.title,
        message: status,
        silent: true
      });
      return;
    }
  } catch (error) {
    console.info(PREFIX, 'System notification unavailable', error.message);
    return;
  }
  if (tabId == null) return;
  const corner = TOAST_CORNERS.includes(settings.toastCorner) ? settings.toastCorner : TOAST_DEFAULTS.toastCorner;
  const seconds = Number.isFinite(settings.toastSeconds) ? Math.min(60, Math.max(1, settings.toastSeconds)) : TOAST_DEFAULTS.toastSeconds;
  try {
    await chrome.scripting.executeScript({
      target: { tabId }, func: renderStreamToast,
      args: [state.title, status, state.avatar || '', state.author || '', corner, seconds]
    });
  } catch (error) {
    console.info(PREFIX, 'Toast unavailable for active tab', tabId, error.message);
  }
}

async function openStreams(tabs, path) {
  const existing = tabs.find(tab => [tab.pendingUrl, tab.url].some(value => {
    if (!value) return false;
    const url = new URL(value);
    return /\/streams\/?$/i.test(url.pathname) && channelKey(channelPath(value)) === channelKey(path);
  }));
  if (existing) {
    try {
      await chrome.tabs.update(existing.id, { active: true });
      await chrome.windows.update(existing.windowId, { focused: true });
      return;
    } catch {
      // The window or tab may have closed after the query.
    }
  }
  await chrome.tabs.create({ url: streamsUrl(path) });
}

async function update(toggle, activeTabId) {
  const settings = await chrome.storage.local.get(SETTINGS_DEFAULTS);
  const { channelUrl } = settings;
  const path = channelPath(channelUrl) ?? channelPath(DEFAULT_CHANNEL);
  const tabs = await chrome.tabs.query({ url: YOUTUBE });
  const matches = await candidates(tabs, path, toggle);
  if (!toggle) {
    await show(matches[0]?.state);
    await syncAutoPause(matches, settings);
    return;
  }
  for (const match of matches) {
    const changed = await probe(match.tab, path, match.state.videoId);
    if (changed?.videoId) {
      match.state = changed;
      await show(changed);
      await syncAutoPause(matches, settings);
      await showFeedback(activeTabId, changed, settings);
      return;
    }
  }
  await show(null);
  await syncAutoPause([], settings);
  await openStreams(await chrome.tabs.query({ url: YOUTUBE }), path);
}

function toggleStream(tab) {
  const activeTab = tab?.id == null ? chrome.tabs.query({ active: true, lastFocusedWindow: true })
    .then(([active]) => active?.id, () => undefined) : Promise.resolve(tab.id);
  enqueue(async () => update(true, await activeTab));
}

chrome.action.onClicked.addListener(toggleStream);
chrome.commands.onCommand.addListener((command, tab) => {
  if (command === 'toggle-stream') toggleStream(tab);
});
chrome.runtime.onMessage.addListener((message, sender) => {
  if (message?.type === 'player-event' && sender.tab && sender.frameId === 0) refresh();
});
chrome.tabs.onActivated.addListener(refresh);
chrome.tabs.onRemoved.addListener(refresh);
chrome.tabs.onUpdated.addListener((_id, change) => {
  if (change.url || change.status === 'complete' || change.discarded !== undefined || change.frozen !== undefined) refresh();
});
chrome.windows.onFocusChanged.addListener(refresh);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes.channelUrl || changes.autoPauseEnabled || changes.autoPauseMinutes)) refresh();
});
chrome.alarms.onAlarm.addListener(({ name }) => {
  if (name.startsWith(AUTO_PAUSE_PREFIX)) enqueue(() => pauseWhenDue(name));
});
chrome.runtime.onStartup.addListener(() => enqueue(async () => {
  await syncAutoPause([], AUTO_PAUSE_DEFAULTS);
  await update(false);
}));
chrome.runtime.onInstalled.addListener(() => enqueue(async () => {
  const tabs = await chrome.tabs.query({ url: YOUTUBE });
  await Promise.allSettled(tabs.filter(tab => !tab.discarded && !tab.frozen).map(tab =>
    chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['observe.js'] })));
  await update(false);
}));
