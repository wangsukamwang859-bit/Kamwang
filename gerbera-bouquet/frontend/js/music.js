/**
 * Dual-mode looping music controller:
 * 1) Plays persisted local audio via backend /api/music/stream if uploaded/present
 * 2) Otherwise streams Powfu - "a castle by the sea" (RWoYFSut218) via YouTube IFrame API on repeat
 */
export class MusicController {
  constructor({ onStatusChange }) {
    this.onStatusChange = onStatusChange;
    this.audioEl = document.getElementById('localAudio');
    this.ytPlayer = null;
    this.ytReady = false;
    this.ytApiPromise = null;
    this.mode = 'youtube'; // 'local' | 'youtube'
    this.isPlaying = false;
    this.volume = 72;
    this.config = null;
    this.pendingPlay = false;
  }

  init(musicConfig) {
    this.config = musicConfig;
    this.audioEl.loop = true;
    this.audioEl.volume = this.volume / 100;

    if (musicConfig.hasLocalFile && musicConfig.streamUrl) {
      this.mode = 'local';
      this.audioEl.src = `${musicConfig.streamUrl}?t=${Date.now()}`;
      this._emit('Ready (local file · repeat)', false);
    } else {
      this.mode = 'youtube';
      this._loadYouTubeApi().catch(() => {
        this._emit('YouTube offline — upload local audio to play', false);
      });
    }
  }

  _emit(statusText, playing) {
    this.isPlaying = playing;
    if (this.onStatusChange) {
      this.onStatusChange({ statusText, isPlaying: playing, mode: this.mode });
    }
  }

  _loadYouTubeApi() {
    if (this.ytApiPromise) return this.ytApiPromise;

    this.ytApiPromise = new Promise((resolve, reject) => {
      if (window.YT && window.YT.Player) {
        this._createYtPlayer(resolve);
        return;
      }

      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevReady) prevReady();
        this._createYtPlayer(resolve);
      };

      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => reject(new Error('Failed to load YouTube IFrame API'));
      document.head.appendChild(script);
    });

    return this.ytApiPromise;
  }

  _createYtPlayer(resolve) {
    const videoId = (this.config && this.config.youtubeId) || 'RWoYFSut218';
    this.ytPlayer = new window.YT.Player('ytPlayerMount', {
      height: '1',
      width: '1',
      videoId,
      playerVars: {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        loop: 1,
        playlist: videoId,
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
      },
      events: {
        onReady: () => {
          this.ytReady = true;
          this.ytPlayer.setVolume(this.volume);
          if (this.pendingPlay && this.mode === 'youtube') {
            this.pendingPlay = false;
            this.ytPlayer.playVideo();
          } else {
            this._emit('Powfu · a castle by the sea (ready)', false);
          }
          resolve();
        },
        onStateChange: (event) => {
          if (this.mode !== 'youtube') return;
          const YTState = window.YT.PlayerState;
          if (event.data === YTState.ENDED) {
            this.ytPlayer.seekTo(0, true);
            this.ytPlayer.playVideo();
            this._emit('Playing on repeat', true);
          } else if (event.data === YTState.PLAYING) {
            this._emit('Playing on repeat', true);
          } else if (event.data === YTState.PAUSED) {
            this._emit('Paused', false);
          } else if (event.data === YTState.BUFFERING) {
            this._emit('Buffering...', true);
          }
        },
        onError: () => {
          this._emit('Stream unavailable — use "Add MP3" for offline playback', false);
        },
      },
    });
  }

  async play() {
    if (this.mode === 'local') {
      try {
        await this.audioEl.play();
        this._emit(`Playing on repeat · ${this.config?.localFilename || 'Local'}`, true);
      } catch {
        this._emit('Click play to start music', false);
      }
      return;
    }

    if (this.ytReady && this.ytPlayer) {
      this.ytPlayer.setVolume(this.volume);
      this.ytPlayer.playVideo();
      this._emit('Playing on repeat', true);
    } else {
      this.pendingPlay = true;
      this._emit('Connecting stream...', true);
      this._loadYouTubeApi().catch(() => {
        this._emit('YouTube blocked/offline — upload MP3 to play', false);
      });
    }
  }

  pause() {
    this.pendingPlay = false;
    if (this.mode === 'local') {
      this.audioEl.pause();
      this._emit('Paused', false);
      return;
    }
    if (this.ytReady && this.ytPlayer) {
      this.ytPlayer.pauseVideo();
      this._emit('Paused', false);
    }
  }

  toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(100, Number(val)));
    this.audioEl.volume = this.volume / 100;
    if (this.ytReady && this.ytPlayer && typeof this.ytPlayer.setVolume === 'function') {
      this.ytPlayer.setVolume(this.volume);
    }
  }

  async uploadLocalAudio(file) {
    const res = await fetch('/api/music/upload', {
      method: 'POST',
      headers: {
        'X-Filename': encodeURIComponent(file.name),
        'Content-Type': 'application/octet-stream',
      },
      body: file,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Upload failed');
    }

    // Stop YouTube if playing and switch seamlessly to backend stream
    if (this.ytReady && this.ytPlayer) {
      this.ytPlayer.pauseVideo();
    }
    this.mode = 'local';
    this.config = { ...(this.config || {}), hasLocalFile: true, localFilename: data.filename, streamUrl: data.streamUrl };
    this.audioEl.src = `${data.streamUrl}?t=${Date.now()}`;
    await this.play();
    return data;
  }
}

