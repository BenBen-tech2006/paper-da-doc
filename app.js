const $ = (id) => document.getElementById(id);
const GROUPS = [
  { status: 'reading', title: 'Đang đọc', none: 'Hiện không đọc dở paper nào.' },
  { status: 'read', title: 'Đã đọc', none: 'Chưa có paper nào đọc xong.' },
  { status: 'next', title: 'Nên đọc tiếp', none: 'Chưa có đề xuất mới.' },
];
let papers = [];
let status = 'all';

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

const heading = (text) => el('h4', { textContent: text });
const list = (items) => el('ul', {}, ...items.map((t) => el('li', { textContent: t })));
const meta = (p) => el('p', { className: 'meta', textContent: `${p.authors}, ${p.venue}, ${p.year}` });

function sourceLink(p, text) {
  const href = p.doi ? `https://doi.org/${p.doi}` : p.link;
  return href ? [el('a', { href, textContent: text })] : [];
}

// Paper đang đọc hoặc đã đọc: thu gọn được như heading trong Google Docs.
function renderNote(p) {
  const body = el('div', { className: 'body' }, meta(p), el('p', { textContent: p.summary }));
  if (p.keyIdeas.length) body.append(heading('Nội dung chính'), list(p.keyIdeas));
  else if (p.status === 'reading') {
    body.append(heading('Nội dung chính'), el('p', { className: 'muted', textContent: 'Sẽ được thêm khi đọc xong.' }));
  }
  if (p.satellite.length) body.append(heading('Với anten vệ tinh'), list(p.satellite));
  if (p.terms.length) {
    body.append(heading('Thuật ngữ'), el('table', {}, el('tbody', {}, ...p.terms.map((t) =>
      el('tr', {}, el('th', { scope: 'row', textContent: t.term }), el('td', { textContent: t.note }))))));
  }
  body.append(el('p', { className: 'foot' }, el('span', {
    textContent: `Bắt đầu ${date(p.started)}${p.finished ? `, xong ${date(p.finished)}` : ''}`,
  }), ...sourceLink(p, 'Mở paper gốc')));
  return el('details', { id: p.id }, el('summary', {}, el('h3', { textContent: p.title })), body);
}

function renderNext(p) {
  return el('li', { id: p.id },
    el('h3', { textContent: p.title }), meta(p),
    el('p', { textContent: p.summary }),
    el('p', {}, el('strong', { textContent: 'Vì sao nên đọc: ' }), p.why),
    el('p', { className: 'foot' }, ...sourceLink(p, 'Mở trang tải'), el('span', { textContent: p.access })));
}

function reveal(p) {
  if (p.node.tagName === 'DETAILS') p.node.open = true;
  p.node.scrollIntoView();
}

function renderGroup(group) {
  const items = papers.filter((p) => p.status === group.status);
  const isNext = group.status === 'next';
  for (const p of items) p.node = isNext ? renderNext(p) : renderNote(p);
  group.none = el('p', { className: 'muted', textContent: group.none, hidden: items.length > 0 });
  group.node = el('section', {}, el('h2', { textContent: group.title }), group.none,
    el(isNext ? 'ol' : 'div', { className: isNext ? 'next' : '' }, ...items.map((p) => p.node)));

  for (const p of items) {
    const link = el('a', { href: `#${p.id}`, textContent: p.title });
    link.addEventListener('click', () => { if (p.node.tagName === 'DETAILS') p.node.open = true; });
    p.entry = el('li', {}, link);
  }
  group.entry = el('div', {}, el('p', { textContent: group.title }), el('ul', {}, ...items.map((p) => p.entry)));
  group.entry.hidden = items.length === 0;
  group.items = items;
  $('list').append(group.node);
  $('outline').append(group.entry);
}

function update() {
  const words = fold($('q').value).split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const g of GROUPS) {
    const inFilter = status === 'all' || g.status === status;
    let count = 0;
    for (const p of g.items) {
      const ok = inFilter && words.every((w) => p.text.includes(w));
      p.node.hidden = !ok;
      p.entry.hidden = !ok;
      if (ok && words.length && p.node.tagName === 'DETAILS') p.node.open = true;
      count += ok;
    }
    const visible = count > 0 || (inFilter && !words.length);
    g.node.hidden = !visible;
    g.entry.hidden = count === 0;
    shown += visible;
  }
  $('empty').hidden = shown > 0;
}

async function start() {
  try {
    const res = await fetch('papers.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    papers = await res.json();
  } catch (err) {
    console.error(err);
    $('list').append(el('p', { className: 'muted', textContent: 'Không tải được danh sách paper. Hãy tải lại trang.' }));
    return;
  }
  // Mới nhất lên đầu; paper nên đọc (chưa có ngày) giữ thứ tự trong file.
  const last = (p) => p.finished || p.started || '';
  papers.sort((a, b) => last(b).localeCompare(last(a)));
  for (const p of papers) p.text = searchText(p);

  $('outline').append(el('h2', { textContent: 'Mục lục' }));
  GROUPS.forEach(renderGroup);
  $('list').append(el('p', { id: 'empty', className: 'muted', hidden: true, textContent: 'Không có paper nào khớp. Thử từ khóa khác hoặc chọn "Tất cả".' }));

  const [reading, read, next] = GROUPS.map((g) => g.items);
  $('count').textContent = `${read.length} đã đọc, ${reading.length} đang đọc, ${next.length} nên đọc tiếp`;
  for (const p of [...reading, ...read.slice(0, 1)]) p.node.open = true;
  const target = papers.find((p) => location.hash === `#${p.id}`);
  if (target) reveal(target);

  $('q').addEventListener('input', update);
  for (const b of document.querySelectorAll('[data-status]')) {
    b.addEventListener('click', () => {
      status = b.dataset.status;
      document.querySelectorAll('[data-status]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      update();
    });
  }
}
start();
