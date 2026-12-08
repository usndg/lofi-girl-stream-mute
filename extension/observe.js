(() => {
  if (globalThis.lofiStreamMuteObserver) return;
  globalThis.lofiStreamMuteObserver = true;
  // Coalesce DOM and media events. There is no repeating timer.
  let pending;
  function notify() {
    if (pending !== undefined) return;
    pending = setTimeout(() => {
      pending = undefined;
      if (location.pathname === '/watch') {
        chrome.runtime.sendMessage({ type: 'player-event' }).catch(() => {});
      }
    }, 120);
  }

  for (const event of ['yt-navigate-finish', 'yt-page-data-updated', 'yt-player-updated',
    'volumechange', 'play', 'playing', 'pause', 'ended', 'loadedmetadata', 'emptied', 'canplay']) {
    document.addEventListener(event, notify, true);
  }

  new MutationObserver(records => {
    if (records.some(record => record.type === 'attributes'
      ? record.target.matches('ytd-watch-flexy, #movie_player, ytd-watch-metadata #owner a, .ytp-play-button, .ytp-mute-button')
      : [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1 &&
        (node.matches('video, #movie_player, ytd-watch-metadata, ytd-watch-flexy, #owner') ||
         node.querySelector('video, #movie_player, ytd-watch-metadata, ytd-watch-flexy, #owner'))))) notify();
  }).observe(document.documentElement, {
    subtree: true, childList: true, attributes: true, attributeFilter: ['video-id', 'class', 'href', 'aria-pressed', 'aria-label', 'title', 'data-title-no-tooltip']
  });

  notify();
})();
