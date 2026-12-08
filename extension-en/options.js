const input = document.querySelector('#channel');
const status = document.querySelector('#status');

async function save(value) {
  const path = channelPath(value);
  if (!path) {
    status.textContent = 'Enter a YouTube channel URL.';
    return;
  }
  const channelUrl = 'https://www.youtube.com' + path + '/';
  try {
    await chrome.storage.local.set({ channelUrl });
    input.value = channelUrl;
    status.textContent = 'Saved in this browser profile.';
  } catch {
    status.textContent = 'Could not save the channel URL.';
  }
}

document.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  void save(input.value.trim());
});
document.querySelector('#reset').addEventListener('click', () => void save(DEFAULT_CHANNEL));
const toastForm = document.querySelector('#toast-settings');
const toastEnabled = document.querySelector('#toast-enabled');
const toastCorner = document.querySelector('#toast-corner');
const toastSeconds = document.querySelector('#toast-seconds');
const toastStatus = document.querySelector('#toast-status');
const autoPauseEnabled = document.querySelector('#auto-pause-enabled');
const autoPauseMinutes = document.querySelector('#auto-pause-minutes');
const autoPauseStatus = document.querySelector('#auto-pause-status');
const siteAccess = document.querySelector('#site-access-toggle');
const siteAccessStatus = document.querySelector('#site-access-status');
const webOrigins = { origins: ['https://*/*', 'http://*/*'] };
let siteAccessGranted = false;

async function updateSiteAccess() {
  siteAccessGranted = await chrome.permissions.contains(webOrigins);
  siteAccess.textContent = siteAccessGranted
    ? 'Revoke access to other sites' : 'Allow notifications on other sites';
}

siteAccess.addEventListener('click', async () => {
  siteAccess.disabled = true;
  try {
    if (siteAccessGranted) await chrome.permissions.remove(webOrigins);
    else await chrome.permissions.request(webOrigins);
    await updateSiteAccess();
    siteAccessStatus.textContent = siteAccessGranted
      ? 'Access to other sites is allowed.' : 'Additional site access is off.';
  } catch {
    siteAccessStatus.textContent = 'The browser could not change site access.';
  } finally {
    siteAccess.disabled = false;
  }
});

updateSiteAccess().then(() => { siteAccess.disabled = false; }).catch(() => {
  siteAccessStatus.textContent = 'Could not read browser permissions.';
});

toastForm.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await chrome.storage.local.set({
      toastEnabled: toastEnabled.checked,
      toastCorner: toastCorner.value,
      toastSeconds: toastSeconds.valueAsNumber
    });
    toastStatus.textContent = 'Saved in this browser profile.';
  } catch {
    toastStatus.textContent = 'Could not save notification settings.';
  }
});

document.querySelector('#auto-pause-settings').addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await chrome.storage.local.set({
      autoPauseEnabled: autoPauseEnabled.checked,
      autoPauseMinutes: autoPauseMinutes.valueAsNumber
    });
    autoPauseStatus.textContent = 'Saved in this browser profile.';
  } catch {
    autoPauseStatus.textContent = 'Could not save auto-pause settings.';
  }
});

chrome.storage.local.get({ channelUrl: DEFAULT_CHANNEL, ...TOAST_DEFAULTS, ...AUTO_PAUSE_DEFAULTS }).then(settings => {
  const { channelUrl } = settings;
  input.value = channelUrl;
  toastEnabled.checked = settings.toastEnabled;
  toastCorner.value = settings.toastCorner;
  toastSeconds.value = settings.toastSeconds;
  autoPauseEnabled.checked = settings.autoPauseEnabled;
  autoPauseMinutes.value = settings.autoPauseMinutes;
}).catch(() => { status.textContent = 'Could not load settings.'; });

