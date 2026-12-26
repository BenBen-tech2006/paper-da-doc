const $ = (id) => document.getElementById(id);
const GROUPS = [
  { status: 'reading', title: 'Đang đọc' },
  { status: 'read', title: 'Đã đọc', none: 'Paper đọc xong sẽ nằm ở đây.' },
  { status: 'next', title: 'Nên đọc tiếp' },
];
const SITE = document.title;
let papers = [];
let homeScroll = 0;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// Bỏ dấu để gõ "anten ve tinh" vẫn tìm ra "anten vệ tinh".
const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();

const date = (iso) => iso.split('-').reverse().join('/');

function searchText(p) {
  return fold([p.title, p.authors, p.venue, p.year, p.summary, p.why || '', ...p.tags, ...p.keyIdeas, ...p.satellite,
    ...p.terms.flatMap((t) => [t.term, t.note])].join(' '));
}

const cover = (p) => el('div', { className: 'cover', innerHTML: coverSvg(p.cover) });
const list = (items) => el('ul', {}, ...items.map((t) => el('li', { textContent: t })));
const section = (title, className, ...children) =>
  el('section', { className }, el('h2', { textContent: title }), ...children);

function progress(p) {
  if (p.status === 'next') return p.access || '';
  const terms = p.terms.length ? `${p.terms.length} thuật ngữ` : '';
  const when = p.finished ? `Xong ${date(p.finished)}` : `Bắt đầu ${date(p.started)}`;
  return [when, terms].filter(Boolean).join(', ');
}

// Thẻ ở trang chủ: đủ để nhận ra paper, bấm vào mới đọc chi tiết.
function card(p) {
  return el('a', { className: `card ${p.status}`, href: `#${p.id}` },
    cover(p),
    el('div', { className: 'info' },
      el('h3', { textContent: p.title }),
      el('p', { className: 'muted', textContent: `${p.authors}, ${p.year}` }),
      ...(p.status === 'reading' ? [el('p', { className: 'lead', textContent: p.summary })] : []),
      el('p', { className: 'state', textContent: progress(p) })));
}

function renderHome() {
  for (const g of GROUPS) {
    g.items = papers.filter((p) => p.status === g.status);
    for (const p of g.items) p.node = card(p);
    g.none = g.items.length ? '' : g.none || '';
    g.node = section(g.title, `group ${g.status}`, el('div', { className: 'cards' }, ...g.items.map((p) => p.node)),
      ...(g.none ? [el('p', { className: 'muted', textContent: g.none })] : []));
    $('sections').append(g.node);
  }
  const [reading, read, next] = GROUPS.map((g) => g.items.length);
  $('count').textContent = `${read} đã đọc, ${reading} đang đọc, ${next} nên đọc tiếp`;
  update();
}

function update() {
  const words = fold($('q').value).split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const g of GROUPS) {
    let count = 0;
    for (const p of g.items) {
      p.node.hidden = !words.every((w) => p.text.includes(w));
      count += !p.node.hidden;
    }
    g.node.hidden = !count && (words.length > 0 || !g.none);
    shown += count;
  }
  $('empty').hidden = shown > 0 || !words.length;
}

function renderPaper(p) {
  const href = p.doi ? `https://doi.org/${p.doi}` : p.link;
  const title = el('h1', { textContent: p.title, tabIndex: -1 });
  const actions = el('p', { className: 'actions' });
  if (href) actions.append(el('a', { className: 'button', href, textContent: p.status === 'next' ? 'Mở trang tải' : 'Mở paper gốc' }));
  actions.append(el('span', { className: 'muted', textContent: progress(p) }));

  const parts = [];
  if (p.status === 'next' && p.why) parts.push(section('Vì sao nên đọc', 'why', el('p', { textContent: p.why })));
  if (p.keyIdeas.length) parts.push(section('Nội dung chính', 'ideas', list(p.keyIdeas)));
  else if (p.status === 'reading') {
    parts.push(section('Nội dung chính', 'ideas', el('p', { className: 'muted', textContent: 'Sẽ được thêm khi đọc xong.' })));
  }
  if (p.satellite.length) parts.push(section('Với anten vệ tinh', 'satellite', list(p.satellite)));
  if (p.terms.length) {
    parts.push(section('Thuật ngữ', 'terms', el('dl', {}, ...p.terms.map((t) =>
      el('div', {}, el('dt', { textContent: t.term }), el('dd', { textContent: t.note }))))));
  }
  $('paper').replaceChildren(
    el('a', { className: 'back', href: '#', textContent: 'Tất cả paper' }),
    cover(p), title,
    el('p', { className: 'muted', textContent: `${p.authors}, ${p.venue}, ${p.year}` }),
    el('p', { className: 'lead', textContent: p.summary }), actions, ...parts);
  return title;
}

function route() {
  const p = papers.find((x) => location.hash === `#${x.id}`);
  if (p && $('paper').hidden) homeScroll = scrollY;
  $('home').hidden = Boolean(p);
  $('paper').hidden = !p;
  document.title = p ? p.title : SITE;
  if (p) {
    const title = renderPaper(p);
    scrollTo(0, 0);
    title.focus({ preventScroll: true });
  } else scrollTo(0, homeScroll);
}

async function start() {
  try {
    const res = await fetch('papers.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    papers = await res.json();
  } catch (err) {
    console.error(err);
    $('sections').append(el('p', { className: 'muted', textContent: 'Không tải được danh sách paper. Hãy tải lại trang.' }));
    return;
  }
  // Mới nhất lên đầu; paper nên đọc (chưa có ngày) giữ thứ tự trong file.
  const last = (p) => p.finished || p.started || '';
  papers.sort((a, b) => last(b).localeCompare(last(a)));
  for (const p of papers) p.text = searchText(p);
  history.scrollRestoration = 'manual';
  renderHome();
  route();
  $('q').addEventListener('input', update);
  addEventListener('hashchange', route);
}
start();
