(() => {
  const service = document.querySelector('[data-service-view]');
  if (service) {
    const detailLinks = service.querySelectorAll('a.metric-card');
    const syncServiceView = () => {
      const showHistory = location.hash === '#history';
      service.dataset.serviceView = showHistory ? 'history' : 'plan';
      const returnTo = location.pathname.split('/').at(-1) + (showHistory ? '#history' : '');
      for (const link of detailLinks) {
        const url = new URL(link.href);
        url.searchParams.set('from', returnTo);
        link.href = url.href;
      }
    };
    syncServiceView();
    window.addEventListener('popstate', syncServiceView);
    window.addEventListener('hashchange', syncServiceView);

    service.addEventListener('click', event => {
      const tab = event.target.closest('[data-service-tab]');
      if (!tab || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey || event.defaultPrevented) return;
      event.preventDefault();

      const view = tab.dataset.serviceTab;
      if (view === service.dataset.serviceView) return;

      const url = new URL(location.href);
      url.hash = view === 'history' ? 'history' : '';
      history.pushState(null, '', url);
      syncServiceView();
      service.querySelector(`[aria-current="page"][data-service-tab="${view}"]`)
        .focus({ preventScroll: true });
    });
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if ('IntersectionObserver' in window) {
    const demoLinks = document.querySelectorAll('main a[data-interaction-hint]:not([aria-current="page"])');
    let entryHintsPending = true;
    let hintWait;
    let hintTimer;
    const entryHints = new IntersectionObserver((entries, observer) => {
      observer.disconnect();
      if (!hintWait || document.hidden || reducedMotion.matches) return;
      hintWait = undefined;
      entryHintsPending = false;
      for (const { target, intersectionRatio } of entries) {
        if (intersectionRatio < 0.7) continue;
        target.classList.add('demo-link');
        const hint = document.createElement('span');
        hint.className = 'interaction-hint';
        hint.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.className = 'interaction-hint-label';
        label.textContent = target.dataset.interactionHint;
        hint.append(label);
        hint.addEventListener('animationend', () => hint.remove(), { once: true });
        hint.addEventListener('animationcancel', () => hint.remove(), { once: true });
        target.append(hint);
      }
    }, { threshold: 0.7 });

    function waitForEntryAnimations(wait, delayElapsed = false) {
      if (hintWait !== wait || document.hidden || reducedMotion.matches) return;
      const playing = document.getAnimations().filter(animation =>
        animation.playState === 'running' && Number.isFinite(animation.effect?.getComputedTiming().endTime),
      );
      if (playing.length) {
        window.clearTimeout(hintTimer);
        hintTimer = undefined;
        Promise.allSettled(playing.map(animation => animation.finished))
          .then(() => waitForEntryAnimations(wait));
        return;
      }

      if (delayElapsed) {
        for (const link of demoLinks) entryHints.observe(link);
      } else if (hintTimer === undefined) {
        hintTimer = window.setTimeout(() => {
          hintTimer = undefined;
          waitForEntryAnimations(wait, true);
        }, 1000);
      }
    }

    window.addEventListener('pagehide', () => {
      hintWait = undefined;
      window.clearTimeout(hintTimer);
      hintTimer = undefined;
      entryHints.disconnect();
      for (const hint of document.querySelectorAll('.interaction-hint')) hint.remove();
    });

    const root = document.documentElement;
    const targets = [...document.querySelectorAll(
      '.profile-chart-trigger, .metric-card, .waist-chart-trigger, .recovery-progress',
    )];
    const scopes = new Map(targets.map(target => [
      target, target.closest('[data-motion-scope]') ?? target,
    ]));
    const profileChart = document.querySelector('.profile-chart-trigger');
    const observer = new IntersectionObserver(entries => {
      for (const { target, intersectionRatio } of entries) {
        const isMetricCard = target.classList.contains('metric-card');
        if (isMetricCard && intersectionRatio < 0.45) target.classList.remove('play-metric-chart');
        if (intersectionRatio < 0.7) continue;

        scopes.get(target).classList.add('play-motion');
        if (isMetricCard) {
          target.classList.add('play-metric-chart');
        } else {
          observer.unobserve(target);
        }
      }
      if (entryHintsPending && !hintWait) {
        hintWait = {};
        waitForEntryAnimations(hintWait);
      } else if (hintTimer !== undefined) {
        waitForEntryAnimations(hintWait);
      }
    }, { threshold: [0.45, 0.7] });

    let replayFrame;
    let profileTimer;
    function replayOnEntry() {
      if (document.visibilityState === 'hidden' || replayFrame !== undefined) return;
      window.clearTimeout(profileTimer);
      const profileStartAt = performance.now() + 300;
      replayFrame = requestAnimationFrame(() => {
        replayFrame = undefined;
        hintWait = undefined;
        window.clearTimeout(hintTimer);
        hintTimer = undefined;
        entryHints.takeRecords();
        entryHints.disconnect();
        observer.takeRecords();
        observer.disconnect();
        root.classList.toggle('has-motion', !reducedMotion.matches);
        for (const scope of scopes.values()) scope.classList.remove('play-motion', 'play-metric-chart');
        if (reducedMotion.matches || document.visibilityState === 'hidden') return;

        // Commit the reset before in-view elements start a new CSS animation.
        void root.offsetWidth;
        for (const target of targets) {
          if (target !== profileChart) observer.observe(target);
        }
        if (profileChart) {
          profileTimer = window.setTimeout(() => {
            if (!document.hidden && !reducedMotion.matches) observer.observe(profileChart);
          }, Math.ceil(Math.max(0, profileStartAt - performance.now())));
        }
      });
    }

    replayOnEntry();
    window.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      entryHintsPending = true;
      replayOnEntry();
    });
    window.addEventListener('hashchange', replayOnEntry);
    document.addEventListener('visibilitychange', replayOnEntry);
    reducedMotion.addEventListener('change', replayOnEntry);
  }

  for (const rail of document.querySelectorAll('.metric-rail')) {
    const cards = [...rail.querySelectorAll('.metric-card')];
    let drag;
    let suppressClick = false;

    const cardOffset = card => card.offsetLeft - cards[0].offsetLeft;
    const nearestCard = () => cards.reduce((nearest, card, index) => {
      const distance = Math.abs(cardOffset(card) - rail.scrollLeft);
      return distance < Math.abs(cardOffset(cards[nearest]) - rail.scrollLeft) ? index : nearest;
    }, 0);
    const scrollToCard = index => {
      const card = cards[Math.max(0, Math.min(cards.length - 1, index))];
      rail.scrollTo({ left: cardOffset(card), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    };

    rail.addEventListener('keydown', event => {
      const index = nearestCard();
      const destination = {
        ArrowLeft: index - 1,
        ArrowRight: index + 1,
        Home: 0,
        End: cards.length - 1,
      }[event.key];
      if (destination === undefined) return;
      event.preventDefault();
      scrollToCard(destination);
    });

    rail.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      suppressClick = false;
      drag = {
        pointerId: event.pointerId,
        x: event.clientX,
        left: rail.scrollLeft,
        startCard: nearestCard(),
      };
    });

    rail.addEventListener('pointermove', event => {
      if (drag?.pointerId !== event.pointerId) return;
      if (!event.buttons) {
        endDrag(event);
        return;
      }
      const delta = event.clientX - drag.x;
      if (!rail.hasAttribute('data-dragging')) {
        if (Math.abs(delta) < 6) return;
        rail.setAttribute('data-dragging', '');
        rail.setPointerCapture(event.pointerId);
      }
      rail.scrollLeft = drag.left - delta;
    });

    function endDrag(event) {
      if (drag?.pointerId !== event.pointerId) return;
      const { left, startCard } = drag;
      drag = undefined;
      if (!rail.hasAttribute('data-dragging')) return;
      const distance = rail.scrollLeft - left;
      const nearest = nearestCard();
      const destination = nearest === startCard && Math.abs(distance) >= 24
        ? startCard + Math.sign(distance)
        : nearest;
      rail.removeAttribute('data-dragging');
      suppressClick = true;
      scrollToCard(destination);
    }

    rail.addEventListener('pointerup', endDrag);
    rail.addEventListener('pointercancel', endDrag);
    rail.addEventListener('lostpointercapture', endDrag);
    rail.addEventListener('click', event => {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, { capture: true });
  }
})();
