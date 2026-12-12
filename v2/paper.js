const $ = selector => document.querySelector(selector);
const film = $('#film video');
for (const link of document.querySelectorAll('[data-t]')) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    film.currentTime = Number(link.dataset.t) + 0.001;
    film.scrollIntoView({block:'center'});
    film.play().catch(() => film.focus());
  });
}

function traces(runs) {
  const menu = $('#trip'), time = $('#time'), plots = [$('#horizontal'), $('#vertical')];
  for (const run of runs) {
    menu.add(new Option('Start ' + run.start + ' · ' + (run.planner === 'fixed' ? 'Original' : 'Tuned')));
  }
  menu.selectedIndex = runs.findIndex(r => r.start === 5 && r.planner === 'fixed');
  $('#trace').hidden = false;
  const selected = () => runs[menu.selectedIndex];
  const x = (i, width) => 31 + (width - 39) * i / Number(time.max);
  const y = (v, max) => 8 + 80 * (1 - v / max);
  function cursor() {
    const i = Number(time.value);
    const point = selected().points[i];
    $('#seconds').textContent = (i / 10).toFixed(1) + ' s';
    $('#flat').textContent = point[0].toFixed(2) + ' yd';
    $('#floor').textContent = Math.abs(point[1]).toFixed(2) + (point[1] < 0 ? ' yd above' : ' yd');
    plots.forEach((plot,j) => {
      const cx = x(i,plot.clientWidth);
      plot.querySelector('line').setAttribute('transform','translate(' + cx + ' 0)');
      const dot = plot.querySelector('circle');
      dot.setAttribute('cx',cx);
      dot.setAttribute('cy',y(point[j],j ? 8 : 50));
    });
  }
  function draw() {
    const {contact, points} = selected();
    $('#outcome').textContent = contact ? 'Contact at ' + (Number(time.max)/10).toFixed(1) + ' s' : 'Timed out at 60 s';
    plots.forEach((plot,j) => {
      const width = plot.clientWidth, max = j ? 8 : 50;
      const coords = points.map((p,i) => x(i,width).toFixed(1) + ',' + y(p[j],max).toFixed(1)).join(' ');
      const ticks = [0,max/2,max].map(v => '<text x="22" y="'+(y(v,max)+4)+'">'+v+'</text><path d="M31 '+y(v,max)+'H'+(width-8)+'" stroke="#d7dfe4"/>').join('');
      plot.innerHTML = '<g fill="#475767" text-anchor="end" font-size="12">'+ticks+'</g><polyline points="'+coords+'" fill="none" stroke="'+(j?'#943e1f':'#114f9d')+'" stroke-width="2"/><line y1="4" y2="91" stroke="#19232a"/><circle r="4.5" fill="#19232a" stroke="white"/>';
    });
    cursor();
  }
  function closest() {
    const points = selected().points;
    time.max = points.length - 1;
    time.value = points.reduce((best,p,i) => p[0] < points[best][0] ? i : best,0);
    draw();
  }
  $('#end').onclick = () => { time.value = time.max; cursor(); };
  $('#closest').onclick = menu.onchange = closest;
  time.oninput = cursor;
  closest();
  new ResizeObserver(draw).observe(plots[0]);
}

function zones(csv) {
  const rows = csv.trim().split('\n').slice(1).map(line => line.split(','));
  const menu = $('#zone');
  for (const zone of new Set(rows.map(r => r[1]))) {
    menu.add(new Option(zone[0].toUpperCase()+zone.slice(1),zone));
  }
  menu.onchange = () => {
    const chosen = rows.filter(r => !menu.value || r[1] === menu.value);
    $('#count').textContent = chosen.length + ' routes';
    document.querySelectorAll('meter').forEach((bar,i) => {
      bar.max = chosen.length;
      bar.value = chosen.filter(r => r[i+3] === '1').length;
      bar.parentElement.nextElementSibling.textContent = bar.value;
      bar.setAttribute('aria-label',bar.closest('tr').querySelector('th').textContent);
    });
    const count = suffix => chosen.filter(r => r.slice(-suffix.length).join('') === suffix).length;
    $('#paired').textContent = 'Recovery saved '+count('01')+' and lost '+count('10')+'. All three missed '+count('000')+'. ';
  };
  menu.onchange();
}
fetch('data/traces.json').then(r => r.json()).then(traces).catch(() => $('#trace').hidden = true);
fetch('data/routes.csv').then(r => r.text()).then(zones).catch(() => $('#zone').disabled = true);
