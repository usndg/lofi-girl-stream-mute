const input = document.querySelector('#channel');
const status = document.querySelector('#status');

async function save(value) {
  const path = channelPath(value);
  if (!path) {
    status.textContent = 'Введите адрес канала YouTube.';
    return;
  }
  const channelUrl = 'https://www.youtube.com' + path + '/';
  try {
    await chrome.storage.local.set({ channelUrl });
    input.value = channelUrl;
    status.textContent = 'Сохранено в этом профиле браузера.';
  } catch {
    status.textContent = 'Не удалось сохранить адрес.';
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
    ? 'Отозвать доступ к другим сайтам' : 'Разрешить показ на других сайтах';
}

siteAccess.addEventListener('click', async () => {
  siteAccess.disabled = true;
  try {
    if (siteAccessGranted) await chrome.permissions.remove(webOrigins);
    else await chrome.permissions.request(webOrigins);
    await updateSiteAccess();
    siteAccessStatus.textContent = siteAccessGranted
      ? 'Доступ к другим сайтам разрешён.' : 'Дополнительный доступ выключен.';
  } catch {
    siteAccessStatus.textContent = 'Vivaldi не смог изменить доступ.';
  } finally {
    siteAccess.disabled = false;
  }
});

updateSiteAccess().then(() => { siteAccess.disabled = false; }).catch(() => {
  siteAccessStatus.textContent = 'Не удалось прочитать разрешения браузера.';
});

toastForm.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await chrome.storage.local.set({
      toastEnabled: toastEnabled.checked,
      toastCorner: toastCorner.value,
      toastSeconds: toastSeconds.valueAsNumber
    });
    toastStatus.textContent = 'Сохранено в этом профиле браузера.';
  } catch {
    toastStatus.textContent = 'Не удалось сохранить настройки уведомления.';
  }
});

document.querySelector('#auto-pause-settings').addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await chrome.storage.local.set({
      autoPauseEnabled: autoPauseEnabled.checked,
      autoPauseMinutes: autoPauseMinutes.valueAsNumber
    });
    autoPauseStatus.textContent = 'Сохранено в этом профиле браузера.';
  } catch {
    autoPauseStatus.textContent = 'Не удалось сохранить настройки автопаузы.';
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
}).catch(() => { status.textContent = 'Не удалось загрузить настройки.'; });

