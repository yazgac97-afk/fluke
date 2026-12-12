
/* ---------- görseller (SVG) ---------- */
const isNarrow = () => window.innerWidth <= 600;
const MONTHS = { tr: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
function logistic(r, x0, n) { const a = [x0]; for (let i = 0; i < n; i++) a.push(r * a[i] * (1 - a[i])); return a; }
let FSC = 1;
function svgText(x, y, s, o = {}) { return `<text x="${x}" y="${y}" ${o.anchor ? `text-anchor="${o.anchor}"` : ''} font-size="${((o.size || 13) * FSC).toFixed(1)}" fill="${o.fill || 'var(--text)'}" ${o.weight ? `font-weight="${o.weight}"` : ''} ${o.cls ? `class="${o.cls}"` : ''}>${esc(s)}</text>`; }
function wrapLines(s, max) { const w = s.split(/\s+/); const out = []; let line = ''; for (const x of w) { if ((line + ' ' + x).trim().length > max) { if (line) out.push(line); line = x; } else line = (line + ' ' + x).trim(); } if (line) out.push(line); return out; }

function visualSVG(v, sc) {
  FSC = isNarrow() ? 1.08 : 1.22; try { return visualSVGInner(v, sc); } finally { FSC = 1; }
}
function visualSVGInner(v, sc) {
  const nar = isNarrow(); const W = nar ? 480 : 800, H = nar ? 360 : 350, CXm = W / 2; let g = '';
  const X = p => (nar ? 34 : 60) + p / 100 * (W - (nar ? 110 : 120)), Y = p => (nar ? 40 : 80) + p / 100 * (H - (nar ? 80 : 110));
  if (!v) v = { k: 'figure', big: sc.date, cap: sc.place };
  switch (v.k) {
    case 'ledger': {
      const LW = nar ? 400 : 440, lx = CXm - LW / 2, ly = nar ? 40 : 52;
      g += `<g class="fade-in"><rect x="${lx}" y="${ly}" width="${LW}" height="266" rx="4" fill="var(--panel)" stroke="var(--border)"/>`;
      g += svgText(CXm, ly + 30, tx(v.head), { anchor: 'middle', size: 13, fill: 'var(--text2)' });
      g += `<line x1="${lx + 20}" x2="${lx + LW - 20}" y1="${ly + 42}" y2="${ly + 42}" stroke="var(--border)"/>`;
      v.lines.forEach((l, i) => { g += `<g class="rise" style="animation-delay:${0.25 + i * 0.35}s">${svgText(lx + 24, ly + 80 + i * 40, tx(l), { size: 15 })}<line x1="${lx + 20}" x2="${lx + LW - 20}" y1="${ly + 92 + i * 40}" y2="${ly + 92 + i * 40}" stroke="var(--border)" stroke-dasharray="2 4"/></g>`; });
      g += `</g>`;
      if (v.stamp) g += `<g class="pop" style="animation-delay:1.3s" transform="rotate(-8 ${lx + LW - 110} ${ly + 230})"><rect x="${lx + LW - 215}" y="${ly + 212}" width="200" height="34" rx="3" fill="none" stroke="var(--warn)" stroke-width="2"/>${svgText(lx + LW - 115, ly + 235, tx(v.stamp), { anchor: 'middle', size: 13, fill: 'var(--warn)', weight: 700 })}</g>`;
      break;
    }
    case 'span': {
      const a = v.from, b = v.to, span = b - a || 1, x0 = nar ? 40 : 80, x1 = W - x0, y = nar ? 200 : 215;
      const px = yr => x0 + (yr - a) / span * (x1 - x0);
      g += `<line class="draw" x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="var(--accent)" stroke-width="3"/>`;
      if (span <= 1.5) {
        for (let m = Math.ceil(a * 12); m <= Math.floor(b * 12); m++) { if (nar && m % 2) continue; const yr = m / 12; const xx = px(yr); g += `<line x1="${xx}" x2="${xx}" y1="${y - 5}" y2="${y + 5}" stroke="var(--text2)"/>` + svgText(xx, y + 22, MONTHS[state.lang][((m % 12) + 12) % 12], { anchor: 'middle', size: 11, fill: 'var(--text2)' }); }
      } else {
        const steps = [1, 2, 5, 10, 20, 50, 100, 200, 500]; const st = steps.find(s => span / s <= (nar ? 6 : 12)) || 1000;
        for (let yr = Math.ceil(a / st) * st; yr <= b; yr += st) { const xx = px(yr); g += `<line x1="${xx}" x2="${xx}" y1="${y - 5}" y2="${y + 5}" stroke="var(--text2)"/>` + svgText(xx, y + 22, String(yr), { anchor: 'middle', size: 11, fill: 'var(--text2)' }); }
      }
      v.marks.forEach((m, i) => { const xx = px(m[0]); const up = i % 2 === 0; g += `<g class="pop" style="animation-delay:${0.4 + i * 0.4}s"><circle cx="${xx}" cy="${y}" r="8" fill="var(--panel)" stroke="var(--accent)" stroke-width="3"/><line x1="${xx}" x2="${xx}" y1="${up ? y - 10 : y + 30}" y2="${up ? y - 38 : y + 52}" stroke="var(--text2)"/>${svgText(xx, up ? y - 46 : y + 68, tx(m[1]), { anchor: 'middle', size: 13 })}</g>`; });
      if (span >= 3) g += svgText(CXm, nar ? 90 : 120, `↔ ${Math.round(span)} ${state.lang === 'tr' ? 'yıl' : 'years'}`, { anchor: 'middle', size: 15, fill: 'var(--text2)', cls: 'fade-in' });
      break;
    }
    case 'net': {
      g += `<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--text2)"/></marker></defs>`;
      v.links.forEach((l, i) => { const A = v.nodes[l[0]], B = v.nodes[l[1]]; const ax = X(A.x), ay = Y(A.y), bx = X(B.x), by = Y(B.y); const mx = (ax + bx) / 2, my = (ay + by) / 2; g += `<g class="fade-in" style="animation-delay:${0.3 + i * 0.3}s"><line class="draw" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="var(--text2)" stroke-width="1.6" marker-end="url(#arr)"/>${tx(l[2]) ? `<rect x="${mx - 60}" y="${my - 11}" width="120" height="20" rx="3" fill="var(--inset)" stroke="var(--border)"/>` + svgText(mx, my + 4, trunc(tx(l[2]), 20), { anchor: 'middle', size: 11, fill: 'var(--text2)' }) : ''}</g>`; });
      v.nodes.forEach((n, i) => {
        const x = X(n.x), y = Y(n.y); const fill = n.hl ? 'var(--accent)' : 'var(--panel)'; const ink = n.hl ? 'var(--accent-ink)' : 'var(--text)';
        const label = tx(n.n); const lines = wrapLines(label, 22); const w = Math.min(230, Math.max(90, Math.max(...lines.map(l => l.length)) * 7.4 + 20)); const h = 18 + lines.length * 16;
        const shape = n.kind === 'person' ? `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="var(--accent)" stroke-width="1.5"/>`
          : n.kind === 'place' ? `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="2" fill="${fill}" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="1 0"/><path d="M${x - w / 2 + 8},${y} l6,-6 l6,6 l-6,6z" fill="${ink}"/>`
            : `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="var(--border)" stroke-width="1.5"/>`;
        g += `<g class="pop" style="animation-delay:${i * 0.18}s">${shape}${lines.map((l, j) => svgText(x + (n.kind === 'place' ? 8 : 0), y - (lines.length - 1) * 8 + j * 16 + 4, l, { anchor: 'middle', size: 12.5, fill: ink })).join('')}</g>`;
      });
      break;
    }
    case 'places': {
      for (let i = 0; i < 9; i++) g += `<line x1="${30 + i * (W - 60) / 8}" x2="${30 + i * (W - 60) / 8}" y1="40" y2="330" stroke="var(--border)" stroke-width=".6" stroke-dasharray="1 5"/>`;
      for (let j = 0; j < 4; j++) g += `<line x1="30" x2="${W - 30}" y1="${60 + j * 80}" y2="${80 + j * 80}" stroke="var(--border)" stroke-width=".6" stroke-dasharray="1 5"/>`;
      g += `<defs><marker id="arr2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)"/></marker></defs>`;
      (v.route || []).forEach((r, i) => { const A = v.pts[r[0]], B = v.pts[r[1]]; g += `<path class="draw" style="animation-delay:${0.3 + i * 0.5}s" d="M${X(A.x)},${Y(A.y)} Q${(X(A.x) + X(B.x)) / 2},${Math.min(Y(A.y), Y(B.y)) - 40} ${X(B.x)},${Y(B.y)}" fill="none" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#arr2)"/>`; });
      v.pts.forEach((p, i) => { const x = X(p.x), y = Y(p.y); g += `<g class="pop" style="animation-delay:${i * 0.3}s"><circle cx="${x}" cy="${y}" r="${p.hl ? 10 : 7}" fill="${p.hl ? 'var(--accent)' : 'var(--panel)'}" stroke="var(--accent)" stroke-width="2.5"/>${svgText(x + 16, y + 5, tx(p.n), { size: 14, weight: p.hl ? 700 : 400 })}</g>`; if (p.cloud) g += `<g class="pop drift" style="animation-delay:.8s" opacity=".85"><ellipse cx="${x - 10}" cy="${y - 4}" rx="44" ry="20" fill="var(--text2)"/><ellipse cx="${x + 26}" cy="${y - 12}" rx="34" ry="18" fill="var(--text2)"/><ellipse cx="${x + 8}" cy="${y + 8}" rx="40" ry="16" fill="var(--text2)"/></g>`; });
      break;
    }
    case 'figure': {
      g += svgText(CXm, 196, tx(v.big), { anchor: 'middle', size: nar ? 46 : 54, weight: 700, cls: 'pop' });
      wrapLines(tx(v.cap), nar ? 40 : 60).forEach((l, i) => { g += svgText(CXm, 236 + i * 20, l, { anchor: 'middle', size: 15, fill: 'var(--text2)', cls: 'fade-in' }); });
      if (v.note) g += `<g class="fade-in" style="animation-delay:.8s"><rect x="${CXm - 120}" y="300" width="240" height="26" rx="3" fill="none" stroke="var(--warn)"/>${svgText(CXm, 318, tx(v.note), { anchor: 'middle', size: 12, fill: 'var(--warn)' })}</g>`;
      break;
    }
    case 'chart': {
      const a = logistic(3.9, 0.506127, 40), b = logistic(3.9, 0.506, 40);
      const px = i => 40 + i / 40 * (W - 80), py = x => 310 - x * 200;
      const path = arr => arr.map((x, i) => (i ? 'L' : 'M') + px(i).toFixed(1) + ',' + py(x).toFixed(1)).join(' ');
      g += `<line x1="40" x2="${W - 40}" y1="310" y2="310" stroke="var(--border)"/><path class="draw" d="${path(a)}" fill="none" stroke="var(--accent)" stroke-width="2"/><path class="draw" style="animation-delay:.4s" d="${path(b)}" fill="none" stroke="var(--text2)" stroke-width="2"/>`;
      g += svgText(46, 100, state.lang === 'tr' ? '— 0,506127 ile başlar' : '— starts at 0.506127', { size: 12, fill: 'var(--accent)' }) + svgText(46, 118, state.lang === 'tr' ? '— 0,506 ile başlar (yuvarlanmış)' : '— starts at 0.506 (rounded)', { size: 12, fill: 'var(--text2)' });
      g += svgText(W - 40, 330, state.lang === 'tr' ? 'adım →' : 'step →', { anchor: 'end', size: 11, fill: 'var(--text2)' });
      break;
    }
    case 'flasks': {
      for (let i = 0; i < v.n; i++) { const col = i % 6, row = Math.floor(i / 6); const x = (nar ? 55 : 150) + col * (nar ? 74 : 95), y = (nar ? 70 : 110) + row * 120; const odd = i === v.odd; g += `<g class="pop" style="animation-delay:${i * 0.07}s"><path d="M${x - 10},${y} h20 v22 l22,52 a6,6 0 0 1 -6,8 h-52 a6,6 0 0 1 -6,-8 l22,-52z" fill="${odd ? 'var(--text2)' : 'var(--panel)'}" fill-opacity="${odd ? 0.85 : 1}" stroke="${odd ? 'var(--warn)' : 'var(--accent)'}" stroke-width="${odd ? 3 : 1.5}"/>${svgText(x, y + 100, String(i + 1), { anchor: 'middle', size: 11, fill: 'var(--text2)' })}</g>`; }
      break;
    }
    case 'swarm': {
      const rnd = mulberry32(11); g += `<g class="drift">`;
      for (let i = 0; i < 170; i++) { const ang = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()); const x = CXm + Math.cos(ang) * rr * (CXm - 50), y = 215 + Math.sin(ang) * rr * 85; g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="var(--text2)"/>`; }
      g += `</g>`;
      if (v.turn) g += `<defs><marker id="arr3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)"/></marker></defs><circle class="pop" cx="${CXm + 120 * W / 800}" cy="200" r="7" fill="var(--accent)"/><path class="draw" d="M${W * 0.25},320 C${W * 0.52},330 ${W * 0.7},280 ${W * 0.8},140" fill="none" stroke="var(--accent)" stroke-width="3" marker-end="url(#arr3)"/>` + svgText(CXm + 130 * W / 800, 182, state.lang === 'tr' ? 'tek bir bireyin kıpırtısı' : 'one individual\'s flicker', { size: 12, fill: 'var(--accent)' });
      break;
    }
    case 'wave': {
      g += `<g transform="scale(${W / 800} 1)">`;
      g += `<path class="draw" d="M40,250 C140,230 200,270 300,250 S460,230 560,250 S700,270 760,250" fill="none" stroke="var(--accent)" stroke-width="3"/>`;
      g += `<path class="fade-in" style="animation-delay:.6s" d="M40,280 C160,265 260,295 380,280 S600,265 760,282" fill="none" stroke="var(--text2)" stroke-width="2"/>`;
      g += `<path class="pop" style="animation-delay:.9s" d="M560,330 L660,170 L760,330 Z" fill="var(--panel)" stroke="var(--border)"/>` + svgText(660, 200, state.lang === 'tr' ? 'yüksek yer' : 'high ground', { anchor: 'middle', size: 12, fill: 'var(--text2)' }) + '</g>';
      break;
    }
  }
  const label = `${tx(sc.date)} — ${tx(sc.place)}. ${t('rep')}.`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" preserveAspectRatio="xMidYMid meet">${g}</svg>`;
}

