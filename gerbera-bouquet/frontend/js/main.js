import { GerberaBouquetScene } from './gerbera3d.js';
import { MusicController } from './music.js';
import { initFloatingAtmosphere, initNightSkyCanvas } from './atmosphere.js';

async function bootstrap() {
  const atmosphereCanvas = document.getElementById('floatingAtmosphere');
  initFloatingAtmosphere(atmosphereCanvas);

  const envelopeOverlay = document.getElementById('envelopeOverlay');
  const envelopeButton = document.getElementById('envelopeButton');
  const replayEnvelopeBtn = document.getElementById('replayEnvelopeBtn');

  const stageEl = document.getElementById('bouquetStage');
  const eyebrowEl = document.getElementById('noteEyebrow');
  const dedicationEl = document.getElementById('noteDedication');
  const messageEl = document.getElementById('noteMessage');
  const signatureEl = document.getElementById('noteSignature');

  const toggleNoteBtn = document.getElementById('toggleNoteBtn');
  const noteDrawer = document.getElementById('noteDrawer');
  const rotateBtn = document.getElementById('toggleRotateBtn');
  const rearrangeBtn = document.getElementById('rearrangeBtn');
  const zoomInBtn = document.getElementById('zoomInBtn');
  const zoomOutBtn = document.getElementById('zoomOutBtn');
  const presetBtns = document.querySelectorAll('[data-camera-preset]');

  const reasonsGrid = document.getElementById('reasonsGrid');
  const revealAllReasonsBtn = document.getElementById('revealAllReasonsBtn');
  const toggleAddReasonBtn = document.getElementById('toggleAddReasonBtn');
  const addReasonForm = document.getElementById('addReasonForm');
  const reasonTitleInput = document.getElementById('reasonTitleInput');
  const reasonDetailInput = document.getElementById('reasonDetailInput');
  const reasonAccentSelect = document.getElementById('reasonAccentSelect');

  const albumGrid = document.getElementById('albumGrid');
  const photoUploadInput = document.getElementById('photoUploadInput');
  const lightboxView = document.getElementById('lightboxView');
  const lightboxBackdrop = document.getElementById('lightboxBackdrop');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');

  const nightSkyCanvas = document.getElementById('nightSkyCanvas');
  const wishStarLabel = document.getElementById('wishStarLabel');
  const wishStarText = document.getElementById('wishStarText');
  const makeWishBtn = document.getElementById('makeWishBtn');

  const playPauseBtn = document.getElementById('musicToggleBtn');
  const musicStatusEl = document.getElementById('musicStatus');
  const volumeSlider = document.getElementById('volumeSlider');
  const uploadInput = document.getElementById('localAudioUpload');

  let photos = [];
  let activeLightboxIdx = 0;

  const openLightbox = (idx) => {
    if (!photos.length) return;
    activeLightboxIdx = (idx + photos.length) % photos.length;
    const item = photos[activeLightboxIdx];
    lightboxImg.src = item.url;
    lightboxCaption.textContent = item.caption;
    lightboxView.hidden = false;
  };

  const renderReasons = (reasons, openAll = false) => {
    reasonsGrid.innerHTML = '';
    (reasons || []).forEach((item, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `reason-card accent-${item.accent || 'lavender'}${openAll || idx === 0 ? ' is-open' : ''}`;

      const top = document.createElement('div');
      top.className = 'reason-top';
      const num = document.createElement('span');
      num.className = 'reason-num';
      num.textContent = `#${idx + 1}`;
      top.appendChild(num);

      const title = document.createElement('h3');
      title.className = 'reason-title';
      title.textContent = item.title;

      const detail = document.createElement('p');
      detail.className = 'reason-detail';
      detail.textContent = item.detail;

      const hint = document.createElement('p');
      hint.className = 'reason-toggle-hint';
      hint.textContent = 'Tap to read ♡';

      card.append(top, title, detail, hint);
      card.addEventListener('click', () => {
        card.classList.toggle('is-open');
      });
      reasonsGrid.appendChild(card);
    });
  };

  const renderAlbum = (list) => {
    photos = list || [];
    albumGrid.innerHTML = '';

    photos.forEach((photo, idx) => {
      const card = document.createElement('article');
      card.className = 'polaroid-item';
      card.style.transform = `rotate(${photo.tiltDeg || 0}deg)`;

      const tape = document.createElement('span');
      tape.className = `washi-tape tape-${photo.tape || 'sky'}`;

      const imgBtn = document.createElement('button');
      imgBtn.type = 'button';
      imgBtn.className = 'polaroid-img-btn';
      const img = document.createElement('img');
      img.src = photo.url;
      img.alt = photo.caption;
      imgBtn.appendChild(img);
      imgBtn.addEventListener('click', () => openLightbox(idx));

      const captionInput = document.createElement('input');
      captionInput.type = 'text';
      captionInput.className = 'polaroid-caption';
      captionInput.value = photo.caption;
      captionInput.maxLength = 120;
      captionInput.setAttribute('aria-label', 'Photo caption');
      captionInput.addEventListener('change', async () => {
        const res = await fetch('/api/photos', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: photo.filename, caption: captionInput.value }),
        });
        const updated = await res.json();
        if (updated.photos) photos = updated.photos;
      });

      card.append(tape, imgBtn, captionInput);
      albumGrid.appendChild(card);
    });

    scene.loadPhotosOnTable(photos);
  };

  const scene = new GerberaBouquetScene(stageEl, {
    onPhotoClick: (idx) => openLightbox(idx),
  });
  scene.start();

  const nightSky = initNightSkyCanvas(nightSkyCanvas, (wish) => {
    wishStarLabel.textContent = wish.label;
    wishStarText.textContent = wish.text;
  });
  makeWishBtn.addEventListener('click', () => nightSky.spawnShootingStar());

  const music = new MusicController({
    onStatusChange: ({ statusText, isPlaying }) => {
      musicStatusEl.textContent = statusText;
      playPauseBtn.textContent = isPlaying ? '❚❚' : '▶';
      playPauseBtn.setAttribute('aria-label', isPlaying ? 'Pause music' : 'Play music');
      playPauseBtn.classList.toggle('is-playing', isPlaying);
    },
  });

  // Load bouquet, letter, Polaroid album, reasons, and music config from Python backend
  const response = await fetch('/api/bouquet');
  const payload = await response.json();
  const { blueprint, note, music: musicCfg, photos: initialPhotos, reasons: initialReasons } = payload;

  scene.loadBlueprint(blueprint);
  music.init(musicCfg);
  renderAlbum(initialPhotos);
  renderReasons(initialReasons);

  eyebrowEl.textContent = note.eyebrow;
  dedicationEl.textContent = note.dedication;
  messageEl.textContent = note.message;
  signatureEl.textContent = note.signature;

  // Envelope Opening Animation -> starts music & reveals 3D bouquet + letter
  const triggerOpenEnvelope = () => {
    if (envelopeButton.classList.contains('is-opening')) return;
    envelopeButton.classList.add('is-opening');
    music.play();

    setTimeout(() => {
      envelopeOverlay.classList.add('is-hidden');
      noteDrawer.classList.add('is-visible');
    }, 1050);
  };

  envelopeButton.addEventListener('click', triggerOpenEnvelope);

  replayEnvelopeBtn.addEventListener('click', () => {
    envelopeButton.classList.remove('is-opening');
    envelopeOverlay.classList.remove('is-hidden');
  });

  if (new URLSearchParams(window.location.search).get('preview') === '1') {
    envelopeOverlay.classList.add('is-hidden');
    noteDrawer.classList.add('is-visible');
  }

  toggleNoteBtn.addEventListener('click', () => {
    const visible = noteDrawer.classList.toggle('is-visible');
    toggleNoteBtn.textContent = visible ? 'Hide Letter' : 'Read Letter';
  });

  rotateBtn.addEventListener('click', () => {
    const active = scene.toggleAutoRotate();
    rotateBtn.classList.toggle('is-active', active);
  });

  zoomInBtn.addEventListener('click', () => scene.zoomBy(0.84));
  zoomOutBtn.addEventListener('click', () => scene.zoomBy(1.18));

  rearrangeBtn.addEventListener('click', async () => {
    rearrangeBtn.disabled = true;
    try {
      const res = await fetch('/api/bouquet?regenerate=1');
      const next = await res.json();
      scene.loadBlueprint(next.blueprint);
    } finally {
      rearrangeBtn.disabled = false;
    }
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      presetBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      scene.setCameraPreset(btn.dataset.cameraPreset);
    });
  });

  revealAllReasonsBtn.addEventListener('click', () => {
    const cards = reasonsGrid.querySelectorAll('.reason-card');
    const allOpen = Array.from(cards).every((c) => c.classList.contains('is-open'));
    cards.forEach((c) => c.classList.toggle('is-open', !allOpen));
    revealAllReasonsBtn.textContent = allOpen ? 'Open All Cards' : 'Fold Cards';
  });

  toggleAddReasonBtn.addEventListener('click', () => {
    addReasonForm.hidden = !addReasonForm.hidden;
  });

  addReasonForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await fetch('/api/reasons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: reasonTitleInput.value,
        detail: reasonDetailInput.value,
        accent: reasonAccentSelect.value,
      }),
    });
    const data = await res.json();
    if (res.ok && data.reasons) {
      renderReasons(data.reasons, true);
      reasonTitleInput.value = '';
      reasonDetailInput.value = '';
      addReasonForm.hidden = true;
    }
  });

  photoUploadInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await fetch('/api/photos/upload', {
      method: 'POST',
      headers: {
        'X-Filename': encodeURIComponent(file.name),
        'X-Caption': encodeURIComponent('our favorite memory ♡'),
        'Content-Type': 'application/octet-stream',
      },
      body: file,
    });
    const data = await res.json();
    if (res.ok && data.photos) {
      renderAlbum(data.photos);
    }
    photoUploadInput.value = '';
  });

  lightboxClose.addEventListener('click', () => { lightboxView.hidden = true; });
  lightboxBackdrop.addEventListener('click', () => { lightboxView.hidden = true; });
  lightboxPrev.addEventListener('click', () => openLightbox(activeLightboxIdx - 1));
  lightboxNext.addEventListener('click', () => openLightbox(activeLightboxIdx + 1));

  window.addEventListener('keydown', (e) => {
    if (lightboxView.hidden) return;
    if (e.key === 'Escape') lightboxView.hidden = true;
    else if (e.key === 'ArrowLeft') openLightbox(activeLightboxIdx - 1);
    else if (e.key === 'ArrowRight') openLightbox(activeLightboxIdx + 1);
  });

  playPauseBtn.addEventListener('click', () => music.toggle());
  volumeSlider.addEventListener('input', (e) => music.setVolume(e.target.value));

  uploadInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    musicStatusEl.textContent = 'Saving audio to server...';
    try {
      await music.uploadLocalAudio(file);
    } catch (err) {
      musicStatusEl.textContent = err.message;
    }
  });
}

bootstrap().catch((err) => {
  console.error(err);
  const status = document.getElementById('musicStatus');
  if (status) status.textContent = 'Failed to connect to backend server.';
});
