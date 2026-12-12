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
  const phase = $('#phase');
  const px = v => 60 + 680 * v / 45, py = v => 30 + 240 * v / 8;
  function drawPhase() {
    const grid = [0,10,20,30,40].map(v => '<path d="M'+px(v)+' 30V270" stroke="#e3e8eb"/><text x="'+px(v)+'" y="290" text-anchor="middle">'+v+' yd</text>').join('')
      + [0,2,4,6,8].map(v => '<path d="M60 '+py(v)+'H740" stroke="#e3e8eb"/><text x="52" y="'+(py(v)+4)+'" text-anchor="end">'+v+'</text>').join('');
    const path = run => run.points.map(p => px(Math.min(p[0],45)).toFixed(1)+','+py(Math.max(0,Math.min(p[1],8))).toFixed(1)).join(' ');
    const lines = runs.map((run,k) => k === menu.selectedIndex ? '' : '<polyline points="'+path(run)+'" fill="none" stroke="'+(run.contact?'#1f7a63':'#943e1f')+'" stroke-opacity=".28" stroke-width="1.5"/>').join('');
    phase.innerHTML = '<g fill="#475767" font-size="12">'+grid+'<text x="400" y="18" text-anchor="middle">distance on the map →</text><text x="14" y="150" transform="rotate(-90 14 150)" text-anchor="middle">yards below Keryn</text></g>'
      + '<rect x="'+px(0)+'" y="'+py(0)+'" width="'+(px(3)-px(0))+'" height="'+(py(1.5)-py(0))+'" fill="#1f7a63" fill-opacity=".15" stroke="#1f7a63" stroke-dasharray="3 3"/>'
      + '<text x="'+(px(3)+6)+'" y="'+(py(0)+14)+'" font-size="13" font-weight="600" fill="#1f7a63">Keryn’s floor, within reach</text>'
      + '<text x="'+(px(0)+6)+'" y="'+(py(7.4)+14)+'" font-size="13" font-weight="600" fill="#943e1f">ground floor, under her</text>'
      + lines + '<polyline points="'+path(selected())+'" fill="none" stroke="#19232a" stroke-width="2.5"/><circle r="5.5" fill="#19232a" stroke="white" stroke-width="2"/>';
  }
  function cursor() {
    const i = Number(time.value);
    const point = selected().points[i];
    const dot = phase.querySelector('circle');
    dot.setAttribute('cx', px(Math.min(point[0],45)));
    dot.setAttribute('cy', py(Math.max(0,Math.min(point[1],8))));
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
    drawPhase();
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
function keys(csv) {
  const rows = csv.trim().split('\n').slice(1).map(line => line.split(','));
  const name = {once:'Look once', feedback:'Check again', idle:'No keys'};
  const order = r => ['none','left','right'].indexOf(r[0])*10 + ['once','feedback','idle'].indexOf(r[1])*2 + Number(r[2]);
  rows.sort((a,b) => order(a) - order(b));
  $('#keyrows').innerHTML = rows.map(([turn,policy,attempt,dist,reached,,req,applied]) => {
    const cells = [...applied].map((k,i) => '<i class="'+({w:'w',a:'t',d:'t'}[k]||'')+(k !== req[i] ? ' f' : '')+'" title="'+(i/10).toFixed(1)+' s"></i>').join('');
    return '<div class="krow"><span>'+(turn==='none'?'No turn':turn[0].toUpperCase()+turn.slice(1)+' turn')+' · '+name[policy]+(attempt==='2'?' (repeat)':'')+'</span><div class="cells">'+cells+'</div><b class="'+(reached==='1'?'hit':'miss')+'">'+Number(dist).toFixed(2)+' yd</b></div>';
  }).join('');
  $('#keys').hidden = false;
}
fetch('trials.csv').then(r => r.text()).then(keys).catch(() => $('#keys').hidden = true);
fetch('data/traces.json').then(r => r.json()).then(traces).catch(() => $('#trace').hidden = true);
fetch('data/routes.csv').then(r => r.text()).then(zones).catch(() => $('#zone').disabled = true);
