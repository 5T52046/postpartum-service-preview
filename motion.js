(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('has-motion');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio < 0.7) continue;
        entry.target.classList.add('play-motion');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.7 });

    document.querySelectorAll('.profile-chart-trigger, .metric-card').forEach(element => {
      observer.observe(element);
    });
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
      drag = { pointerId: event.pointerId, x: event.clientX, left: rail.scrollLeft };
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
      drag = undefined;
      if (!rail.hasAttribute('data-dragging')) return;
      const index = nearestCard();
      rail.removeAttribute('data-dragging');
      suppressClick = true;
      scrollToCard(index);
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
