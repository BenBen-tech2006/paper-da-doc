const $ = (id) => document.getElementById(id);
const STATUS = { read: 'Đã đọc', reading: 'Đang đọc' };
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
  return fold([p.title, p.authors, p.venue, p.year, p.summary, ...p.tags, ...p.keyIdeas, ...p.satellite,
    ...p.terms.flatMap((t) => [t.term, t.note])].join(' '));
}

function listSection(title, items) {
  return [el('h3', { textContent: title }), el('ul', {}, ...items.map((t) => el('li', { textContent: t })))];
}

function render(p) {
  const body = el('div', { className: 'body' }, el('p', { textContent: p.summary }));
  if (p.keyIdeas.length) body.append(...listSection('Nội dung chính', p.keyIdeas));
  else if (p.status === 'reading') {
    body.append(el('h3', { textContent: 'Nội dung chính' }),
      el('p', { className: 'pending', textContent: 'Sẽ được thêm khi đọc xong.' }));
  }
  if (p.satellite.length) body.append(...listSection('Với anten vệ tinh', p.satellite));
  if (p.terms.length) {
    body.append(el('h3', { textContent: 'Thuật ngữ' }), el('dl', {}, ...p.terms.map((t) =>
      el('div', {}, el('dt', { textContent: t.term }), el('dd', { textContent: t.note })))));
  }
  const foot = el('p', { className: 'foot' }, `Bắt đầu ${date(p.started)}`);
  if (p.finished) foot.append(`, xong ${date(p.finished)}`);
  if (p.doi) foot.append('. ', el('a', { href: `https://doi.org/${p.doi}`, textContent: 'Mở paper gốc' }));
  body.append(foot);

  const node = el('details', { id: p.id },
    el('summary', {},
      el('h2', { textContent: p.title }),
      el('span', { className: `status ${p.status}`, textContent: STATUS[p.status] }),
      el('p', { className: 'meta', textContent: `${p.authors}, ${p.venue}, ${p.year}` })),
    body);
  node.open = location.hash === `#${p.id}`;
  return node;
}

function update() {
  const words = fold($('q').value).split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const p of papers) {
    const ok = (status === 'all' || p.status === status) && words.every((w) => p.text.includes(w));
    p.node.hidden = !ok;
    shown += ok;
  }
  $('empty').hidden = shown > 0;
  $('empty').textContent = words.length
    ? 'Không có paper nào khớp. Thử từ khóa khác hoặc chọn "Tất cả".'
    : 'Chưa có paper nào ở mục này.';
}

// Array factor của ULA broadside, d = λ/2, N = số paper đã đọc. Trục bán kính: 0 đến -30 dB.
function drawPattern(n) {
  const R = 100;
  let svg = [1, 2 / 3, 1 / 3].map((k) => `<path class="grid" d="M${-R * k} 0A${R * k} ${R * k} 0 0 1 ${R * k} 0"/>`).join('')
    + [-60, -30, 0, 30, 60].map((a) => {
      const t = a * Math.PI / 180;
      return `<path class="grid" d="M0 0L${R * Math.sin(t)} ${-R * Math.cos(t)}"/>`;
    }).join('') + `<path class="grid" d="M${-R} 0H${R}"/>`;
  if (n > 0) {
    const pts = [];
    for (let a = -90; a <= 90; a += 0.25) {
      const t = a * Math.PI / 180;
      const half = Math.PI * Math.sin(t) / 2;
      const af = Math.abs(half) < 1e-9 ? 1 : Math.abs(Math.sin(n * half) / (n * Math.sin(half)));
      const r = R * Math.max(0, 1 + 20 * Math.log10(Math.max(af, 1e-6)) / 30);
      pts.push(`${(r * Math.sin(t)).toFixed(2)} ${(-r * Math.cos(t)).toFixed(2)}`);
    }
    svg += `<path class="beam" d="M0 0L${pts.join('L')}Z"/>`;
  }
  $('pattern').innerHTML = svg;
  $('pattern').setAttribute('aria-label', n ? `Array factor của ULA ${n} phần tử` : 'Lưới bức xạ, chưa có phần tử nào');
  $('array-note').textContent = n
    ? `Hình này là array factor của ULA ${n} phần tử, d = λ/2. Mỗi paper đọc xong thêm một phần tử.`
    : 'Mỗi paper đọc xong thêm một phần tử vào array trong hình. Càng đọc nhiều, beam càng hẹp.';
}

async function start() {
  try {
    const res = await fetch('papers.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    papers = await res.json();
  } catch (err) {
    console.error(err);
    $('list').append(el('p', { className: 'empty', textContent: 'Không tải được danh sách paper. Hãy tải lại trang.' }));
    return;
  }
  const last = (p) => p.finished || p.started;
  papers.sort((a, b) => last(b).localeCompare(last(a)));
  for (const p of papers) {
    p.text = searchText(p);
    p.node = render(p);
    $('list').append(p.node);
  }
  $('list').append(el('p', { id: 'empty', className: 'empty', hidden: true }));

  const read = papers.filter((p) => p.status === 'read').length;
  $('count').textContent = `${read} paper đã đọc, ${papers.length - read} đang đọc`;
  drawPattern(read);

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
