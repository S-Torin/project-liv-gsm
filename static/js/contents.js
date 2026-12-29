const contentsNav = document.querySelector('.page-contents');
const contentsLinks = Array.from(contentsNav.querySelectorAll('a[href^="#"]'));
const contentsTargets = contentsLinks.map((link) => document.getElementById(link.hash.slice(1)));
const contentsViewport = window.visualViewport;
let currentContentsLink;
let requestedIndex = -1;
let reachedAnchor = false;

function followFragment() {
  const hash = location.hash === '#overview' ? '#methodology' : location.hash;
  requestedIndex = contentsLinks.findIndex((link) => link.hash === hash);
  reachedAnchor = false;
  markReadingPosition();
}

function anchoredLink(top, height, atEnd) {
  if (requestedIndex < 0) return;
  const target = contentsTargets[requestedIndex];
  const rect = target.getBoundingClientRect();
  const offset = rect.top - top - parseFloat(getComputedStyle(target).scrollMarginTop);
  // Several visible headings can share the same scroll limit on a tall viewport.
  const aligned = Math.abs(offset) <= 2 || (atEnd && offset > 0);
  if (aligned && rect.bottom > top && rect.top < top + height) {
    reachedAnchor = true;
    return contentsLinks[requestedIndex];
  }
  // Once the reader leaves the anchor, scrolling back is ordinary reading again.
  if (reachedAnchor) requestedIndex = -1;
}

function markReadingPosition() {
  const top = contentsViewport?.offsetTop ?? 0;
  const height = contentsViewport?.height ?? window.innerHeight;
  const readingLine = top + height / 4;
  const atEnd = window.scrollY + top + height >= document.documentElement.scrollHeight - 2;
  let next = anchoredLink(top, height, atEnd);
  if (!next) {
    const index = atEnd ? contentsTargets.length - 1 : contentsTargets.findLastIndex((target) => target.getBoundingClientRect().top <= readingLine);
    next = contentsLinks[Math.max(0, index)];
  }
  if (next === currentContentsLink) return;
  currentContentsLink?.removeAttribute('aria-current');
  next.setAttribute('aria-current', 'location');
  currentContentsLink = next;
}

if (contentsViewport) {
  // A phone can pan inside the fixed-width page without scrolling the layout viewport.
  const positionAtEdge = () => {
    contentsNav.style.left = `${contentsViewport.offsetLeft}px`;
    contentsNav.style.top = `${contentsViewport.offsetTop + contentsViewport.height / 2}px`;
    markReadingPosition();
  };
  const sizeToViewport = () => {
    contentsNav.style.setProperty('--contents-width', `${contentsViewport.width}px`);
    contentsNav.style.setProperty('--contents-height', `${contentsViewport.height}px`);
    positionAtEdge();
  };
  contentsViewport.addEventListener('scroll', positionAtEdge, { passive: true });
  contentsViewport.addEventListener('resize', sizeToViewport);
  sizeToViewport();
}

function setContentsOpen(open) {
  contentsNav.toggleAttribute('data-open', open);
}

contentsNav.addEventListener('pointerenter', (event) => {
  if (event.pointerType !== 'touch' && event.buttons === 0) setContentsOpen(true);
});
contentsNav.addEventListener('pointerleave', (event) => {
  if (event.pointerType !== 'touch' && !contentsNav.querySelector(':focus-visible')) setContentsOpen(false);
});
contentsNav.addEventListener('focusin', (event) => {
  if (event.target.matches(':focus-visible')) setContentsOpen(true);
});
contentsNav.addEventListener('focusout', (event) => {
  if (!contentsNav.contains(event.relatedTarget) && !contentsNav.matches(':hover')) setContentsOpen(false);
});
contentsNav.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link) return;
  // A first tap reveals the labels. A drag keeps the browser's native panning.
  if (event.detail > 0 && !contentsNav.hasAttribute('data-open')) {
    event.preventDefault();
    setContentsOpen(true);
  } else {
    setContentsOpen(false);
    if (link.hash === location.hash) followFragment();
  }
});
contentsNav.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setContentsOpen(false);
});
document.addEventListener('pointerdown', (event) => {
  if (!contentsNav.contains(event.target)) setContentsOpen(false);
}, { passive: true });
document.addEventListener('scroll', markReadingPosition, { passive: true });
window.addEventListener('resize', markReadingPosition);
window.addEventListener('hashchange', followFragment);
window.addEventListener('pageshow', followFragment);
followFragment();
