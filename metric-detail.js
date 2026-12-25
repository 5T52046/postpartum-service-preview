(() => {
  const params = new URLSearchParams(location.search);
  const field = name => document.querySelector(`[data-detail="${name}"]`);
  const returnTo = params.get('from');
  if (['plan.html', 'plan.html#history', 'recovery.html', 'recovery.html#history'].includes(returnTo)) {
    field('back').href = returnTo;
  }

  const metrics = new Map([
    ['weight', {
      name: '体重',
      unit: 'kg',
      target: 56,
      ticks: [68, 64, 60, 56, 52],
      values: [64.4, 64.1, 65.0, 63.8, 64.2, 62.0, 59.6],
      icon: 'assets/metric-weight.svg',
      note: '记录每日体重变化，便于对照趋势。',
      routine: '尽量使用同一台秤，在相近时段测量',
    }],
    ['hip', {
      name: '臀围',
      unit: 'cm',
      target: 88,
      ticks: [100, 96, 92, 88, 84],
      values: [96.1, 95.5, 96.0, 94.8, 95.0, 93.0, 91.6],
      icon: 'assets/metric-hip.svg',
      note: '记录臀围随时间的变化，便于对照趋势。',
      routine: '软尺水平绕臀部最宽处，每次对齐同一位置',
    }],
  ]);
  const metricKey = params.get('metric');
  const metric = metrics.get(metricKey);
  if (!metric) return;

  const { name, unit, target, ticks, values } = metric;
  const title = `${name}数据详情`;
  const current = values.at(-1);
  const change = (current - values.at(-2)).toFixed(1);
  document.title = title;
  const detail = document.querySelector('main');
  detail.setAttribute('aria-label', title);
  detail.dataset.metric = metricKey;
  field('name').textContent = name;
  field('icon').querySelector('img').src = metric.icon;
  field('goal').textContent = `目标 ≤${target}${unit} · 已完成 30%`;
  field('current').textContent = `${current}${unit}`;
  field('change').textContent = `${change}${unit}`;

  const records = [...field('records').children];
  const days = records.map(row => row.querySelector('.col-1').textContent.trim()).reverse();
  records.forEach((row, index) => {
    row.querySelector('.col-2 p').textContent = name;
    const [number, suffix] = row.querySelectorAll('.col-3 p');
    number.textContent = values[values.length - 1 - index].toFixed(1);
    suffix.textContent = unit;
    row.classList.add('metric-detail-record');
  });
  field('note').textContent = metric.note;
  field('routine').textContent = metric.routine;
  field('next').textContent = '下次测量时继续记录';

  const chart = field('chart');
  chart.dataset.name = `${name}趋势图，最新 ${current}${unit}`;
  chart.setAttribute('role', 'img');
  chart.setAttribute('aria-label', chart.dataset.name);
  const tickLabels = [...chart.querySelectorAll('[data-detail-tick]')];
  tickLabels.forEach((label, index) => { label.textContent = ticks[index]; });
  const chartTop = chart.getBoundingClientRect().top;
  const tickY = tickLabels.map(label => {
    const { top, height } = label.getBoundingClientRect();
    return top + height / 2 - chartTop;
  });
  const top = tickY[0];
  const bottom = tickY.at(-1);
  const high = ticks[0];
  const range = high - ticks.at(-1);
  const y = value => top + (high - value) * (bottom - top) / range;
  const chartWidth = 323;
  const plotLeft = 32;
  const plotRight = chartWidth - 4;
  const points = values.map((value, index) => [
    plotLeft + (plotRight - plotLeft) * index / (values.length - 1),
    y(value),
  ]);
  const coordinates = points.map(point => point.map(value => value.toFixed(2)).join(',')).join(' ');
  const endY = points.at(-1)[1].toFixed(2);
  const targetY = y(target);
  field('target-label').textContent = `目标 ≤${target}${unit}`;
  field('target-label').style.inset = `${targetY - 17}px 5px auto auto`;
  field('target-line').style.inset = `${targetY}px 5px auto 32px`;
  field('area').hidden = true;
  field('line').hidden = true;
  const dates = field('days');
  dates.classList.add('metric-detail-days');
  [...dates.children].forEach((label, index) => { label.textContent = days[index]; });
  chart.insertAdjacentHTML('beforeend', `
    <svg class="chart-reveal metric-detail-trend" viewBox="0 0 ${chartWidth} 214" width="${chartWidth}" height="214" aria-hidden="true">
      <defs>
        <linearGradient id="detail-trend-fill" x2="0" y2="1">
          <stop stop-color="#1e2046" stop-opacity=".09"/>
          <stop offset="1" stop-color="#1e2046" stop-opacity=".015"/>
        </linearGradient>
      </defs>
      <polygon points="${coordinates} ${chartWidth},${endY} ${chartWidth},${bottom} ${plotLeft},${bottom}" fill="url(#detail-trend-fill)"/>
      <polyline points="${coordinates}" fill="none" stroke="#1e2046" stroke-width="1.206"
        stroke-linecap="round" stroke-linejoin="round"/>
      ${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.1" fill="#f7f8fa"
        stroke="#1e2046" stroke-width="1.126"/>`).join('')}
    </svg>`);
})();
