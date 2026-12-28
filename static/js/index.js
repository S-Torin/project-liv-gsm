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

function setupBookCover() {
  const root = document.documentElement;
  const main = document.getElementById('main-content');
  const cover = document.querySelector('.publication-cover');
  const opener = cover?.querySelector('.cover-scroll');
  if (!main || !opener) return;

  // A touchscreen laptop can report a fine primary pointer as well.
  if (navigator.maxTouchPoints > 0) {
    main.dataset.touch = '';
    return;
  }

  const desktop = matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const codeNote = document.getElementById('code-note');
  let listeners;
  let timer;
  let destination;

  function setInactive(element, inactive) {
    element.inert = inactive;
    if (inactive) element.setAttribute('aria-hidden', 'true');
    else element.removeAttribute('aria-hidden');
  }

  function stopListening() {
    clearTimeout(timer);
    listeners?.abort();
  }

  function closeCodeNote() {
    if (codeNote.hidePopover && codeNote.matches(':popover-open')) {
      codeNote.hidePopover();
    } else if (codeNote.classList.contains('is-open')) {
      codeNote.classList.remove('is-open');
      document.querySelectorAll('[popovertarget="code-note"]').forEach(button => {
        button.setAttribute('aria-expanded', 'false');
      });
    }
  }

  function finishOpening() {
    stopListening();
    cover.hidden = true;
    setInactive(cover, true);
    root.classList.add('cover-open');
    root.classList.remove('cover-leaving');
    setInactive(main, false);

    // Native fragment navigation preserves history and the contents index's hashchange.
    if (destination && location.hash !== `#${destination.id}`) location.hash = destination.id;
    if (destination) destination.scrollIntoView({ behavior: 'instant' });
    else window.scrollTo({ top: 0, behavior: 'instant' });
    if (!destination || destination === main) main.focus({ preventScroll: true });
  }

  function open(target) {
    if (root.classList.contains('cover-open') || root.classList.contains('cover-leaving')) return;
    closeCodeNote();
    destination = target;
    if (reduced.matches) {
      finishOpening();
      return;
    }
    root.classList.add('cover-leaving');
    cover.addEventListener('transitionend', event => {
      if (event.target === cover && event.propertyName === 'opacity') finishOpening();
    }, { signal: listeners.signal });
    timer = setTimeout(finishOpening, 500);
  }

  function handleAnchor(event) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!main.contains(target) && target !== document.body) return;
    event.preventDefault();
    open(target);
  }

  function handleWheel(event) {
    if (event.ctrlKey || event.deltaY <= 0) return;
    event.preventDefault();
    open();
  }

  function followHash() {
    if (!location.hash || location.hash === '#top') return;
    const target = document.getElementById(location.hash.slice(1));
    if (main.contains(target)) {
      closeCodeNote();
      destination = target;
      finishOpening();
    }
  }

  function updateMode() {
    stopListening();
    closeCodeNote();
    root.classList.remove('book-cover', 'cover-leaving', 'cover-open');
    cover.hidden = false;
    setInactive(cover, false);
    setInactive(main, false);
    if (!desktop.matches) return;

    root.classList.add('book-cover');
    setInactive(main, true);
    window.scrollTo({ top: 0, behavior: 'instant' });
    listeners = new AbortController();
    const { signal } = listeners;
    opener.addEventListener('click', () => open(), { signal });
    document.addEventListener('click', handleAnchor, { signal });
    window.addEventListener('wheel', handleWheel, { passive: false, signal });
    window.addEventListener('hashchange', followHash, { signal });
    reduced.addEventListener('change', () => {
      if (reduced.matches && root.classList.contains('cover-leaving')) finishOpening();
    }, { signal });
    followHash();
  }

  desktop.addEventListener('change', updateMode);
  updateMode();
}

setupBookCover();
