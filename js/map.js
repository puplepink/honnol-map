// 지도. 카카오 키가 없으면 직접 그린 그림지도, 있으면 진짜 카카오맵을 써요.
(function (root) {
  const K = 1e5, X = lng => (lng - 126.98) * .793 * K, Y = lat => (37.53 - lat) * K;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const path = (pts, close = 1) => 'M' + pts.map(([a, b]) => `${X(a).toFixed(0)} ${Y(b).toFixed(0)}`).join('L') + (close ? 'Z' : '');
  const RIVER = [[127.18, 37.575], [127.15, 37.5655], [127.127, 37.56], [127.1135, 37.55], [127.111, 37.5405], [127.0944, 37.524], [127.075, 37.522], [127.062, 37.5275], [127.045, 37.5385], [127.034, 37.5385], [127.025, 37.5345], [127.0203, 37.5302], [127.0147, 37.5255], [127.0078, 37.5184], [127, 37.5139], [126.9926, 37.5104], [126.984, 37.5094], [126.968, 37.5099], [126.9607, 37.512], [126.9546, 37.5155], [126.9495, 37.5225], [126.9457, 37.5266], [126.935, 37.534], [126.92, 37.541], [126.905, 37.546], [126.89, 37.5495], [126.8595, 37.5683], [126.829, 37.586], [126.8, 37.605]];
  const LINES = { 6: '#c2703c', 4: '#4aa5d8', 1: '#3a5fa8', 0: '#6fbfa4' };
  const tree = (lng, lat, s = 1) => `<g transform="translate(${X(lng)} ${Y(lat)}) scale(${s})"><rect x="-9" y="-10" width="18" height="50" fill="#8a5a3b"/><circle cy="-45" r="52" fill="#4fae5c"/><path d="M0-97A52 52 0 0 1 0 7 62 62 0 0 0 0-97" fill="#3b9450"/></g>`;

  function art() {
    const dongs = Object.values(GEO.dong), fills = ['#fff3c9', '#ffe6d2', '#e9f6d4', '#ffe0e6'];
    let lines = '';
    for (const n in LINES) {
      const s = STATIONS.filter(x => x[3] == n).map(x => [x[2], x[1]]);
      lines += `<path d="${path(s, 0)}" fill="none" stroke="${LINES[n]}" stroke-width="26" stroke-linejoin="round" stroke-linecap="round" opacity=".55"/>`;
    }
    const seen = new Set(), st = STATIONS.filter(s => !seen.has(s[0]) && seen.add(s[0]));
    return `<rect x="-60000" y="-60000" width="120000" height="120000" fill="#ffe9cf"/>
      ${Object.entries(GEO.gu).filter(([n]) => n !== '용산구').map(([, p]) => `<path d="${path(p)}" fill="#ffdfc0" stroke="#fff" stroke-width="22"/>`).join('')}
      <path d="${path(GEO.gu['용산구'])}" fill="#fff3c9" stroke="#fff" stroke-width="30" stroke-linejoin="round"/>
      ${dongs.map((p, i) => `<path d="${path(p)}" fill="${fills[i % 4]}" stroke="#fff" stroke-width="14" stroke-linejoin="round"/>`).join('')}
      <path d="${path(RIVER, 0)}" fill="none" stroke="#fff" stroke-width="990" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="${path(RIVER, 0)}" fill="none" stroke="#8ed4f5" stroke-width="930" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="${path(RIVER, 0)}" fill="none" stroke="#b5e5fa" stroke-width="150" stroke-dasharray="420 700" stroke-linejoin="round" stroke-linecap="round"/>
      <ellipse cx="${X(126.9583)}" cy="${Y(37.5172)}" rx="190" ry="85" fill="#9fdc94" stroke="#fff" stroke-width="14" transform="rotate(28 ${X(126.9583)} ${Y(37.5172)})"/>
      <ellipse cx="${X(126.9885)}" cy="${Y(37.5508)}" rx="640" ry="330" fill="#a9df97"/><path d="M${X(126.981)} ${Y(37.5490)}Q${X(126.9882)} ${Y(37.5580)} ${X(126.996)} ${Y(37.5490)}Z" fill="#7cc97a"/>
      <g transform="translate(${X(126.9882)} ${Y(37.5525)})"><path d="M-26 0-12-190h24L26 0Z" fill="#fff" stroke="#4b2430" stroke-width="10"/><rect x="-46" y="-250" width="92" height="66" rx="22" fill="#e8354a" stroke="#4b2430" stroke-width="10"/><path d="M0-250v-120" stroke="#4b2430" stroke-width="12"/></g>
      <path d="${path([[126.9775, 37.5345], [126.9835, 37.5335], [126.9875, 37.5290], [126.9870, 37.5240], [126.9820, 37.5215], [126.9775, 37.5250]])}" fill="#b8e6a6" stroke="#b8e6a6" stroke-width="120" stroke-linejoin="round"/>
      ${lines}
      ${[[126.9800, 37.5290, 1.3], [126.9835, 37.5310, 1], [126.9850, 37.5262, 1.2], [126.9815, 37.5262, .9], [126.9930, 37.5475, 1.1], [126.9835, 37.5495, 1], [126.9955, 37.5455, .9], [126.9622, 37.5465, 1], [126.9592, 37.5440, .8], [126.9762, 37.5160, .8], [126.9795, 37.5155, .7]].map(a => tree(...a)).join('')}
      <g transform="translate(${X(126.9790)} ${Y(37.5108)})"><path d="M-150 0h300q-30 70-90 70H-90q-60 0-60-70" fill="#fff" stroke="#4b2430" stroke-width="10"/><path d="M-90 0v-60H60l40 60Z" fill="#ffd84d" stroke="#4b2430" stroke-width="10"/></g>
      <pattern id="hatch" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h60v60H0Z" fill="#ffd84d"/><path d="M0 0h26v60H0Z" fill="#4b2430"/></pattern>
      ${ZONES.map(z => `<circle cx="${X(z.lng)}" cy="${Y(z.lat)}" r="${z.r * 900}" fill="url(#hatch)" fill-opacity=".28" stroke="#4b2430" stroke-width="10" stroke-dasharray="36 24"/>`).join('')}
      ${st.map(s => `<circle cx="${X(s[2])}" cy="${Y(s[1])}" r="38" fill="#fff" stroke="#4b2430" stroke-width="13"/>`).join('')}
      <g font-family="Jua,sans-serif" text-anchor="middle" fill="#4b2430">${st.map(s => `<text class="st" x="${X(s[2])}" y="${Y(s[1]) + 105}" font-size="70" stroke="#fff" stroke-width="16" paint-order="stroke">${s[0]}역</text>`).join('')}
      <text x="${X(127.0035)}" y="${Y(37.5135)}" font-size="150" fill="#2b7ba3" transform="rotate(-32 ${X(127.0035)} ${Y(37.5135)})">한강</text>
      <text x="${X(126.9826)}" y="${Y(37.5320)}" font-size="80" fill="#3b7d44">용산공원 일대</text>
      ${AREAS.filter(a => a.gu !== '용산구').map(a => `<text class="st" x="${X(a.lng)}" y="${Y(a.lat)}" font-size="80" fill="#8a5a3b" stroke="#fff" stroke-width="16" paint-order="stroke">${a.name}</text>`).join('')}
      ${ZONES.map(z => `<text class="st" x="${X(z.lng)}" y="${Y(z.lat) + 20}" font-size="58" stroke="#fff" stroke-width="16" paint-order="stroke">${z.short}</text>`).join('')}
      ${Object.entries(GEO.gu).filter(([n]) => n !== '용산구').map(([n, p]) => { const a = p.map(q => q[0]), b = p.map(q => q[1]); return [n, (Math.min(...a) + Math.max(...a)) / 2, (Math.min(...b) + Math.max(...b)) / 2]; }).map(([n, a, b]) => `<text x="${X(a)}" y="${Y(b)}" font-size="190" fill="#a8704a">${n}</text>`).join('')}</g>`;
  }
  const pinHTML = (p, on) => `<button aria-label="${esc(p.name)}" data-pin="${esc(p.id)}"><svg viewBox="0 0 32 40"><path d="M16 39C12 32 2 26 2 15a14 14 0 0 1 28 0c0 11-10 17-14 24Z" fill="${p.color}" stroke="#4b2430" stroke-width="2.4"/>${p.num ? '' : p.visited ? '<path d="m10 15 4.500 4.500L23 11" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>' : '<circle cx="16" cy="15" r="5" fill="#fff"/>'}</svg></button>${p.num ? `<b>${p.num}</b>` : ''}<span>${esc(p.name)}</span>`;

  function drawnMap(el, onPick, onMove) {
    el.classList.remove('real');
    el.innerHTML = `<svg aria-hidden="true">${art()}<path class="route" fill="none" stroke="#e8354a" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="pins"></div>`;
    const svg = el.querySelector('svg'), box = el.querySelector('.pins'), route = svg.querySelector('.route');
    let v = { x: 100, y: 0, s: .12 }, pins = [], line = [], active = null, W = el.clientWidth || 1, H = el.clientHeight || 1;
    const lim = () => { v.s = Math.min(1.1, Math.max(Math.min(W / 36000, H / 28000), v.s)); v.x = Math.max(-16000, Math.min(15000, v.x)); v.y = Math.max(-15000, Math.min(9000, v.y)); };
    let mvT, mvKey = ''; const moved_ = () => { const k = [v.x, v.y, v.s, W, H].join(); if (k === mvKey) return; mvKey = k; clearTimeout(mvT); mvT = setTimeout(() => onMove?.(), 350); };
    function draw() {
      lim();
      svg.setAttribute('viewBox', `${v.x - W / 2 / v.s} ${v.y - H / 2 / v.s} ${W / v.s} ${H / v.s}`);
      route.setAttribute('d', line.length > 1 ? 'M' + line.map(p => `${X(p.lng)} ${Y(p.lat)}`).join('L') : '');
      route.setAttribute('stroke-width', 5 / v.s); route.setAttribute('stroke-dasharray', `${1 / v.s} ${10 / v.s}`);
      svg.querySelectorAll('.st').forEach(t => { t.style.display = v.s > .13 ? '' : 'none'; });
      el.classList.toggle('far', v.s < .1);
      moved_();
      const boxes = [];
      for (const p of [...pins].sort((a, b) => (b.id === active) - (a.id === active))) {
        const x = (X(p.lng) - v.x) * v.s + W / 2, y = (Y(p.lat) - v.y) * v.s + H / 2, w = p.name.length * 7 + 6;
        p.el.style.transform = `translate(${x}px,${y}px)`;
        const b = [x - w, y, x + w, y + 18], hit = boxes.some(c => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]) || pins.some(o => { if (o === p) return false; const ox = (X(o.lng) - v.x) * v.s + W / 2, oy = (Y(o.lat) - v.y) * v.s + H / 2; return ox + 16 > b[0] && ox - 16 < b[2] && oy > b[1] && oy - 40 < b[3]; });
        p.el.classList.toggle('nolabel', hit); p.el.classList.toggle('on', p.id === active);
        if (!hit || p.id === active) boxes.push(b);
      }
    }
    const zoom = (f, px = W / 2, py = H / 2) => { const wx = v.x + (px - W / 2) / v.s, wy = v.y + (py - H / 2) / v.s; v.s *= f; lim(); v.x = wx - (px - W / 2) / v.s; v.y = wy - (py - H / 2) / v.s; draw(); };
    const ptr = new Map(); let moved = 0, gap = 0;
    el.onpointerdown = e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; gap = 0; };
    el.onpointermove = e => {
      const o = ptr.get(e.pointerId); if (!o) return;
      const dx = e.clientX - o[0], dy = e.clientY - o[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 8 && !el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
      if (ptr.size === 1) { v.x -= dx / v.s; v.y -= dy / v.s; draw(); }
      else { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = el.getBoundingClientRect(); if (gap) zoom(d / gap, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); gap = d; }
    };
    el.onpointerup = el.onpointercancel = e => { ptr.delete(e.pointerId); gap = 0; };
    el.onpointerleave = e => { if (!el.hasPointerCapture(e.pointerId)) ptr.delete(e.pointerId); };
    el.onwheel = e => { e.preventDefault(); const r = el.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * .0016), e.clientX - r.left, e.clientY - r.top); };
    el.onclick = e => { const b = e.target.closest('[data-pin]'); if (b && moved < 9) onPick(b.dataset.pin); };
    let want = null;
    const api = {
      set(list, path) { pins = list.map(p => ({ ...p })); line = path || []; box.innerHTML = ''; for (const p of pins) { p.el = document.createElement('div'); p.el.className = 'pin' + (p.small ? ' small' : ''); p.el.innerHTML = pinHTML(p); box.append(p.el); } draw(); },
      focus(id) { active = id; const p = pins.find(q => q.id === id); if (p) { v.x = X(p.lng); v.y = Y(p.lat); v.s = Math.max(v.s, .3); } draw(); },
      fit(list) {
        want = list; if (!list.length || W < 50 || H < 50) return;
        const xs = list.map(p => X(p.lng)), ys = list.map(p => Y(p.lat)), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
        v = { x: (a + b) / 2, y: (c + d) / 2, s: Math.min(.3, (W - 70) / (b - a + 1), Math.max(60, H - 150) / (d - c + 1)) }; v.y -= 10 / v.s; active = null; draw();
      },
      zoom: f => zoom(f), at: () => ({ ...v }), to(a) { want = null; v = { ...a }; draw(); },
      bounds: () => (W < 50 || H < 50 ? null : { w: 126.98 + (v.x - W / 2 / v.s) / 79300, e: 126.98 + (v.x + W / 2 / v.s) / 79300, n: 37.53 - (v.y - H / 2 / v.s) / 1e5, s: 37.53 - (v.y + H / 2 / v.s) / 1e5 }),
      destroy() { clearTimeout(mvT); ro.disconnect(); el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = el.onpointerleave = el.onwheel = el.onclick = null; el.innerHTML = ''; },
    };
    const ro = new ResizeObserver(() => { const small = W < 50 || H < 50; W = el.clientWidth || 1; H = el.clientHeight || 1; if (small && want) api.fit(want); else draw(); });
    ro.observe(el);
    return api;
  }

  /* ── 진짜 카카오맵 ── */
  let sdk;
  const loadKakao = key => sdk ||= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&libraries=services&autoload=false`;
    s.onload = () => (root.kakao?.maps ? root.kakao.maps.load(ok) : no(new Error('kakao')));
    s.onerror = () => no(new Error('kakao'));
    setTimeout(() => no(new Error('timeout')), 9000);
    document.head.append(s);
  });
  function kakaoMap(el, onPick, onMove) {
    const M = root.kakao.maps, LL = p => new M.LatLng(p.lat, p.lng);
    el.innerHTML = ''; el.classList.add('real');
    const map = new M.Map(el, { center: new M.LatLng(37.5326, 126.981), level: 6 });
    ZONES.forEach(z => new M.Circle({ map, center: LL(z), radius: z.r * 1000, strokeWeight: 2, strokeColor: '#4b2430', strokeStyle: 'dash', fillColor: '#ffd84d', fillOpacity: .35 }));
    let overs = [], line, want = null;
    // 핀 위에서 끌면 지도가 움직이고, 콕 누를 때만 열려요
    let down = [0, 0]; el.onpointerdown = e => { down = [e.clientX, e.clientY]; };
    el.onclick = e => { const b = e.target.closest('[data-pin]'); if (b && (!e.clientX || Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 9)) onPick(b.dataset.pin); };
    const api = {
      set(list, path) {
        overs.forEach(o => o.ov.setMap(null)); line?.setMap(null);
        overs = list.map(p => { const d = document.createElement('div'); d.className = 'pin' + (p.small ? ' small' : ''); d.style.position = 'relative'; d.innerHTML = pinHTML(p); const ov = new M.CustomOverlay({ position: LL(p), content: d, xAnchor: 0, yAnchor: 0, clickable: false }); ov.setMap(map); return { p, d, ov }; });
        if (path?.length > 1) { line = new M.Polyline({ path: path.map(LL), strokeWeight: 5, strokeColor: '#e8354a', strokeStyle: 'shortdot' }); line.setMap(map); }
        tidy();
      },
      focus(id) { for (const o of overs) { const on = o.p.id === id; o.d.classList.toggle('on', on); o.ov.setZIndex(on ? 5 : 1); if (on) { if (map.getLevel() > 4) map.setLevel(4); map.panTo(LL(o.p)); } } tidy(); },
      fit(list) { want = list; if (!list.length || el.clientHeight < 50) return; const b = new M.LatLngBounds(); list.forEach(p => b.extend(LL(p))); el.clientHeight < 420 ? map.setBounds(b, 70, 20, 40, 20) : map.setBounds(b, 90, 50, 80, 50); },
      zoom: f => map.setLevel(map.getLevel() + (f > 1 ? -1 : 1)),
      destroy() { clearTimeout(mvT); onMove = null; ro.disconnect(); el.onclick = el.onpointerdown = null; el.innerHTML = ''; },
      at: () => ({ c: map.getCenter(), l: map.getLevel() }), to(a) { want = null; map.setLevel(a.l); map.setCenter(a.c); },
      bounds() { if (el.clientHeight < 50) return null; const b = map.getBounds(), a = b.getSouthWest(), c = b.getNorthEast(); return { s: a.getLat(), w: a.getLng(), n: c.getLat(), e: c.getLng() }; },
    };
    // 이름표가 겹치면 중요한 것만 남겨요
    let tidyJob; const tidy = () => { cancelAnimationFrame(tidyJob); tidyJob = requestAnimationFrame(() => {
      const boxes = [], rank = o => (o.d.classList.contains('on') ? 0 : o.p.num ? 1 : o.p.small ? 3 : 2);
      overs.forEach(o => o.d.classList.remove('nolabel'));
      const all = overs.map(o => ({ o, r: o.d.querySelector('span').getBoundingClientRect() })).sort((a, b) => rank(a.o) - rank(b.o));
      for (const { r } of all) if (!r.width) return;
      for (const { o, r } of all) { const hit = boxes.some(c => r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top); o.d.classList.toggle('nolabel', hit); if (!hit) boxes.push(r); }
    }); };
    let mvT; M.event.addListener(map, 'idle', () => { tidy(); clearTimeout(mvT); mvT = setTimeout(() => el.isConnected && onMove?.(), 350); });
    let was = el.clientHeight; const ro = new ResizeObserver(() => { map.relayout(); if (was < 50 && want) api.fit(want); was = el.clientHeight; }); ro.observe(el);
    return api;
  }
  // 카카오맵 가게 검색. {code:'CE7'} 또는 {q:'이태원 카페'}. where 는 {lat,lng,radius} 나 {s,w,n,e}
  function kakaoSearch({ code, q }, where, max = 1) {
    const M = root.kakao.maps, ps = new M.services.Places();
    return new Promise((ok, no) => {
      const all = [], row = d => ({ id: 'k:' + d.id, name: d.place_name, lat: +d.y, lng: +d.x, addr: d.road_address_name || d.address_name, path: d.category_name, sub: d.category_name.split(' > ').pop(), url: d.place_url.replace(/^http:/, 'https:'), kakao: true, small: 1 }); let pages = 0;
      const cb = (data, st, pg) => {
        if (st === M.services.Status.OK) { all.push(...data); if (++pages < max && pg?.hasNextPage) return pg.nextPage(); }
        else if (st !== M.services.Status.ZERO_RESULT && !all.length) return no(new Error('search'));
        ok(all.map(row));
      };
      const o = !where ? {} : where.n ? { bounds: new M.LatLngBounds(new M.LatLng(where.s, where.w), new M.LatLng(where.n, where.e)) } : { location: new M.LatLng(where.lat, where.lng), radius: where.radius || 1200, sort: M.services.SortBy.ACCURACY };
      code ? ps.categorySearch(code, cb, o) : ps.keywordSearch(q, cb, o);
    });
  }

  // 화면을 네 칸으로 나눠 찾아서 가게가 한쪽에 몰리지 않게 해요
  const memo = new Map();
  async function browse(what, b) {
    const key = JSON.stringify(what) + [b.s, b.w, b.n, b.e].map(x => x.toFixed(3));
    if (memo.has(key)) return memo.get(key);
    const y = (b.s + b.n) / 2, x = (b.w + b.e) / 2, wide = what.length === 1;
    const boxes = wide ? [{ ...b, n: y, e: x }, { ...b, n: y, w: x }, { ...b, s: y, e: x }, { ...b, s: y, w: x }] : [b];
    const res = await Promise.allSettled(what.flatMap(w => boxes.map(z => kakaoSearch(w, z).then(l => l.map(p => ({ ...p, from: w.as }))))));
    if (res.every(z => z.status === 'rejected')) throw new Error('search');
    const list = [...new Map(res.flatMap(z => z.value || []).map(p => [p.id, p])).values()];
    if (res.every(z => z.status === 'fulfilled')) { memo.set(key, list); if (memo.size > 60) memo.delete(memo.keys().next().value); }
    return list;
  }

  // 집을 등에 지고 다니는 달팽이 "혼달이"
  function snail(w = {}) {
    return `<svg class="snail" viewBox="0 0 120 100" aria-hidden="true"><ellipse cx="60" cy="92" rx="46" ry="5" fill="#4b243022"/>
    <path d="M12 90c-6 0-6-10 4-11h52c10 0 12-8 12-18V46c0-9 7-15 15-15s15 6 15 15c0 26-10 44-34 44Z" fill="#ffd9a0" stroke="#4b2430" stroke-width="3"/>
    <path d="M88 33 85 17m16 16 5-15" stroke="#4b2430" stroke-width="3" stroke-linecap="round"/><circle cx="85" cy="15" r="4" fill="#4b2430"/><circle cx="107" cy="16" r="4" fill="#4b2430"/>
    <circle cx="91" cy="46" r="2.600" fill="#4b2430"/><circle cx="104" cy="46" r="2.600" fill="#4b2430"/><path d="M94 52q3.500 3.500 7 0" fill="none" stroke="#4b2430" stroke-width="2.400" stroke-linecap="round"/><circle cx="87" cy="52" r="3.500" fill="#ff9aa8"/><circle cx="108" cy="52" r="3.500" fill="#ff9aa8"/>
    <path d="M14 82V54L44 28l30 26v28Z" fill="#fff" stroke="#4b2430" stroke-width="3" stroke-linejoin="round"/><path d="M6 58 44 24l38 34" fill="none" stroke="#4b2430" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/><path d="M6 58 44 24l38 34" fill="none" stroke="#e8354a" stroke-width="7.500" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M44 66a5 5 0 1 1 5 5 10 10 0 1 1 8-11" fill="none" stroke="#ff8a3d" stroke-width="4" stroke-linecap="round"/>
    ${w.scarf ? '<path d="M79 60h32v10H79Z" fill="#e8354a" stroke="#4b2430" stroke-width="3" stroke-linejoin="round"/><path d="M84 69h11v17H84Z" fill="#e8354a" stroke="#4b2430" stroke-width="3"/>' : ''}
    ${w.hat ? '<path d="M80 38c0-24 32-24 32 0Z" fill="#8ed4f5" stroke="#4b2430" stroke-width="3"/><rect x="77" y="34" width="38" height="8" rx="4" fill="#fff" stroke="#4b2430" stroke-width="3"/><circle cx="96" cy="17" r="5" fill="#fff" stroke="#4b2430" stroke-width="3"/>' : ''}
    ${w.cap ? '<path d="M80 37c0-20 30-20 30 0h9" fill="#ffd84d" stroke="#4b2430" stroke-width="3" stroke-linejoin="round"/>' : ''}
    ${w.umbrella ? '<path d="M114 72V8" stroke="#4b2430" stroke-width="3"/><path d="M70 14C78-6 112-8 119 14Z" fill="#ffd84d" stroke="#4b2430" stroke-width="3" stroke-linejoin="round"/>' : ''}</svg>`;
  }
  root.HMap = { esc, snail, drawnMap, kakaoMap, loadKakao, kakaoSearch, browse };
})(globalThis);
