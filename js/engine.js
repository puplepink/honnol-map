// 추천, 코스 짜기, 날씨 옷차림, 검색 문장 이해. 화면과 상관없는 계산만 있어요.
(function (root) {
  const { AREAS, PLACES, EATS, ZONES, FLEX, COURSES } = root;
  const byId = id => PLACES.find(p => p.id === id) || EATS.find(p => p.id === id);
  // 이 장소가 재개발이나 공사 구역 안인지
  const zoneOf = p => ZONES.find(z => z.id === p.zone) || ZONES.find(z => km(z, p) <= z.r);
  const blocked = p => !!zoneOf(p)?.block;
  const km = (a, b) => {
    const dy = (a.lat - b.lat) * 111, dx = (a.lng - b.lng) * 88;
    return Math.sqrt(dx * dx + dy * dy);
  };
  const walkMins = (a, b) => Math.max(5, Math.ceil(km(a, b) * 1.35 / 4 * 60 / 5) * 5);
  // 걸어서 25분이 넘으면 대중교통으로 (기다리는 시간 포함한 어림값)
  const trip = (a, b) => { const w = walkMins(a, b); return w <= 25 ? { mins: w, by: 'walk' } : { mins: Math.ceil((14 + km(a, b) * 3.2) / 5) * 5, by: 'bus' }; };
  const areaOf = p => AREAS.reduce((m, a) => (km(a, p) < km(m, p) ? a : m));
  const parseDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const clock = t => `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  const isMinor = pf => pf?.age === '10대';

  // 별점 준 장소의 태그 → 취향 점수 (-1 ~ 1 근처)
  function taste(visits) {
    const sum = {}, n = {};
    for (const v of Object.values(visits || {})) for (const t of v.tags || []) {
      sum[t] = (sum[t] || 0) + ((v.stars || 3) - 2.5) / 2.5;
      n[t] = (n[t] || 0) + 1;
    }
    const out = {};
    for (const t in sum) out[t] = sum[t] / (n[t] + 1) * Math.min(2, 1 + n[t] * .2);
    return out;
  }

  function badWeather(w) {
    if (!w) return '';
    if (w.rain) return w.snow ? '눈이 와서' : '비가 와서';
    if (w.feels <= -5) return '너무 추워서';
    if (w.feels >= 32) return '너무 더워서';
    return '';
  }

  function score(p, o) {
    const likes = o.profile?.likes || [], wants = o.wants || [], tt = taste(o.visits), why = [];
    let s = 0;
    const w = p.tags.filter(t => wants.includes(t)), l = p.tags.filter(t => likes.includes(t));
    if (w.length) { s += 5 + w.length; why.push(`오늘 ${w[0]} 원한다고 해서`); }
    if (l.length) { s += 2 + l.length; if (!w.length) why.push(`${l[0]} 좋아한다고 해서`); }
    const top = p.tags.filter(t => tt[t] > .3).sort((a, b) => tt[b] - tt[a])[0];
    s += p.tags.reduce((a, t) => a + (tt[t] || 0), 0) * 1.5;
    if (top) {
      const ref = Object.values(o.visits).filter(v => v.stars >= 4 && (v.tags || []).includes(top)).sort((a, b) => b.stars - a.stars)[0];
      if (ref && ref.name !== p.name) why.push(`${ref.name}에 별 ${ref.stars}점 줘서`);
    }
    const seen = o.visits?.[p.id];
    if (seen) s -= seen.stars >= 4 ? 3 : 7;
    const bad = badWeather(o.weather);
    if (o.move === 'in') s += p.indoor ? 4 : -8;
    if (o.move === 'walk') { s += p.indoor ? -2 : 4; if (!p.indoor && !w.length) why.unshift('걷고 싶다고 해서'); }
    if (bad) { s += p.indoor ? 3 : (o.weather.rain ? -9 : -5); if (p.indoor) why.push(`${bad} 실내로`); }
    if (!why.length) why.push(seen ? '다시 가도 좋을 곳' : '아직 안 가본 곳이라');
    return { s, why: why.slice(0, 2) };
  }

  const recommend = (o, n = 6) => PLACES.filter(p => !(o.visits || {})[p.id] && !blocked(p) && (o.far || !AREAS.find(a => a.id === p.area).out))
    .map(p => ({ p, ...score(p, o) })).sort((a, b) => b.s - a.s).slice(0, n);

  const activeEvents = (events, date) => (events || []).filter(e => (!e.start || e.start <= date) && e.end >= date);

  function rng(seed) { let x = seed || 1; return () => ((x = (x * 48271) % 2147483647) / 2147483647); }

  /* 먹을 곳 후보: 가까운 순서에 취향을 조금 섞어요 */
  function eatsNear(use, pos, o, at) {
    const day = o.date ? parseDate(o.date).getDay() : -1;
    return EATS.filter(e => e.use === use && !blocked(e) && km(e, pos) <= 1.3 && !(e.closed || []).includes(day) && (at == null || !e.open || (at >= e.open[0] * 60 && at + 40 <= e.open[1] * 60)))
      .map(e => { const v = o.visits?.[e.id]; return { e, d: km(e, pos) + (v ? (v.stars >= 4 ? .1 : 1) : 0) }; }).sort((a, b) => a.d - b.d).map(x => x.e);
  }
  // 코스 안의 가게를 바꿔요. 앞뒤 일정 시간은 그대로 두고 그 칸만 맞춰요. 시간이 안 되면 null.
  function swap(course, i, e) {
    const s = course.stops[i], prev = course.stops[i - 1], next = course.stops[i + 1];
    const m1 = prev ? trip(prev, e) : { mins: 0, by: 'walk' }, m2 = next && trip(e, next);
    const at = prev ? prev.end + m1.mins : s.at, dur = s.dur || s.end - s.at, end = Math.min(at + dur, next ? next.at - m2.mins : course.end);
    if (end - at < 30) return null;
    const stops = [...course.stops];
    stops[i] = { ...s, id: e.id, name: e.name, lat: e.lat, lng: e.lng, area: areaOf(e).id, desc: e.desc, kind: e.kind, url: e.url, q: null, at, end, dur, move: m1.mins, by: m1.by, eat: true };
    if (next) stops[i + 1] = { ...next, move: m2.mins, by: m2.by };
    return { ...course, stops, end: stops[stops.length - 1].end };
  }

  const REACH = { near: 1.6, mid: 4, far: 99 }, PULL = { near: 5, mid: 2.5, far: 4 };
  /* o: {range:'near'|'mid'|'far', dest, date,start,end,move,wants,weather,profile,visits,events,near,area,seed} (start/end 는 분) */
  function buildCourse(o) {
    const rand = rng(o.seed || 7), minor = isMinor(o.profile), day = parseDate(o.date).getDay();
    const likes = new Set([...(o.wants || []), ...(o.profile?.likes || [])]);
    const wants = new Set(o.wants || []);
    if (minor) { likes.delete('혼술'); wants.delete('혼술'); }
    const evs = activeEvents(o.events, o.date).filter(e => e.lat && e.lng).map(e => ({
      id: 'e:' + e.id, name: e.title, area: areaOf(e).id, cat: 'popup', lat: e.lat, lng: e.lng, tags: e.tags || [], event: e,
      indoor: e.indoor === false ? 0 : 1, mins: e.mins || 60, open: e.open || [11, 20], closed: e.closed, desc: e.note || e.place, venue: e.venue,
    }));
    const pool = [...PLACES.filter(p => !blocked(p) && (!p.ticket || wants.has('공연'))), ...evs].map(p => {
      const r = score(p, o);
      if (p.event) { if (p.tags.some(t => likes.has(t))) r.s += 2; else r.s -= 2; if (parseDate(p.event.end) - parseDate(o.date) < 30 * 864e5) r.why.unshift(`${Number(p.event.end.slice(5, 7))}월 ${Number(p.event.end.slice(8))}일까지만 해서`); r.why.length = Math.min(2, r.why.length); }
      return { p, s: r.s + rand() * 2.5, why: r.why };
    }).filter(c => !(c.p.closed || []).includes(day));
    const fits = (p, t, m) => (!p.whole || t + p.mins <= o.end) && t >= p.open[0] * 60 && t + Math.min(m, 30) <= p.open[1] * 60;

    let area = AREAS.find(a => a.id === o.area);
    const range = o.range || 'mid', roam = range === 'far', long = o.end - o.start >= 240;
    const best3 = (list, pen) => list.map(a => {
      const top = pool.filter(c => c.p.area === a.id && c.p.open[0] * 60 < o.end && c.p.open[1] * 60 > o.start).sort((x, y) => y.s - x.s).slice(0, 3);
      return { a, v: top.reduce((s, c) => s + c.s, 0) - pen(a) + rand() * 3 };
    }).sort((x, y) => y.v - x.v)[0]?.a;
    const fromHome = a => (o.near ? km(a, o.near) * (roam ? .3 : 2.5) : 0);
    if (!area) area = best3(AREAS.filter(a => o.near || !a.out || (roam && !long)), fromHome);
    // 멀리 가는 날: 중간에 다른 동네로 한 번 크게 이동해요
    const dest = roam && long ? AREAS.find(a => a.id === o.dest && a.id !== area.id) || best3(AREAS.filter(a => km(a, area) >= 3), () => 0) : null;
    const hopAt = o.start + (o.end - o.start) * .42;
    let base = area, hopped = !dest;

    const stops = [], used = new Set(), did = {};
    let t = o.start, cur = area;
    const push = (p, mins, why, flex) => {
      const go = !stops.length ? { mins: 0, by: 'walk' } : flex && !p.eat ? { mins: 5, by: 'walk' } : trip(cur, p), move = go.mins;
      let at = t + move;
      if (at < p.open[0] * 60) at = p.open[0] * 60;
      const m = Math.min(mins, o.end - at, p.open[1] * 60 - at);
      if (m < 20) return false;
      stops.push({ id: p.id, name: p.name, cat: p.cat, lat: p.lat, lng: p.lng, area: p.area, desc: p.desc, tags: p.tags, indoor: p.indoor, event: p.event, flex, q: p.q, eat: p.eat, kind: p.kind, at, end: at + m, dur: mins, move, by: go.by, why });
      t = at + m; cur = p; if (p.id) used.add(p.id); if (p.venue) used.add(p.venue);
      return true;
    };
    const flex = (k, why) => {
      if (did[k]) return false;
      const f = FLEX[k], a = areaOf(cur);
      did[k] = 1;
      const use = { meal: 'meal', cafe: 'cafe', book: 'cafe', bar: 'bar' }[k];
      const e = use && eatsNear(use, cur, o, t + 5).filter(x => !used.has(x.id)).slice(0, 4).sort(() => rand() - .5)[0];
      if (e && push({ ...e, open: e.open || f.open, eat: true }, f.mins, [why], k)) return true;
      return push({ ...f, id: null, lat: cur.lat, lng: cur.lng, area: a.id, name: f.name, q: `${a.name} ${f.q}`, indoor: 1 }, f.mins, [why], k);
    };
    const meal = (key, why) => { did.meal = 0; did[key] = 1; return flex('meal', why); };
    const lastIsRest = () => ['meal', 'cafe', 'book', 'bar'].includes(stops[stops.length - 1]?.flex);

    for (let i = 0; i < 24 && t < o.end - 25; i++) {
      if (!hopped && t >= hopAt && stops.length) { hopped = true; base = dest; }
      const hopping = base === dest && dest && areaOf(cur).id !== dest.id && km(cur, dest) > 1.6;
      const next = t + 5;
      if (!hopping) {
      if (!did.lunch && next >= 680 && next <= 840 && o.end - t >= 60 && (stops.length || next >= 700) && meal('lunch', '점심시간이라')) continue;
      if (!did.dinner && next >= 1050 && next <= 1200 && o.end - t >= 60 && !(did.lunch && lastIsRest()) && meal('dinner', '저녁 먹을 시간이라')) continue;
      if (!minor && likes.has('혼술') && next >= 1170 && !did.bar && flex('bar', '혼술 좋아한다고 해서')) continue;
      const acts = stops.filter(s => !s.flex).length;
      if (acts >= 1 && !lastIsRest()) {
        if (likes.has('책') && !did.book && flex('book', '책 읽는 시간 좋아해서')) { did.cafe = 1; continue; }
        if ((wants.has('카페') || acts >= 2) && !did.cafe && !did.book && flex('cafe', likes.has('카페') ? '카페 좋아한다고 해서' : '다리 쉴 시간이라')) continue;
      }
      if (acts >= 1 && likes.has('뷰티') && !did.daiso && fits(FLEX.daiso, next, 35) && flex('daiso', '뷰티 좋아한다고 해서')) continue;
      if (acts >= 1 && likes.has('키링') && !did.keyring && fits(FLEX.keyring, next, 40) && flex('keyring', '키링 좋아한다고 해서')) continue;
      }
      const best = pool.filter(c => !used.has(c.p.id) && km(base, c.p) <= (roam ? REACH.near : REACH[range]) && !(c.p.venue && used.has(c.p.venue) && c.p.venue === stops[stops.length - 1]?.id)).map(c => {
        const mv = stops.length ? trip(cur, c.p).mins : 0, at = Math.max(t + mv, c.p.open[0] * 60);
        let v = c.s - (stops.length && !hopping ? km(cur, c.p) * PULL[range] : km(base, c.p) * 7) - (at - t - mv) / 15;
        if (!c.p.indoor && at >= 1200) v -= 6;
        const m = c.p.indoor || !badWeather(o.weather) ? c.p.mins : Math.min(30, c.p.mins);
        return { c, v, at, m };
      }).filter(x => fits(x.c.p, x.at, x.m) && x.at <= o.end - 25 && x.at - t <= 90).sort((a, b) => b.v - a.v)[0];
      if (best && push(best.c.p, best.m, best.c.why)) continue;
      if (hopping) { base = area; continue; } // 멀리 가기엔 시간이 모자라면 있던 동네에서 더 놀아요
      if (!did.cafe && flex('cafe', '천천히 마무리하려고')) continue;
      break;
    }
    const last = stops.length ? areaOf(stops[stops.length - 1]) : area;
    return { title: dest && last.id === dest.id ? `${area.name}에서 ${dest.name}까지` : `${area.name}에서 혼자 놀기`, area: area.id, date: o.date, start: o.start, end: stops.length ? stops[stops.length - 1].end : o.start, stops };
  }

  function presetCourse(c, date, visits) {
    const used = new Set();
    let t = c.start * 60, cur = null;
    const stops = c.stops.map((id, i) => {
      let p;
      if (id.startsWith('f:')) {
        const f = FLEX[id.slice(2)], base = cur || byId(c.stops.find(s => !s.startsWith('f:')));
        const use = { meal: 'meal', cafe: 'cafe', book: 'cafe', bar: 'bar' }[id.slice(2)], e = use && eatsNear(use, base, { date, visits }, t).find(x => !used.has(x.id));
        if (e) used.add(e.id);
        p = e ? { ...e, flex: id.slice(2), mins: f.mins, eat: true } : { ...f, id: null, flex: id.slice(2), lat: base.lat, lng: base.lng, area: base.area, q: `${areaOf(base).name} ${f.q}`, indoor: 1 };
      } else p = byId(id);
      const go = !i ? { mins: 0, by: 'walk' } : p.flex && !p.eat ? { mins: 5, by: 'walk' } : trip(cur, p), move = go.mins, at = t + move;
      t = at + p.mins; cur = p;
      return { ...p, at, end: t, dur: p.mins, move, by: go.by, why: [] };
    });
    return { title: c.title, date, start: c.start * 60, end: t, stops };
  }

  /* ── 날씨와 옷차림 ── */
  const MONTH_FEEL = [-3, 0, 6, 13, 18, 24, 27, 28, 22, 15, 7, -1];
  const guessWeather = date => ({ temp: MONTH_FEEL[parseDate(date).getMonth()], feels: MONTH_FEEL[parseDate(date).getMonth()], rain: false, snow: false, wind: 2, src: 'guess' });

  function sumWeather(j, date, start, end) {
    const h = j.hourly, idx = h.time.map((t, i) => [t, i]).filter(([t]) => t.startsWith(date) && +t.slice(11, 13) >= Math.floor(start / 60) && +t.slice(11, 13) <= Math.ceil(end / 60)).map(x => x[1]);
    if (!idx.length) return null;
    const g = k => idx.map(i => h[k][i]).filter(v => v != null), avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    if (!g('temperature_2m').length) return null;
    const feels = g('apparent_temperature'), pop = Math.max(0, ...g('precipitation_probability')), mm = g('precipitation').reduce((a, b) => a + b, 0);
    const code = g('weather_code'), rain = pop >= 50 || mm >= .5;
    return { temp: Math.round(avg(g('temperature_2m'))), feels: Math.round(avg(feels)), min: Math.round(Math.min(...feels)), max: Math.round(Math.max(...feels)), pop, rain, snow: rain && code.some(c => (c >= 71 && c <= 77) || c === 85 || c === 86), wind: Math.round(Math.max(...g('wind_speed_10m'))), cloudy: avg(code) >= 2, src: 'live' };
  }

  function outfit(w, o = {}) {
    const f = w.feels, L = [
      [28, '반팔이나 민소매', '린넨 바지나 반바지', '없어도 돼요. 실내 냉방용 얇은 셔츠 하나', '샌들이나 가벼운 운동화', '하늘색 + 흰색'],
      [23, '반팔 티셔츠', '면바지나 롱스커트', '얇은 셔츠', '캔버스 운동화', '레몬색 + 데님'],
      [18, '얇은 긴팔이나 셔츠', '청바지', '얇은 가디건', '운동화', '민트 + 아이보리'],
      [12, '맨투맨이나 니트', '청바지나 두꺼운 스커트에 스타킹', '트렌치코트나 자켓', '로퍼나 운동화', '베이지 + 버건디'],
      [6, '도톰한 니트', '기모 바지', '울 코트나 경량패딩', '앵클부츠', '초코 + 크림'],
      [0, '히트텍 위에 니트', '기모 바지', '두꺼운 코트나 숏패딩', '털 안감 부츠', '크림 + 딸기우유색'],
      [-99, '히트텍 위에 두꺼운 니트', '기모 바지 안에 내의', '롱패딩', '털부츠', '검정 패딩 + 빨간 목도리'],
    ].find(r => f >= r[0]);
    const extra = [], wear = {};
    if (f < 6) { extra.push('목도리', '장갑'); wear.scarf = 1; }
    if (f < 0) { extra.push('귀마개나 비니', '핫팩'); wear.hat = 1; }
    if (f >= 25 && !w.rain) { extra.push('선크림', '모자', '물'); wear.cap = 1; }
    if (w.rain) { extra.push(w.snow ? '미끄럼 덜한 신발' : '우산', w.snow ? '우산' : '젖어도 되는 신발'); wear.umbrella = 1; }
    if (w.wind >= 8 && !w.rain) extra.push('바람막이');
    if (w.max - w.min >= 7) extra.push('벗고 입기 쉬운 겉옷');
    if ((o.wants || []).includes('책') || (o.likes || []).includes('책')) extra.push('책 한 권');
    extra.push('보조배터리');
    return { top: L[1], bottom: L[2], outer: L[3], shoes: o.move === 'walk' ? '많이 걸으니까 발 편한 운동화' : L[4], color: L[5], extra: [...new Set(extra)], wear };
  }

  /* ── 검색 문장 이해 ── */
  const WORDS = {
    전시: ['전시', '미술관', '박물관', '갤러리'], 책: ['책', '독서', '서점', '도서관', '북카페'], 카페: ['카페', '커피', '디저트', '케이크', '빵'],
    산책: ['산책', '걷', '공원', '한강', '길목', '골목'], 사진: ['사진', '예쁜', '이쁜', '감성', '분위기', '노을', '야경'], 맛집: ['맛집', '밥', '식당', '음식', '먹', '점심', '저녁밥'],
    오타쿠: ['오타쿠', '덕질', '덕후', '애니', '피규어', '굿즈', '만화', '게임', '가챠'], 키링: ['키링', '소품'], 쇼핑: ['쇼핑', '옷', '편집숍', '백화점'], 뷰티: ['화장품', '뷰티', '다이소', '올리브영', '향수'],
    팝업: ['팝업'], 공연: ['공연', '뮤지컬', '콘서트', '연극'], 음악: ['음악', 'lp', '레코드', '바이닐'], 영화: ['영화', '혼영', 'cgv'], 빈티지: ['빈티지', '레트로', '앤틱', '골동품'], 혼술: ['혼술', '술', '와인', '칵테일', '위스키', '시음'],
  };
  function parse(text) {
    const q = text.toLowerCase().trim(), r = { text, wants: [], move: 'any', area: null, home: false, course: false, start: null, end: null };
    for (const t in WORDS) if (WORDS[t].some(w => q.includes(w)) || (t === '혼술' && /(^|\s)바(\s|$)/.test(q))) r.wants.push(t);
    const at = AREAS.map(a => ({ id: a.id, i: Math.min(...a.words.map(w => q.indexOf(w)).filter(i => i >= 0)) })).filter(x => x.i < 1e9).sort((a, b) => a.i - b.i);
    r.area = at[0]?.id || null; r.dest = at[1]?.id || null;
    r.range = r.dest || /멀리|원정|서울\s*(전체|어디)/.test(q) ? 'far' : /근처만|가까운|동네에서만|멀리\s*(안|말)/.test(q) ? 'near' : null;
    if (!r.dest && r.area && /까지/.test(q) && AREAS.find(a => a.id === r.area).out && !/시\s*(반)?\s*까지/.test(q)) { r.dest = r.area; r.area = null; r.range = 'far'; }
    r.home = /(우리|울|내)\s*(집|동네)|집\s*(근처|앞|주변)/.test(q);
    if (/실내|안\s*걷|비\s*오|비오/.test(q)) r.move = 'in';
    else if (/걷고|걷기|걸으|산책|야외/.test(q)) r.move = 'walk';
    const pick = (ap, h, half, after) => {
      h = +h; if (h > 24) return null;
      if (/오후|저녁|밤/.test(ap || '')) { if (h < 12) h += 12; } else if (!/오전|아침/.test(ap || '') && h < 9) h += 12;
      let m = h * 60 + (half ? 30 : 0); if (after != null && m <= after && m + 720 <= 1440) m += 720; return m;
    };
    const ts = [...q.matchAll(/(오전|아침|오후|저녁|밤|낮)?\s*(\d{1,2})\s*시(?!간)\s*(반)?/g)];
    if (ts[0]) r.start = pick(ts[0][1], ts[0][2], ts[0][3]);
    if (ts[1]) r.end = pick(ts[1][1], ts[1][2], ts[1][3], r.start);
    const dur = q.match(/(\d{1,2})\s*시간/);
    if (/하루\s*종일|온종일|종일/.test(q)) { r.start ??= 660; r.end ??= 1260; r.allDay = true; }
    else if (/오후/.test(q) && !ts[0]) { r.start = 780; r.end = 1080; }
    else if (/저녁|밤/.test(q) && !ts[0]) { r.start = 1080; r.end = 1320; }
    if (dur) { r.start ??= 780; r.end = Math.min(1440, r.start + dur[1] * 60); }
    if (r.start != null && r.end == null && ts[0]) r.end = Math.min(1440, r.start + 300);
    if (r.end != null && r.end <= r.start) r.end = Math.min(1440, r.start + 240);
    if (/내일/.test(q)) r.day = 1; else if (/모레/.test(q)) r.day = 2;
    r.course = r.start != null || /코스|일정|짜\s*줘|짜줘|놀\s*(곳|거|데)|뭐\s*하|심심|아이디어/.test(q);
    return r;
  }
  function find(text, r = parse(text)) {
    const words = text.toLowerCase().split(/\s+/).filter(w => w.length > 1);
    return [...PLACES, ...EATS].filter(p => !blocked(p) || p.name.replace(/\s/g, '').includes(text.replace(/\s/g, ''))).map(p => {
      let s = p.tags.filter(t => r.wants.includes(t)).length * 3;
      if (p.name.toLowerCase().replace(/\s/g, '').includes(text.toLowerCase().replace(/\s/g, ''))) s += 20;
      s += words.filter(w => p.name.toLowerCase().includes(w)).length * 4;
      if (AREAS.find(a => a.id === p.area).out && !r.area && s < 20) s = 0;
      s += words.filter(w => p.kind?.includes(w)).length * 6;
      if (r.wants.length && r.area && p.area !== r.area) s = 0;
      if (!r.wants.length && r.area && p.area === r.area) s += 3;
      if (r.move === 'in' && !p.indoor) s = 0;
      if (r.wants[0] === '카페' && p.cat === 'cafe') s += 3;
      return { p, s };
    }).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 12).map(x => x.p);
  }

  root.Engine = { byId, km, walkMins, trip, zoneOf, blocked, eatsNear, swap, areaOf, parseDate, ymd, clock, isMinor, taste, score, recommend, activeEvents, buildCourse, presetCourse, guessWeather, sumWeather, outfit, badWeather, parse, find };
})(globalThis);
