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
  video.addEventListener('ended', () => {
    video.load();
    updateButton();
  });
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
  const coverSpacer = document.querySelector('.cover-spacer');
  if (!document.querySelector('.cover-curtain')) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scrollCoverSupported = CSS.supports?.('animation-timeline', 'scroll()') ?? false;
  let activeDesktop = null;

  // Keep this in sync with the initial cover selection in the document head.
  function isDesktopCoverMode() {
    var width = window.innerWidth;
    var scale = window.visualViewport ? window.visualViewport.scale : 1;
    var forcedMobile = Math.abs(width - 1440) < 2 && scale < 0.85;
    return width >= 900 && !forcedMobile;
  }

  function updateCoverFallback() {
    const desktop = isDesktopCoverMode();
    if (desktop !== activeDesktop) {
      activeDesktop = desktop;
      root.classList.toggle('cover-desktop', desktop);
      if (!desktop) root.classList.remove('cover-manual', 'cover-open');
    }
    if (!desktop) return;

    root.classList.toggle('cover-manual', reduced.matches || !scrollCoverSupported);
    // Both modes use the completed scroll position to anchor the Code popover.
    const threshold = (coverSpacer?.offsetHeight ?? window.innerHeight) - 1;
    root.classList.toggle('cover-open', window.scrollY >= threshold);
  }

  window.addEventListener('scroll', updateCoverFallback, { passive: true });
  window.addEventListener('resize', updateCoverFallback);
  window.addEventListener('pageshow', updateCoverFallback);
  window.visualViewport?.addEventListener('resize', updateCoverFallback);
  reduced.addEventListener('change', updateCoverFallback);
  document.querySelector('.skip-link')?.addEventListener('click', () => {
    const main = document.getElementById('main-content');
    const focusMain = () => {
      if (location.hash === '#main-content') main.focus({ preventScroll: true });
    };
    requestAnimationFrame(() => {
      focusMain();
      // During a smooth scroll the cover can still be hiding the focus target.
      if (document.activeElement !== main && location.hash === '#main-content') {
        document.addEventListener('scrollend', focusMain, { once: true });
      }
    });
  });
  document.querySelector('.cover-scroll')?.addEventListener('click', () => {
    window.scrollTo({
      top: coverSpacer?.offsetHeight ?? window.innerHeight,
      behavior: reduced.matches ? 'auto' : 'smooth',
    });
  });
  requestAnimationFrame(updateCoverFallback);
  window.addEventListener('load', updateCoverFallback, { once: true });
  updateCoverFallback();
}

setupBookCover();

const researchSwitcher = document.querySelector('.research-switcher');
if (researchSwitcher) {
  const researchToggle = researchSwitcher.querySelector('.research-toggle');
  const setResearchOpen = (open) => {
    researchSwitcher.toggleAttribute('data-open', open);
    researchToggle.setAttribute('aria-expanded', String(open));
  };
  researchSwitcher.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') setResearchOpen(true);
  });
  researchSwitcher.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') setResearchOpen(false);
  });
  researchToggle.addEventListener('click', () => {
    setResearchOpen(!researchSwitcher.hasAttribute('data-open'));
  });
  researchSwitcher.addEventListener('focusout', (event) => {
    if (!researchSwitcher.contains(event.relatedTarget)) setResearchOpen(false);
  });
  researchSwitcher.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && researchSwitcher.hasAttribute('data-open')) {
      setResearchOpen(false);
      researchToggle.focus();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!researchSwitcher.contains(event.target)) setResearchOpen(false);
  });
}
