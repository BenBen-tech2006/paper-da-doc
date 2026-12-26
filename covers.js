// Hình bìa theo chủ đề. Chọn bằng trường "cover" trong papers.json; thiếu thì dùng "array".
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rays = (x, y, len, width, angles, attrs) => angles.map((a) =>
  `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0C${-width} ${-len * 0.45} ${-width * 0.8} ${-len} 0 ${-len}S${width} ${-len * 0.45} 0 0Z" ${attrs}/></g>`).join('');

const COVERS = {
  // Array phẳng với main lobe và sidelobe.
  array: { bg: '#2453d6', art: `
    <g fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2">${range(4, (i) => `<circle cx="160" cy="164" r="${50 + i * 42}"/>`)}</g>
    ${rays(160, 160, 62, 20, [-62, -36, 36, 62], 'fill="#8fb0ff"')}
    ${rays(160, 160, 136, 32, [0], 'fill="#ffd84a"')}
    <path fill="#12307f" d="M52 160h216l16 22H36z"/>
    ${range(7, (i) => `<path fill="#fff" d="M${66 + i * 28} 164h18l1 12h-21z"/>`)}` },
  // Horn đang được in 3D từng lớp.
  print: { bg: '#f0783a', art: `
    <path fill="#c9561d" d="M40 172h240v300H40z"/>
    ${range(9, (i) => { const w = 44 + i * 13; return `<rect x="${160 - w / 2}" y="${160 - i * 12}" width="${w}" height="10" rx="5" fill="${i === 8 ? '#fff3a8' : '#fff'}"/>`; })}
    <path fill="#5a2408" d="M196-200h34v230h-34z"/><path fill="#5a2408" d="M202 34h22l-7 24h-8z"/>` },
  // Reflector với feed và nhiều beam.
  reflector: { bg: '#0d7d79', art: `
    ${rays(68, 102, 236, 28, [66, 90, 114], 'fill="#ffd84a" fill-opacity=".85"')}
    <path fill="#fff" d="M92 22Q30 102 92 182Q70 102 92 22Z"/>
    <path fill="none" stroke="#fff" stroke-width="4" d="M88 40L150 102L88 164"/>
    <path fill="#06413f" d="M160 92h-16l-10-8v36l10-8h16z"/>
    <path fill="none" stroke="#06413f" stroke-width="8" d="M58 102H26v370"/>` },
  // Lens tách các beam theo vị trí feed.
  lens: { bg: '#8c3a6b', art: `
    ${rays(160, 100, 190, 24, [64, 90, 116], 'fill="#ffd84a" fill-opacity=".85"')}
    <g stroke="#f3b9d8" stroke-width="3">${[56, 100, 144].map((y) => `<path d="M52 ${y}L160 34M52 ${y}L160 166"/>`).join('')}</g>
    <path fill="#fff" d="M160 18Q202 100 160 182Q118 100 160 18Z"/>
    ${[56, 100, 144].map((y) => `<rect x="34" y="${y - 10}" width="20" height="20" rx="3" fill="#4b1737"/>`).join('')}` },
  // Vệ tinh LEO chiếu beam qua RIS.
  orbit: { bg: '#16245a', art: `
    <circle cx="160" cy="420" r="262" fill="#3f8fe0"/><circle cx="160" cy="430" r="262" fill="#2b6fbd"/>
    <path fill="#ffd84a" fill-opacity=".85" d="M92 62L186 158L238 146Z"/>
    <path fill="#ffd84a" fill-opacity=".45" d="M190 156L236 146L292 60L262 48Z"/>
    <g transform="rotate(-24 84 50)"><path fill="#9db8ff" d="M22 40h42v20H22zM104 40h42v20h-42z"/><rect x="68" y="34" width="32" height="32" rx="4" fill="#fff"/></g>
    <g transform="translate(180 142) rotate(-10)">${range(10, (i) => `<rect x="${(i % 5) * 13}" y="${i < 5 ? 0 : 13}" width="11" height="11" rx="2" fill="#fff"/>`)}</g>` },
};

function coverSvg(name) {
  const c = COVERS[name] || COVERS.array;
  // Nền phủ rộng hơn khung để hình vẫn trọn vẹn khi bìa bị kéo ngang.
  return `<svg viewBox="0 0 320 200" aria-hidden="true"><rect x="-640" y="-400" width="1600" height="1000" fill="${c.bg}"/>${c.art}</svg>`;
}
