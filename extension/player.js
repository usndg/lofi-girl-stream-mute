// Executed in the page world. Keep all dependencies inside this function.
function inspectPlayer(channel, expectedVideoId, operation = 'toggle') {
  const page = new URL(location.href);
  const videoId = page.searchParams.get('v');
  if (page.pathname !== '/watch' || !videoId || (expectedVideoId && videoId !== expectedVideoId)) {
    return { reason: 'watch-url-changed' };
  }

  const watch = document.querySelector('ytd-watch-flexy:not([hidden])');
  const watchId = watch?.getAttribute('video-id');
  if (watchId && watchId !== videoId) return { reason: 'watch-id-changed' };
  const player = watch?.querySelector('#movie_player') ?? document.querySelector('#movie_player');
  const media = player?.querySelector('video.html5-main-video');
  if (!media || media.ended) return { reason: 'player-unavailable' };
  if (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting')) {
    return { reason: 'advertisement' };
  }

  function read(method) {
    try { return player[method]?.(); } catch { return undefined; }
  }
  function parse(response) {
    if (typeof response !== 'string') return response;
    try { return JSON.parse(response); } catch { return undefined; }
  }

  const playerData = read('getVideoData');
  const playerId = playerData?.video_id || playerData?.videoId;
  const currentResponse = parse(read('getPlayerResponse'));
  const currentId = currentResponse?.videoDetails?.videoId;
  if ((playerId && playerId !== videoId) || (currentId && currentId !== videoId)) {
    return { reason: 'player-id-changed' };
  }

  const responses = [
    currentResponse,
    parse(watch?.playerResponse),
    parse(document.querySelector('ytd-app')?.data?.playerResponse),
    parse(window.ytInitialPlayerResponse)
  ].filter(response => response?.videoDetails?.videoId === videoId);
  const details = responses[0]?.videoDetails;
  if (!details || !(playerId === videoId || currentId === videoId || watchId === videoId)) {
    return { reason: 'current-video-unconfirmed' };
  }

  const metadata = responses.map(response => response.microformat?.playerMicroformatRenderer);
  const broadcast = metadata.map(item => item?.liveBroadcastDetails);
  const currentBroadcast = broadcast.find(Boolean);
  if (responses.some(response => response.videoDetails.isUpcoming === true) ||
      currentBroadcast?.endTimestamp || currentBroadcast?.isLiveNow === false ||
      responses[0]?.playabilityStatus?.status === 'LIVE_STREAM_OFFLINE') {
    return { reason: 'broadcast-offline' };
  }

  const liveButton = player.querySelector('.ytp-live-badge:not([disabled])');
  const liveBadge = player.classList.contains('ytp-live') &&
    !!liveButton;
  const liveNow = currentBroadcast?.isLiveNow === true || details.isLive === true ||
    (playerId === videoId && playerData.isLive === true) ||
    (details.isLiveContent === true && liveBadge);
  if (!liveNow) return { reason: 'live-status-unconfirmed' };

  const channelId = details.channelId ?? metadata.find(item => item?.externalChannelId)?.externalChannelId;
  const ownerUrls = metadata.map(item => item?.ownerProfileUrl);
  if (channelId) ownerUrls.push('/channel/' + channelId);
  const owner = watch?.querySelector('ytd-watch-metadata')?.data?.owner?.videoOwnerRenderer;
  const endpoint = owner?.navigationEndpoint?.browseEndpoint;
  if (channelId && endpoint?.browseId === channelId) {
    ownerUrls.push(endpoint.canonicalBaseUrl, owner.navigationEndpoint.commandMetadata?.webCommandMetadata?.url);
  }

  // This stable ID belongs to the default handle even when YouTube omits the handle.
  const target = decodeURIComponent(channel);
  const matches = (target.toLowerCase() === '/@lofigirl' && channelId === 'UCSJ4gkVC6NrvII8umztf0Ow') ||
    ownerUrls.some(value => {
      if (!value) return false;
      try {
        const url = new URL(value, location.origin);
        if (!['https://www.youtube.com', 'https://youtube.com', 'https://m.youtube.com'].includes(url.origin)) return false;
        const path = decodeURIComponent(url.pathname).replace(/\/(featured|videos|streams|live)\/?$/i, '').replace(/\/$/, '');
        return target.startsWith('/channel/') ? path === target : path.toLowerCase() === target.toLowerCase();
      } catch { return false; }
    });
  if (!matches) return { reason: 'channel-unconfirmed' };

  const marker = Symbol.for('lofi-stream-mute.auto-paused');

  function setMuted(muted) {
    read(muted ? 'mute' : 'unMute');
    if (media.muted !== muted) media.muted = muted;
  }

  let action;
  if (operation === 'auto-pause') {
    if (!expectedVideoId || !media.muted || media.paused) return { reason: 'auto-pause-no-longer-needed' };
    read('pauseVideo');
    if (!media.paused) media.pause();
    if (media.paused) {
      media[marker]?.cleanup();
      const cleanup = () => {
        media.removeEventListener('play', cleanup);
        media.removeEventListener('emptied', cleanup);
        delete media[marker];
      };
      media[marker] = { videoId, cleanup };
      media.addEventListener('play', cleanup);
      media.addEventListener('emptied', cleanup);
    }
  } else if (expectedVideoId && media.paused) {
    const autoPaused = media[marker]?.videoId === videoId;
    // Use YouTube's live control first so it applies its own live-edge offset.
    if (liveButton) {
      liveButton.click();
    } else if (typeof player.seekToLiveHead === 'function') {
      read('seekToLiveHead');
    } else if (media.seekable?.length) {
      media.currentTime = media.seekable.end(media.seekable.length - 1);
    }
    if (media.paused) {
      read('playVideo');
      if (media.paused) media.play?.()?.catch(() => {});
    }
    if (autoPaused) setMuted(false);
    action = media.paused ? 'resume-pending' : autoPaused ? 'resumed-unmuted' : 'resumed';
  } else if (expectedVideoId) {
    media[marker]?.cleanup();
    setMuted(!media.muted);
    action = media.muted ? 'muted' : 'unmuted';
  }

  const avatar = watch?.querySelector('ytd-watch-metadata #owner #avatar img, ytd-watch-metadata #owner yt-avatar-shape img');
  return {
    videoId,
    title: details.title || playerData?.title || 'Прямая трансляция',
    muted: media.muted,
    volume: media.volume,
    paused: media.paused,
    action,
    avatar: avatar?.currentSrc || avatar?.src || '',
    author: details.author || playerData?.author || '',
    playing: !media.paused && media.readyState >= 2
  };
}
