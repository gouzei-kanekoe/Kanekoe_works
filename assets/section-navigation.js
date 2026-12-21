(function () {
  'use strict';

  const titleEl = document.querySelector('.page-title');
  if (!titleEl || !titleEl.parentNode) return;

  const PAGES = [
    { file: 'index.html', label: '返回主頁' },
    { file: 'about.html', label: '鐘聲是誰' },
    { file: 'serial.html', label: '連載作品' },
    { file: 'misc.html', label: '各種各種' },
    { file: 'discord.html', label: '見字寫文' },
    { file: 'contact.html', label: '聯絡方式' }
  ];
  const HINT_KEY = 'kanekoeSectionNavHintSeen';
  const currentFile = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const finePointer = window.matchMedia('(min-width: 769px) and (hover: hover) and (pointer: fine)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const headerEl = document.createElement('header');
  headerEl.className = 'section-nav-header';
  titleEl.before(headerEl);

  const shellEl = document.createElement('div');
  shellEl.className = 'section-nav-shell';
  headerEl.append(titleEl, shellEl);

  const triggerEl = document.createElement('button');
  triggerEl.type = 'button';
  triggerEl.className = 'section-nav-trigger';
  triggerEl.setAttribute('aria-expanded', 'false');
  triggerEl.setAttribute('aria-controls', 'section-nav-menu');
  triggerEl.textContent = '目錄';
  shellEl.appendChild(triggerEl);

  const menuEl = document.createElement('nav');
  menuEl.id = 'section-nav-menu';
  menuEl.className = 'section-nav-menu';
  menuEl.setAttribute('aria-label', '網站目錄');
  menuEl.setAttribute('aria-hidden', 'true');

  const visualEl = document.createElement('div');
  visualEl.className = 'section-nav-visual';
  visualEl.setAttribute('aria-hidden', 'true');
  const quoteLines = ['手是應該用來', '擁抱別人，創', '造奇蹟，而不', '是傷害自己。'];
  quoteLines.forEach((line, lineIndex) => {
    Array.from(line).forEach((character, characterIndex) => {
      const characterEl = document.createElement('span');
      characterEl.className = 'section-nav-visual-char';
      characterEl.textContent = character;
      characterEl.style.gridColumn = String(quoteLines.length - lineIndex);
      characterEl.style.gridRow = String(characterIndex + 1);
      visualEl.appendChild(characterEl);
    });
  });
  menuEl.appendChild(visualEl);

  PAGES.forEach(page => {
    const linkEl = document.createElement('a');
    linkEl.className = 'section-nav-link';
    linkEl.href = page.file;
    linkEl.textContent = page.label;
    linkEl.dataset.targetFile = page.file;
    if (page.file.toLowerCase() === currentFile) linkEl.setAttribute('aria-current', 'page');
    linkEl.tabIndex = -1;
    menuEl.appendChild(linkEl);
  });
  shellEl.appendChild(menuEl);

  const backdropEl = document.createElement('div');
  backdropEl.className = 'section-nav-backdrop';
  backdropEl.setAttribute('aria-hidden', 'true');
  shellEl.insertBefore(backdropEl, menuEl);

  let isOpen = false;
  let isPinned = false;
  let closeTimer = 0;

  function menuLinks() {
    return Array.from(menuEl.querySelectorAll('.section-nav-link'));
  }

  function updateMenuState(open) {
    isOpen = open;
    shellEl.classList.toggle('is-open', open);
    headerEl.classList.toggle('has-open-menu', open);
    document.documentElement.classList.toggle('section-nav-overlay-open', open);
    document.body.classList.toggle('section-nav-overlay-open', open);
    triggerEl.setAttribute('aria-expanded', String(open));
    menuEl.setAttribute('aria-hidden', String(!open));
    menuLinks().forEach(linkEl => {
      linkEl.tabIndex = open ? 0 : -1;
    });
  }

  function openMenu(options) {
    window.clearTimeout(closeTimer);
    if (options && options.pin) isPinned = true;
    if (isOpen) return;
    updateMenuState(true);
  }

  function closeMenu(options) {
    window.clearTimeout(closeTimer);
    isPinned = false;
    updateMenuState(false);
    if (options && options.focusTrigger) triggerEl.focus({ preventScroll: true });
  }

  function scheduleClose() {
    window.clearTimeout(closeTimer);
    if (isPinned) return;
    closeTimer = window.setTimeout(() => {
      if (!menuEl.matches(':focus-within')) closeMenu();
    }, 240);
  }

  shellEl.addEventListener('pointerenter', () => {
    if (finePointer.matches) openMenu();
  });

  shellEl.addEventListener('pointerleave', () => {
    if (finePointer.matches) scheduleClose();
  });

  shellEl.addEventListener('focusout', event => {
    if (event.relatedTarget && !shellEl.contains(event.relatedTarget)) closeMenu();
  });

  triggerEl.addEventListener('click', () => {
    if (finePointer.matches) {
      if (isOpen && isPinned) closeMenu();
      else openMenu({ pin: true });
      return;
    }

    if (isOpen) closeMenu();
    else openMenu({ pin: true });
  });

  document.addEventListener('pointerdown', event => {
    if (isOpen && !shellEl.contains(event.target)) closeMenu();
  }, true);

  backdropEl.addEventListener('click', () => {
    if (isOpen) closeMenu({ focusTrigger: true });
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      closeMenu({ focusTrigger: true });
    }
  });

  function setTransitionFlag(targetFile) {
    try {
      if (targetFile === 'index.html') sessionStorage.setItem('returnToMenu', '1');
      else sessionStorage.setItem('aboutEntry', '1');
    } catch (error) {}
  }

  function navigateWithTransition(linkEl, targetFile) {
    setTransitionFlag(targetFile);
    document.documentElement.classList.add('leaving-to-index');
    const delay = reduceMotion.matches ? 0 : 460;
    window.setTimeout(() => {
      window.location.href = linkEl.href;
    }, delay);
  }

  menuEl.addEventListener('click', event => {
    const linkEl = event.target.closest('.section-nav-link');
    if (!linkEl) {
      if (!finePointer.matches && isOpen) closeMenu({ focusTrigger: true });
      return;
    }
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;

    const targetFile = linkEl.dataset.targetFile.toLowerCase();
    event.preventDefault();
    if (targetFile === currentFile) {
      closeMenu({ focusTrigger: true });
      return;
    }
    navigateWithTransition(linkEl, targetFile);
  });

  function readHintSeen() {
    try {
      return localStorage.getItem(HINT_KEY) === '1';
    } catch (error) {
      try {
        return sessionStorage.getItem(HINT_KEY) === '1';
      } catch (sessionError) {
        return false;
      }
    }
  }

  function markHintSeen() {
    try {
      localStorage.setItem(HINT_KEY, '1');
      return;
    } catch (error) {}
    try {
      sessionStorage.setItem(HINT_KEY, '1');
    } catch (sessionError) {}
  }

  function showFirstVisitHint() {
    if (readHintSeen()) return;

    const hintEl = document.createElement('div');
    hintEl.className = 'section-nav-hint';
    hintEl.setAttribute('role', 'status');
    hintEl.setAttribute('aria-live', 'polite');
    hintEl.innerHTML = '點擊右上方「目錄」，即可切換頁面。<span class="section-nav-hint-detail">點擊畫面任一處關閉</span>';
    shellEl.appendChild(hintEl);
    markHintSeen();
    triggerEl.addEventListener('pointerenter', dismissHint, { once: true });

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => hintEl.classList.add('is-visible'));
    });

    let dismissed = false;
    function dismissHint() {
      if (dismissed) return;
      dismissed = true;
      hintEl.classList.remove('is-visible');
      document.removeEventListener('pointerdown', dismissHint, true);
      document.removeEventListener('keydown', dismissHint, true);
      window.setTimeout(() => hintEl.remove(), reduceMotion.matches ? 0 : 480);
    }

    document.addEventListener('pointerdown', dismissHint, true);
    document.addEventListener('keydown', dismissHint, true);
  }

  document.body.classList.add('section-nav-ready');
  showFirstVisitHint();
})();
