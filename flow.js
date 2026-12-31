(() => {
  const params = new URLSearchParams(location.search);

  const flowNavigation = document.querySelector('.flow-navigation');
  if (flowNavigation) {
    const syncNavigation = () => flowNavigation.classList.toggle('is-scrolled', window.scrollY > 0);
    syncNavigation();
    window.addEventListener('scroll', syncNavigation, { passive: true });
    window.addEventListener('pageshow', syncNavigation);
  }

  const scrollActionBar = document.querySelector('[data-show-on-scroll]');
  if (scrollActionBar) {
    const updateActionBar = () => {
      const visible = window.scrollY > 0;
      scrollActionBar.inert = !visible;
      scrollActionBar.classList.toggle('is-visible', visible);
    };
    updateActionBar();
    window.addEventListener('scroll', updateActionBar, { passive: true });
    window.addEventListener('pageshow', updateActionBar);
  }


  const states = {
    pregnant: {
      label: '未入住孕期', summary: 'Vic 孕期权益已可查看 · 舒缓养发等',
      href: 'benefits.html', hint: '点击查看孕期权益', pages: ['benefits.html']
    },
    admitted: {
      label: '已入住未购买产康', summary: '免费评估 · 先了解再决定',
      href: 'consult.html', hint: '点击了解产康服务', pages: ['consult.html', 'science.html', 'advisor.html']
    },
    experienced: {
      label: '已体验未购买产康', summary: '身体测量评估报告已出',
      href: 'report-ready.html', hint: '点击查看评估报告', pages: ['report-ready.html', 'report.html']
    },
    purchased: {
      label: '已购买产康', summary: '产后第 20 天 · 待评价 2 项',
      href: 'recovery.html#history', hint: '点击查看恢复历程',
      pages: ['profile.html', 'plan.html', 'recovery.html', 'recovery-done.html', 'recovery-empty.html', 'recovery-list.html', 'session.html', 'share.html', 'waist.html']
    }
  };
  const page = location.pathname.split('/').pop();
  const back = params.get('back');
  if (page === 'share.html' && back) {
    try {
      const target = new URL(back, location.href);
      if (target.origin === location.origin && target.pathname.endsWith('.html')) {
        target.searchParams.set('share', '1');
        location.replace(target.href);
        return;
      }
    } catch (_) {}
  }
  const backQuery = new URLSearchParams(back?.split('?')[1] || '');
  const requestedBirth = params.get('birth') || backQuery.get('birth');
  const birth = requestedBirth === 'cesarean' || requestedBirth === 'vaginal'
    ? requestedBirth
    : 'vaginal';
  const reminderOff = params.has('reminder')
    ? params.get('reminder') === 'off'
    : backQuery.get('reminder') === 'off';
  const requestedToday = params.get('today') || backQuery.get('today');
  const todayState = ['todo', 'done', 'gap', 'reviewed'].includes(requestedToday) ? requestedToday : null;
  const stateHref = key => {
    if (key === 'admitted') {
      const query = new URLSearchParams();
      if (birth === 'cesarean') query.set('birth', 'cesarean');
      if (reminderOff) query.set('reminder', 'off');
      const suffix = query.toString();
      return 'consult.html' + (suffix ? `?${suffix}` : '');
    }
    if (key === 'experienced') {
      return birth === 'cesarean' ? 'report-ready.html?birth=cesarean' : 'report-ready.html';
    }
    if (key === 'purchased') {
      if (todayState === 'done') return 'recovery-done.html#history';
      if (todayState === 'gap') return 'recovery-empty.html#history';
      if (todayState === 'reviewed') return 'session.html?id=4d&reviewed=1&back=recovery-done.html%23history';
      return states.purchased.href;
    }
    return states[key].href;
  };
  const backPage = back?.split(/[?#]/, 1)[0];
  const sharedPage = page === 'science.html' || page === 'advisor.html';
  const stateForPage = name => Object.keys(states).find(key => states[key].pages.includes(name));
  const requestedState = params.get('state');
  const currentState = Object.hasOwn(states, requestedState)
    ? requestedState
    : (sharedPage && stateForPage(backPage)) || stateForPage(page);

  const sessionReviewed = params.get('reviewed') ?? backQuery.get('reviewed');
  const currentToday = page === 'recovery-done.html' ? 'done'
    : page === 'recovery-empty.html' ? 'gap'
    : page === 'recovery.html' ? 'todo'
    : page === 'session.html' ? (sessionReviewed === '1' ? 'reviewed' : sessionReviewed === '0' ? 'done' : (todayState || 'todo'))
    : page === 'share.html' && sessionReviewed === '1' ? 'reviewed'
    : (todayState || 'todo');
  const pageWithParam = (key, value) => {
    const query = new URLSearchParams(location.search);
    query.set(key, value);
    return `${page}?${query.toString()}${location.hash}`;
  };
  const stateHome = key => {
    const query = new URLSearchParams({ state: key });
    if (birth === 'cesarean') query.set('birth', 'cesarean');
    if (reminderOff) query.set('reminder', 'off');
    if (currentToday !== 'todo') query.set('today', currentToday);
    return `profile.html?${query.toString()}`;
  };
  const todayHref = key => {
    if (currentState === 'purchased') {
      return { todo: 'recovery.html#history', done: 'recovery-done.html#history', gap: 'recovery-empty.html#history', reviewed: 'session.html?id=4d&reviewed=1&back=recovery-done.html%23history' }[key];
    }
    return pageWithParam('today', key);
  };

  const artboard = document.querySelector('main.artboard');
  const birthPanels = [...document.querySelectorAll('[data-birth-panel]')];
  if (birthPanels.length) {
    birthPanels.forEach(panel => {
      let visible = panel.dataset.birthPanel === birth;
      if (page === 'consult.html') {
        if (panel.hasAttribute('data-reminder') && reminderOff) visible = false;
        if (panel.hasAttribute('data-consult-hero') && !reminderOff) visible = false;
      }
      panel.hidden = !visible;
    });
  }
  document.querySelectorAll('[data-report-birth]').forEach(node => {
    node.textContent = `入住第 8 天 · ${birth === 'cesarean' ? '剖宫产' : '顺产'}`;
  });
  if ((page === 'consult.html' || page === 'report-ready.html') && (params.has('birth') || params.has('reminder'))) {
    const here = page + location.search;
    document.querySelectorAll('[data-birth-panel]:not([hidden]) a.flow-entry[href^="science.html"]').forEach(link => {
      const url = new URL(link.href, location.href);
      url.searchParams.set('back', here);
      link.href = url.href;
    });
  }
  if (artboard) {
    const panel = document.createElement('aside');
    panel.className = 'flow-profile-preview';
    const stateOptions = Object.entries(states).reverse().map(([key, state]) =>
      `<a href="${stateHome(key)}"${key === currentState ? ' aria-current="page"' : ''}>${state.label}</a>`
    ).join('');
    const todayOptions = [['todo', '待开始'], ['done', '已完成待评价'], ['reviewed', '已完成已评价'], ['gap', '今天无安排']].map(([key, label]) =>
      `<a href="${todayHref(key)}"${key === currentToday ? ' aria-current="page"' : ''}>${label}</a>`
    ).join('');
    const birthOptions = [['vaginal', '顺产'], ['cesarean', '剖宫产']].map(([key, label]) =>
      `<a href="${pageWithParam('birth', key)}"${key === birth ? ' aria-current="page"' : ''}>${label}</a>`
    ).join('');
    panel.innerHTML = `
      <div class="flow-preview-group"><h3>用户状态（决定入口摘要与落地页）</h3><nav data-preview-states aria-label="切换预览用户状态">${stateOptions}</nav></div>
      <div class="flow-preview-group"><h3>今日服务</h3><nav data-preview-group="today" aria-label="切换今日服务">${todayOptions}</nav></div>
      <div class="flow-preview-group"><h3>分娩方式（影响未购买产康关注清单）</h3><nav data-preview-group="birth" aria-label="切换分娩方式">${birthOptions}</nav></div>`;
    artboard.after(panel);
  }

  if (artboard?.querySelector('.flow-benefits-cover')) {
    const version = params.get('version') === '2' ? '2' : '1';
    artboard.dataset.benefitsVersion = version;
    const switcher = document.createElement('nav');
    switcher.className = 'flow-benefits-versions';
    switcher.setAttribute('aria-label', '切换孕期权益预览版本');
    switcher.innerHTML = ['1', '2'].map(number =>
      `<a href="?version=${number}"${number === version ? ' aria-current="page"' : ''}>版本 ${number}</a>`
    ).join('');
    artboard.before(switcher);
  }

  const entry = document.querySelector('a[data-node-id="53:506"]');
  if (entry) {
    const selectedState = states[currentState] || states.purchased;
    entry.setAttribute('href', stateHref(currentState));
    entry.setAttribute('data-interaction-hint', selectedState.hint);
    const summary = entry.querySelector('[data-node-id="53:715"]');
    if (summary) summary.textContent = selectedState.summary;
    if (selectedState !== states.purchased) {
      entry.classList.add('visit-summary');
      entry.dataset.component = 'Cards/参观小结';
      entry.dataset.variant = '类型=产康服务';
      entry.dataset.figmaSource = '1201:6349';
      entry.querySelector('.visit-summary__arrow img').src = 'assets/13135126d0f98ea2.svg';
      entry.querySelector('[data-node-id="68:4663"]')?.remove();
    }
    if (selectedState === states.experienced) {
      const cue = document.createElement('span');
      cue.className = 'visit-summary__cue';
      cue.textContent = '待查看';
      entry.querySelector('.visit-summary__arrow').before(cue);
    }
  }
  if (back && /^[a-z-]+\.html(?:[?#].*)?$/.test(back)) {
    document.querySelectorAll('.bella-back').forEach(link => link.setAttribute('href', back));
  }

  const reportTabs = document.querySelector('.flow-report-tabs');
  if (reportTabs) {
    const tabs = [...reportTabs.querySelectorAll('[role="tab"]')];
    const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
    const advisor = document.querySelector('[data-report-advisor]');

    const selectTab = index => {
      tabs.forEach((tab, position) => {
        const active = position === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[position].hidden = !active;
      });
      const reportReturn = page + location.search + (index === 1 ? '#plan' : '');
      advisor.href = `advisor.html?back=${encodeURIComponent(reportReturn)}`;
    };
    const selectFromLocation = () => selectTab(location.hash === '#plan' ? 1 : 0);
    selectFromLocation();
    window.addEventListener('hashchange', selectFromLocation);

    const activate = index => {
      if (tabs[index].getAttribute('aria-selected') === 'true') return;
      const isSticky = reportTabs.getBoundingClientRect().top <= 88;
      selectTab(index);
      const url = new URL(location.href);
      url.hash = index === 1 ? 'plan' : '';
      history.replaceState(null, '', url);
      if (isSticky) window.scrollTo(0, 0);
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(index));
      tab.addEventListener('keydown', event => {
        const positions = { ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1 };
        if (!Object.hasOwn(positions, event.key)) return;
        event.preventDefault();
        const next = positions[event.key];
        activate(next);
        tabs[next].focus();
      });
    });
  }

  function renderQr(target) {
    const cells = [];
    let seed = 20261210;
    for (let row = 0; row < 25; row += 1) {
      for (let col = 0; col < 25; col += 1) {
        const finder = (col < 8 && row < 8) || (col > 16 && row < 8) || (col < 8 && row > 16);
        let on = finder;
        if (!finder) {
          seed = (seed * 1103515245 + 12345) & 0x7fffffff;
          on = ((seed >> 16) % 5) < 2;
        }
        if (on) cells.push(`<rect x="${col}" y="${row}" width="1" height="1"/>`);
      }
    }
    target.innerHTML = `<svg viewBox="0 0 25 25" role="img" aria-label="示例二维码" shape-rendering="crispEdges"><rect width="25" height="25" fill="#fff"/><g fill="#1E2046">${cells.join('')}</g></svg>`;
  }
  document.querySelectorAll('[data-qr]').forEach(renderQr);

  function toast(text) {
    const node = document.createElement('div');
    node.className = 'flow-toast';
    node.textContent = text;
    (document.querySelector('.flow-artboard') || document.body).append(node);
    setTimeout(() => node.remove(), 1800);
  }

  let overlayTrigger;

  function closeOverlay() {
    document.querySelector('.flow-sheet-mask')?.remove();
    const review = document.getElementById('review-mask');
    if (review) review.hidden = true;
    overlayTrigger?.focus();
    overlayTrigger = undefined;
  }

  function openAdvisorSheet(trigger) {
    overlayTrigger = trigger;
    const mask = document.createElement('div');
    mask.className = 'flow-sheet-mask flow-advisor-mask';
    mask.innerHTML = `<section class="flow-advisor-sheet" role="dialog" aria-modal="true" aria-label="扫码添加产康顾问">
      <h2 class="flow-advisor-title">扫码添加产康顾问</h2>
      <p class="flow-advisor-sub">长按识别二维码，自主咨询评估与恢复问题</p>
      <div class="flow-qr" data-qr></div>
      <p class="flow-advisor-name">产康顾问 · 王老师</p>
      <p class="flow-advisor-desc">产康评估与恢复咨询<br>在岗 09:00–20:00 · 微信扫码添加</p>
      <button type="button" class="flow-advisor-save" data-save-qr>保存相册</button>
      <span class="flow-advisor-bar" aria-hidden="true"></span>
    </section>`;
    renderQr(mask.querySelector('[data-qr]'));
    (document.querySelector('.flow-artboard') || document.body).append(mask);
    mask.querySelector('.flow-advisor-save').focus();
  }

  function openShareSheet(trigger) {
    overlayTrigger = trigger;
    const mask = document.createElement('div');
    mask.className = 'flow-sheet-mask flow-share-mask';
    mask.innerHTML = `<section class="flow-share-sheet" role="dialog" aria-modal="true" aria-label="产后恢复记录卡">
      <div class="flow-share-sheet-head">
        <h2 class="flow-sheet-title">恢复卡</h2>
        <button type="button" class="flow-sheet-close" data-close-overlay aria-label="关闭"></button>
      </div>
      <article class="flow-card flow-share-card" aria-label="产后恢复记录卡">
        <p class="flow-card-meta">产后第 20 天 · 12 月 07 日</p>
        <h2 class="flow-card-title">每一寸变化，都在向前</h2>
        <dl class="flow-report-rows">
          <div class="flow-share-value"><dt>腰围</dt><dd>82<small>cm</small></dd></div>
          <div class="flow-share-value"><dt>体重</dt><dd>59.6<small>kg</small></dd></div>
          <div class="flow-share-value"><dt>已完成</dt><dd>8<small>次</small></dd></div>
        </dl>
      </article>
      <div class="flow-actions flow-actions--pair flow-share-actions">
        <button type="button" class="flow-btn flow-btn--secondary" data-save-card>保存到相册</button>
        <button type="button" class="flow-btn flow-btn--primary" data-share-card>分享给家人</button>
      </div>
    </section>`;
    (document.querySelector('.flow-artboard') || document.body).append(mask);
    mask.querySelector('.flow-sheet-close').focus();
  }

  if (params.get('share') === '1') {
    openShareSheet();
    const clean = new URL(location.href);
    clean.searchParams.delete('share');
    history.replaceState(null, '', clean);
  }

  document.addEventListener('click', event => {
    const close = event.target.closest('[data-close-overlay]');
    if (close) { closeOverlay(); return; }
    if (event.target.matches('.flow-sheet-mask,.flow-dialog-mask')) { closeOverlay(); return; }
    const openSheet = event.target.closest('[data-open-advisor-sheet]');
    if (openSheet) {
      event.preventDefault();
      openAdvisorSheet(openSheet);
      return;
    }
    const advisorLink = event.target.closest('a[href]');
    if (advisorLink && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      const url = new URL(advisorLink.href, location.href);
      if (url.pathname.endsWith('/advisor.html')) {
        event.preventDefault();
        openAdvisorSheet(advisorLink);
        return;
      }
    }
    const shareLink = event.target.closest('a[href]');
    if (shareLink && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      const url = new URL(shareLink.href, location.href);
      if (url.pathname.endsWith('/share.html')) {
        event.preventDefault();
        openShareSheet(shareLink);
        return;
      }
    }
    const dismiss = event.target.closest('[data-dismiss-reminder]');
    if (dismiss) {
      const card = dismiss.closest('[data-reminder]');
      if (card) card.remove();
      try { localStorage.setItem('bellaReminderDismissed', '1'); } catch (_) {}
      return;
    }
    const saveQr = event.target.closest('[data-save-qr], [data-save-card], [data-share-card]');
    if (saveQr) {
      toast(saveQr.hasAttribute('data-share-card') && navigator.share ? '正在打开分享' : '已保存到相册');
      if (saveQr.hasAttribute('data-share-card') && navigator.share) navigator.share({ title: '产后恢复记录', text: '每一寸变化，都在向前。' }).catch(() => {});
    }
  });

  function sessionTrend(name, value, unit, { previous, day, target, date }) {
    const ticks = [90, 86, 82, 78, 74];
    const chartWidth = 311;
    const chartHeight = 194;
    const plot = { left: 25, right: chartWidth, top: 24, bottom: 168 };
    const y = reading => plot.bottom - (reading - ticks.at(-1)) * (plot.bottom - plot.top) / (ticks[0] - ticks.at(-1));
    const firstX = plot.left + 13;
    const lastX = plot.right - 11;
    const days = Array.from({ length: 7 }, (_, index) => day - 6 + index);
    const dateMatch = /(\d{1,2})-(\d{1,2})/.exec(date || '');
    const endDate = dateMatch ? new Date(2026, Number(dateMatch[1]) - 1, Number(dateMatch[2])) : null;
    const dayLabels = days.map((label, index) => {
      if (!endDate) return `第 ${label} 天`;
      const d = new Date(endDate);
      d.setDate(endDate.getDate() - (days.length - 1 - index));
      return `${d.getMonth() + 1}.${String(d.getDate()).padStart(2, '0')}`;
    });
    const previousValue = Number(previous);
    const currentValue = Number(value);
    const pointValue = index => previousValue + (currentValue - previousValue) * index / (days.length - 1);
    const pointX = index => firstX + (lastX - firstX) * index / (days.length - 1);
    const previousY = y(previousValue);
    const currentY = y(currentValue);
    const change = currentValue - previousValue;
    const chartRule = (className, asset, value) => `<image class="${className}" href="assets/${asset}.svg" x="${plot.left}" y="${y(value) - .45}" width="${plot.right - plot.left}" height=".9" preserveAspectRatio="none"/>`;

    return `<figure class="flow-session-trend">
      <figcaption class="flow-session-trend-head">
        <div class="flow-session-trend-icon bg-white content-stretch flex items-center justify-center p-[4px] relative rounded-[24px] shrink-0 size-[48px]">
          <div class="relative shrink-0 size-[24px]">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="assets/2cf4e0cfd735ea10.svg">
          </div>
        </div>
        <div class="content-stretch flex flex-col gap-[6px] items-start justify-center leading-[normal]">
          <p class="font-['PingFang_SC:Medium'] text-[16px] text-black">${name}</p>
          <p class="flow-session-trend-target font-['Inter:Regular'] font-normal text-[12px]">目标 ≤${target}${unit}</p>
        </div>
      </figcaption>
      <div class="flow-session-trend-chart">
        <svg viewBox="0 0 ${chartWidth} ${chartHeight}" role="img" aria-label="${name}趋势：产后第 ${days[0]} 至 ${day} 天，第 ${days[0]} 天 ${previous}${unit}，第 ${day} 天 ${value}${unit}">
          <defs>
            <linearGradient id="session-trend-fill" x2="0" y2="1">
              <stop stop-color="#1e2046" stop-opacity=".09"/>
              <stop offset="1" stop-color="#1e2046" stop-opacity=".015"/>
            </linearGradient>
            <clipPath id="session-trend-clip" clipPathUnits="userSpaceOnUse">
              <rect class="flow-session-trend-reveal-clip" x="0" y="0" width="${chartWidth}" height="${chartHeight}"/>
            </clipPath>
          </defs>
          ${ticks.map((tick, index) => `${chartRule('flow-session-trend-grid', index === ticks.length - 1 ? '2aa5ee2c63c976e5' : 'ba4e05123b0ba105', tick)}
            <text x="16" y="${y(tick) + 3}" text-anchor="end">${tick}</text>`).join('')}
          ${chartRule('flow-session-trend-goal', '12281974e1aca3e6', target)}
          <text class="flow-session-trend-goal-label" x="${plot.right}" y="${y(target) - 6}" text-anchor="end">目标 ≤${target}${unit}</text>
          <g class="flow-session-trend-plot" clip-path="url(#session-trend-clip)">
            <path d="M${firstX},${previousY} L${lastX},${currentY} V${plot.bottom} H${firstX}Z" fill="url(#session-trend-fill)"/>
            <path class="flow-session-trend-line" d="M${firstX},${previousY} L${lastX},${currentY}"/>
            ${days.map((label, index) => `<circle cx="${pointX(index)}" cy="${y(pointValue(index))}" r="3.1"/>`).join('')}
          </g>
          ${days.map((label, index) => `<text class="flow-session-trend-day" x="${pointX(index)}" y="192" text-anchor="middle">${dayLabels[index]}</text>`).join('')}
        </svg>
        <div class="flow-session-trend-comparison waist-comparison absolute" style="--point-x: ${lastX / chartWidth * 100}%; --point-y: ${currentY / chartHeight * 100}%">
          <img alt="" class="absolute block inset-0 max-w-none size-full" src="assets/ca1dea98c05d7ad0.svg">
          <div class="absolute content-stretch flex flex-col gap-[7px] items-start justify-center leading-[normal] not-italic text-[#1e2046] waist-comparison-values whitespace-nowrap">
            <div class="content-stretch flex items-center relative shrink-0 w-full">
              <p class="font-['Inter:Regular'] font-normal relative shrink-0 text-[11px]">本次测量：</p>
              <p class="font-['DIN_Alternate:Bold'] relative shrink-0 text-[16px]">${value}${unit}</p>
            </div>
            <div class="content-stretch flex items-center relative shrink-0 w-full">
              <p class="font-['Inter:Regular'] font-normal relative shrink-0 text-[11px]">较上次：</p>
              <p class="font-['DIN_Alternate:Bold'] relative shrink-0 text-[16px]">${change < 0 ? '−' : '+'}${Math.abs(change)}${unit}</p>
            </div>
          </div>
        </div>
      </div>
    </figure>`;
  }

  const sessionId = params.get('id') || 'ross1';
  const reviewSummary = document.querySelector('[data-review-summary]');
  let savedReview = null;
  function updateChangeLink() {
    const returnUrl = new URL(location.href);
    returnUrl.searchParams.delete('review');
    const link = document.querySelector('.flow-session-next a');
    link.href = `advisor.html?back=${encodeURIComponent(page + returnUrl.search)}`;
  }

  function paintReviewSummary(review) {
    if (!reviewSummary) return;
    reviewSummary.hidden = false;
    const stars = reviewSummary.querySelector('[data-review-stars]');
    const rating = Math.max(0, Math.min(5, Number(review.rating) || 0));
    if (stars) {
      stars.innerHTML = Array.from({ length: 5 }, (_, index) => `<span${index < rating ? ' class="is-active"' : ''}>★</span>`).join('');
      stars.setAttribute('aria-label', `${rating} 星评价`);
    }
    const tags = reviewSummary.querySelector('[data-review-tags]');
    if (tags) {
      const list = review.tags || [];
      tags.innerHTML = list.map(tag => `<span class="flow-concern-tag" data-component="Forms/关键词标签" data-variant="类型=普通" data-figma-source="1110:1024">${tag}</span>`).join('');
      tags.hidden = !list.length;
    }
    const text = reviewSummary.querySelector('[data-review-text]');
    if (text) {
      text.textContent = review.text || '';
      text.hidden = !review.text;
    }
    const actions = document.querySelector('.flow-action-bar .flow-actions');
    actions.classList.add('flow-actions--single');
    actions.querySelector('[data-open-review]').hidden = true;
    const share = actions.querySelector('.flow-btn--secondary');
    share.textContent = '去分享';
    share.href = `share.html?back=${encodeURIComponent(page + location.search)}`;
  }

  function therapistInfo(avatar, name, description) {
    return `<img class="flow-person-avatar" src="${avatar}" alt="" width="24" height="24">
      <span class="flow-session-meta-text">${name} · ${description}</span>`;
  }

  const sessionRoot = document.querySelector('[data-session-root]');
  const sessionData = document.getElementById('session-data');
  if (sessionRoot && sessionData) {
    const all = JSON.parse(sessionData.textContent);
    const item = all[params.get('id')] || all.ross1;
    const set = (field, value) => { const node = sessionRoot.querySelector(`[data-session="${field}"]`); if (node) node.textContent = value; };
    set('date', item.date); set('title', item.title);
    sessionRoot.querySelector('[data-session="meta"]').innerHTML = `<img class="flow-person-avatar" src="${item.avatar}" alt="" width="24" height="24"><span class="flow-session-meta-text">${item.meta}</span>`;
    sessionRoot.querySelector('[data-session="steps"]').innerHTML = item.steps.map(([name, time], index) => `<div class="flow-step"><span class="flow-step-index">${String(index + 1).padStart(2, '0')}</span><span class="flow-step-name">${name}</span><span class="flow-step-time">${time}</span></div>`).join('');
    const measurements = sessionRoot.querySelector('[data-session="measure"]');
    measurements.innerHTML = item.measures.map(([name, value, unit, detail, trend]) => trend
      ? sessionTrend(name, value, unit, { ...trend, date: item.date })
      : `<div class="flow-metric">
        <div class="flow-metric-reading">
          <div class="flow-metric-label">${name}</div>
          <div class="flow-metric-value">${value}<small>${unit}</small></div>
          <div class="flow-metric-sub">${detail}</div>
        </div>
      </div>`).join('');
    if (measurements.querySelector('.flow-session-trend')) {
      const hero = sessionRoot.querySelector('.flow-hero');
      const measurement = measurements.closest('.flow-session-measurement');
      hero.after(measurement);
      const top = document.createElement('div');
      top.className = 'flow-session-top';
      hero.before(top);
      top.append(hero, measurement);
      artboard.classList.add('flow-session-with-trend');
    }
    sessionRoot.querySelector('[data-session="advice"]').innerHTML = `<ul class="flow-advice-list">${item.advice.map(line => `<li class="flow-advice-item">${line}</li>`).join('')}</ul>`;
    set('stepcount', `${item.steps.length} 步`);
    const next = item.next;
    sessionRoot.querySelector('[data-session="next"]').innerHTML = `
      <strong class="flow-session-next-title">${next.title}</strong>
      <span class="flow-session-next-divider" aria-hidden="true"></span>
      <div class="flow-session-next-info">
        <div class="flow-card-meta flow-session-meta">${therapistInfo(next.avatar, next.therapist, next.date)}</div>
        <a class="flow-btn flow-btn--light" data-component="Actions/轻量按钮" data-variant="状态=主"
           data-figma-source="936:170" href="advisor.html">预约</a>
      </div>`;
    updateChangeLink();
    try { savedReview = JSON.parse(localStorage.getItem(`bellaReview:v3:${sessionId}`) || 'null'); } catch (_) {}
    if (params.get('reviewed') === '0') savedReview = null;
    if (!savedReview && params.get('reviewed') === '1') savedReview = { rating: 5, tags: ['手法专业', '护理细致', '沟通清楚'], text: '做了三次之后，漏尿的情况明显少了，腰也没以前那么酸。康复师每次都会先评估再调整手法，还教我回家怎么做凯格尔训练，环境安静舒服，会坚持把整个疗程做完。' };
    if (savedReview) paintReviewSummary(savedReview);
  }

  const reviewTrigger = document.querySelector('[data-open-review]');
  const reviewMask = document.getElementById('review-mask');
  function openReview() {
    overlayTrigger = reviewTrigger;
    reviewMask.hidden = false;
    reviewMask.querySelector('[data-close-overlay]').focus();
  }
  if (reviewMask) {
    if (params.get('review') === '1') openReview();
    reviewTrigger?.addEventListener('click', openReview);
  }
  document.addEventListener('keydown', event => {
    const mask = document.querySelector('.flow-sheet-mask, .flow-dialog-mask:not([hidden])');
    if (!mask) return;
    if (event.key === 'Escape') {
      closeOverlay();
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = mask.querySelectorAll('button, textarea');
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  if (reviewMask) {
    let rating = savedReview?.rating ?? 5;
    const stars = [...reviewMask.querySelectorAll('[data-rating]')];
    const paint = () => stars.forEach(star => star.classList.toggle('active', Number(star.dataset.rating) <= rating));
    stars.forEach(star => star.addEventListener('click', () => { rating = Number(star.dataset.rating); paint(); }));
    function selectTag(tag, selected) {
      tag.setAttribute('aria-pressed', String(selected));
      tag.dataset.variant = selected ? '状态=已选,说明=无' : '状态=未选,说明=无';
      tag.dataset.figmaSource = selected ? '1110:1712' : '1110:1713';
    }
    reviewMask.querySelectorAll('[data-review-tag]').forEach(tag => {
      selectTag(tag, savedReview?.tags?.includes(tag.textContent.trim()) ?? false);
      tag.addEventListener('click', () => selectTag(tag, tag.getAttribute('aria-pressed') !== 'true'));
    });
    const input = reviewMask.querySelector('textarea');
    const count = reviewMask.querySelector('[data-count]');
    if (input && count) {
      input.value = savedReview?.text || '';
      const updateCount = () => { count.textContent = `${input.value.length}/300`; };
      input.addEventListener('input', updateCount);
      updateCount();
    }
    const submit = reviewMask.querySelector('[data-submit-review]');
    if (submit) submit.addEventListener('click', () => {
      const selectedTags = [...reviewMask.querySelectorAll('[data-review-tag][aria-pressed="true"]')].map(tag => tag.textContent.trim());
      const review = { rating, tags: selectedTags, text: input ? input.value.trim() : '' };
      try { localStorage.setItem(`bellaReview:v3:${sessionId}`, JSON.stringify(review)); } catch (_) {}
      closeOverlay();
      const url = new URL(location.href);
      url.searchParams.delete('review');
      url.searchParams.set('reviewed', '1');
      history.replaceState(null, '', url);
      updateChangeLink();
      paintReviewSummary(review);
      toast('评价已提交');
    });
    paint();
  }
  // History records open their matching project detail.
  const recordRoutes = [
    ['产后体态 4D 雕塑', 'session.html?id=4d'],
    ['盆底训练', 'session.html?id=pelvic'],
    ['花园秘境', 'session.html?id=spa'],
    ["ROSS'lite", 'session.html?id=ross1']
  ];
  const recordStatuses = ['已评价', '去评价', '已预约', '待排期'];
  document.querySelectorAll('div[data-name="Article"]').forEach(card => {
    const route = recordRoutes.find(([text]) => card.textContent.includes(text));
    if (!route) return;
    const status = [...card.querySelectorAll('p')].map(p => p.textContent.trim()).find(text => recordStatuses.includes(text))
      || card.querySelector('[data-component="Actions/轻量按钮"]')?.textContent.trim();
    if (status === '已预约' || status === '待排期') return;
    card.style.cursor = 'pointer';
    card.setAttribute('role', 'link');
    card.setAttribute('tabindex', '0');
    const open = () => {
      const url = new URL(route[1], location.href);
      if (status === '已评价') url.searchParams.set('reviewed', '1');
      if (status === '去评价') url.searchParams.set('reviewed', '0');
      url.searchParams.set('back', page + location.search + location.hash);
      location.href = url;
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); } });
  });

})();
