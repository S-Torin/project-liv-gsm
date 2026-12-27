function setupMapPlayer(media) {
  const video = media.querySelector('video');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'map-play';
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path/></svg>';
  const symbol = button.querySelector('path');
  let failed = false;
  let hideTimer;

  function updateButton() {
    if (failed) {
      button.setAttribute('aria-label', 'Retry playback');
      symbol.setAttribute('d', 'M12 4a8 8 0 1 1-8 8h2a6 6 0 1 0 2-4.47L11 10H3V2l3.5 3.5A8 8 0 0 1 12 4Z');
    } else if (video.paused) {
      button.setAttribute('aria-label', video.ended ? 'Replay' : 'Play');
      symbol.setAttribute('d', 'M6 3L21 12L6 21Z');
    } else {
      button.setAttribute('aria-label', 'Pause');
      symbol.setAttribute('d', 'M5 4H10V20H5ZM14 4H19V20H14Z');
    }
  }

  function hide() {
    clearTimeout(hideTimer);
    button.classList.remove('is-visible');
  }

  function reveal(briefly) {
    clearTimeout(hideTimer);
    button.classList.add('is-visible');
    if (briefly) hideTimer = setTimeout(hide, 1100);
  }

  function hover(event) {
    if (event.pointerType === 'mouse') reveal(!video.paused);
  }
  button.addEventListener('pointerenter', hover);
  button.addEventListener('pointermove', hover);
  button.addEventListener('pointerleave', hide);
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) reveal(!video.paused);
  });
  button.addEventListener('blur', hide);

  function showRetry() {
    failed = true;
    updateButton();
  }

  button.addEventListener('click', event => {
    if (failed) {
      failed = false;
      video.load();
    }
    if (video.paused) {
      video.play().catch(error => {
        if (error.name !== 'AbortError') showRetry();
      });
    } else {
      video.pause();
    }
    reveal(event.pointerType !== 'mouse' || !video.paused);
  });
  video.addEventListener('play', updateButton);
  video.addEventListener('pause', updateButton);
  video.addEventListener('ended', updateButton);
  video.addEventListener('error', showRetry);

  function suspend() {
    if (!video.paused) video.pause();
    hide();
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) suspend();
  });
  observer.observe(video);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend();
  });

  updateButton();
  media.append(button);
  video.controls = false;
}

function setupBibtexCopy(button, code) {
  const label = button.textContent;
  let resetTimer;
  button.hidden = false;
  button.setAttribute('aria-live', 'polite');
  button.addEventListener('click', async () => {
    clearTimeout(resetTimer);
    const copied = await navigator.clipboard?.writeText?.(code.textContent)
      .then(() => true, () => false);
    if (!copied) window.getSelection().selectAllChildren(code);
    button.textContent = copied ? 'Copied' : 'Text selected — copy manually';
    resetTimer = setTimeout(() => { button.textContent = label; }, 3000);
  });
}

setupMapPlayer(document.querySelector('#hybrid-map .map-media'));
setupBibtexCopy(document.querySelector('.copy-bibtex'), document.getElementById('bibtex'));
