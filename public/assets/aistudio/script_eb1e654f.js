// ===== Paste your three links here =====
var CONFIG = {
  API_URL: '',            // Web app URL from Apps Script (ends in /exec)
  REQUEST_FORM_URL: '',   // Data Request form link
  RESEARCH_FORM_URL: ''   // Published Research form link
};
// =======================================

var DIVISIONS = ['Hazards Monitoring Division','Planning and Data Management Division',
  'Disaster Preparedness Division','Response Operations Division'];
var DOT = ['#2f7fd1','#7b55c7','#4e9a3b','#d9621c'];
var TINT = ['#d6e6f5','#e0d5f2','#dcedcb','#f8ddc8'];
var INTRO = [
  'Research that used data from the Butuan City Disaster Risk Reduction and Management Department, sorted by division.',
  'Studies that used data from the Hazards Monitoring Division.',
  'Studies that used data from the Planning and Data Management Division.',
  'Studies that used data from the Disaster Preparedness Division.',
  'Studies that used data from the Response Operations Division.'];

var items = [], division = -1, type = '', author = '';
var $ = function (id) { return document.getElementById(id); };
function el(tag, text, cls) {
  var e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
[['requestBtn', CONFIG.REQUEST_FORM_URL], ['researchBtn', CONFIG.RESEARCH_FORM_URL]]
  .forEach(function (p) { if (p[1]) $(p[0]).href = p[1]; else $(p[0]).hidden = true; });

function inDivision(r, i) { return i < 0 || r.divisions.indexOf(DIVISIONS[i]) !== -1; }
function names(r) {
  return r.authors.replace(/,\s*(Jr|Sr|II|III|IV)\b/g, ' $1').split(/\s*(?:[,;\n]|\band\b)\s*/).filter(Boolean);
}
function navButton(label, count, color, pressed, sub, onClick) {
  var b = el('button', '', sub ? 'nav sub' : 'nav');
  b.type = 'button';
  b.setAttribute('aria-pressed', String(pressed));
  var dot = el('span', '', 'dot'); dot.style.background = color;
  b.appendChild(dot); b.appendChild(el('span', label)); b.appendChild(el('small', String(count)));
  b.onclick = onClick;
  return b;
}
function pick(d, t) { division = d; type = t; author = ''; render(); }

function renderNav() {
  var nav = $('nav'); nav.textContent = '';
  nav.appendChild(navButton('All research', items.length, '#0f2a43', division < 0, false,
    function () { pick(-1, ''); }));
  nav.appendChild(el('h3', 'Divisions'));
  DIVISIONS.forEach(function (name, i) {
    var mine = items.filter(function (r) { return inDivision(r, i); });
    nav.appendChild(navButton(name.replace(' Division', ''), mine.length, DOT[i],
      division === i && !type, false, function () { pick(i, ''); }));
    if (division !== i) return;
    mine.map(function (r) { return r.type; })
      .filter(function (t, n, all) { return t && all.indexOf(t) === n; })
      .forEach(function (t) {
        nav.appendChild(navButton(t, mine.filter(function (r) { return r.type === t; }).length,
          DOT[i], type === t, true, function () { pick(i, t); }));
      });
  });
}

function openDetail(r) {
  var d = $('detail'); d.textContent = '';
  d.appendChild(el('h2', r.title));
  d.appendChild(el('p', [r.authors, r.institution, r.year, r.type].filter(Boolean).join(' · '), 'who'));
  d.appendChild(el('p', r.divisions.join(', ')));
  d.appendChild(el('p', 'Data used: ' + r.dataUsed));
  d.appendChild(el('p', r.abstract));
  if (/^https?:\/\//i.test(r.link)) {
    var link = el('a', 'Read the research', 'paper');
    link.href = r.link; link.target = '_blank'; link.rel = 'noopener noreferrer';
    d.appendChild(link);
  }
  var close = el('button', 'Close', 'chip');
  close.onclick = function () { d.close(); };
  d.appendChild(close);
  d.showModal();
}

function render() {
  var label = division < 0 ? 'All research' : DIVISIONS[division];
  $('heading').textContent = label;
  $('crumbs').textContent = 'Library / ' + label + (type ? ' / ' + type : '');
  $('intro').textContent = INTRO[division + 1];
  renderNav();

  var scope = items.filter(function (r) { return inDivision(r, division) && (!type || r.type === type); });
  var tally = {};
  scope.forEach(function (r) { names(r).forEach(function (n) { tally[n] = (tally[n] || 0) + 1; }); });
  var chips = $('authors'); chips.textContent = '';
  $('authorsHead').hidden = !Object.keys(tally).length;
  Object.keys(tally).sort(function (a, b) { return tally[b] - tally[a] || a.localeCompare(b); })
    .slice(0, 12).forEach(function (n) {
      var c = el('button', n + '  ' + tally[n], 'chip');
      c.setAttribute('aria-pressed', String(author === n));
      c.onclick = function () { author = author === n ? '' : n; render(); };
      chips.appendChild(c);
    });

  var q = $('q').value.trim().toLowerCase(), year = $('year').value, order = $('sort').value;
  var shown = scope.filter(function (r) {
    var hay = [r.title, r.authors, r.institution, r.abstract, r.dataUsed].join(' ').toLowerCase();
    return (!q || hay.indexOf(q) !== -1) && (!year || r.year === year) &&
      (!author || names(r).indexOf(author) !== -1);
  }).sort(function (a, b) {
    return order === 'az' ? a.title.localeCompare(b.title) :
      (order === 'old' ? 1 : -1) * (Number(a.year) - Number(b.year));
  });
  $('count').textContent = 'Research (' + shown.length + ')';
  var list = $('list'); list.textContent = '';
  shown.forEach(function (r) {
    var i = division >= 0 ? division : Math.max(0, DIVISIONS.indexOf(r.divisions[0]));
    var card = el('button', '', 'card');
    card.type = 'button';
    card.style.background = TINT[i];
    var top = el('span', '', 'top');
    top.appendChild(el('span', r.year, 'yr'));
    top.appendChild(document.createTextNode(DIVISIONS[i].replace(' Division', '')));
    card.appendChild(top);
    card.appendChild(el('b', r.title));
    card.appendChild(el('span', r.authors, 'who'));
    card.appendChild(el('span', r.institution, 'foot'));
    card.onclick = function () { openDetail(r); };
    list.appendChild(card);
  });
  // Until research is published, show one empty card per division to keep the library layout.
  if (!items.length) DIVISIONS.forEach(function (name, i) {
    if (division >= 0 && division !== i) return;
    var card = el('button', '', 'card');
    card.type = 'button';
    card.style.background = TINT[i];
    card.appendChild(el('b', name));
    card.appendChild(el('span', 'No published research yet.', 'who'));
    card.appendChild(el('span', 'How to contribute \u2192', 'foot'));
    card.onclick = function () { showTab(true); };
    list.appendChild(card);
  });
  $('note').textContent = !items.length ? '' :
    !shown.length ? 'No research matches your search.' : '';
}

function showTab(about) {
  $('about').hidden = !about; $('items').hidden = about;
  $('tabAbout').setAttribute('aria-selected', String(about));
  $('tabItems').setAttribute('aria-selected', String(!about));
}
$('tabItems').onclick = function () { showTab(false); };
$('tabAbout').onclick = function () { showTab(true); };

function start(data) {
  items = data;
  items.map(function (r) { return r.year; })
    .filter(function (y, i, all) { return y && all.indexOf(y) === i; })
    .sort().reverse()
    .forEach(function (y) { $('year').appendChild(el('option', y)); });
  render();
}
$('q').oninput = render;
$('year').onchange = render;
$('sort').onchange = render;
if (!CONFIG.API_URL) start([]);
else fetch(CONFIG.API_URL)
  .then(function (res) { if (!res.ok) throw new Error(); return res.json(); })
  .then(start)
  .catch(function () { $('note').textContent = 'The research list could not be loaded. Please try again later.'; });
