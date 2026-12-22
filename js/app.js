// 화면. 사용자가 입력한 건 전부 이 기기 브라우저에만 저장돼요.
{
  const { esc, snail } = HMap, E = Engine, $ = s => document.querySelector(s);
  const KEY = 'honnol.v1', LIKES = TAGS;
  let S = { profile: null, visits: {}, courses: [] };
  try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('이 브라우저에서는 저장이 안 돼요'); } };
  let events = [], buzz = [], checked = '', trends = { places: {} };
  let map, kakaoOn = false, tab = 'map', cat = null, found = null, course = null, detail = null, listed = [], here = null, wx = null, wxDate = '', fitNext = true;
  const now = new Date(), today = E.ymd(now);
  const addDay = n => { const d = E.parseDate(today); d.setDate(d.getDate() + n); return E.ymd(d); };
  const roundNow = Math.min(1200, Math.max(600, Math.ceil((now.getHours() * 60 + now.getMinutes()) / 30) * 30));
  let plan = { date: now.getHours() >= 20 ? addDay(1) : today, start: now.getHours() >= 20 ? 720 : roundNow, end: 0, move: 'any', wants: [], area: '', range: 'mid', dest: '', manual: null };
  plan.end = Math.min(1380, plan.start + 360);

  const ICON = {
    food: '<path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 21V3c-3 1-4 5-4 9h4"/>', cafe: '<path d="M4 9h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4ZM16 10h2a2.500 2.500 0 0 1 0 5h-2M8 3v3m4-3v3"/>',
    bar: '<path d="M5 4h14l-7 8ZM12 12v8m-4 0h8"/>', shop: '<path d="M5 8h14l1 12H4ZM9 8a3 3 0 0 1 6 0"/>', show: '<path d="M4 5h16v12H4Zm0 9 5-4 4 3 3-2 4 3M12 17v4"/>',
    otaku: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200-5.600-3-5.600 3 1.200-6.200L3 9.500l6.300-.8Z"/>', walk: '<path d="M12 21v-8m0 3-3-2m3-1a5 5 0 1 0-4-8 4 4 0 0 0 0 8Z"/>', popup: '<path d="M4 9h16l-2-5H6Zm1 0v11h14V9M10 20v-6h4v6"/>',
  };
  const color = c => CATS[c]?.color || '#e8354a';
  const icon = c => `<div class="dot" style="--c:${color(c)}"><svg viewBox="0 0 24 24">${ICON[c] || ICON.shop}</svg></div>`;
  const kmap = q => 'https://map.kakao.com/link/search/' + encodeURIComponent(q);
  const out = (href, t) => `<a href="${esc(/^https:\/\//.test(href) ? href : '#map')}" target="_blank" rel="noopener">${esc(t)}</a>`;
  const md = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`, wd = d => '일월화수목금토'[E.parseDate(d).getDay()];
  const mapName = p => p.q || p.name.replace(/\s*\(.*\)/, '').replace(/ 골목.*$| 오르막.*$/, m => (m.includes('오르막') ? ' 카페' : ''));
  let tm; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => e.classList.remove('on'), 2400); }
  const ctx = (x = {}) => ({ profile: S.profile, visits: S.visits, events, weather: wx, ...x });
  const homeArea = () => AREAS.find(a => a.id === S.profile?.home);

  /* ── 내 위치와 동네 고르기 ── */
  const inSeoul = p => AREAS.some(a => E.km(a, p) < 6);
  const spot = () => (here && inSeoul(here) ? here : homeArea()) || null;
  // 내 위치는 저장하지 않아요. 이 화면을 닫으면 사라져요.
  const locate = (ask = true) => new Promise(ok => {
    if (!navigator.geolocation) { if (ask) toast('이 브라우저는 위치를 알려주지 않아요'); return ok(null); }
    navigator.geolocation.getCurrentPosition(p => { here = { lat: p.coords.latitude, lng: p.coords.longitude }; if (ask && !inSeoul(here)) toast('지금은 서울 밖이네요. 추천은 서울만 있어요'); ok(here); },
      e => { if (ask) toast(e.code === 1 ? '위치를 허용해주면 내 주변으로 보여줄게요' : '지금 위치를 못 찾았어요'); ok(null); }, { timeout: 8000, maximumAge: 3e5 });
  });
  const GUS = [...new Set(AREAS.map(a => a.gu))].sort();
  const areaOpts = (on, label = a => a.name) => GUS.map(g => `<optgroup label="${g}">${AREAS.filter(a => a.gu === g).map(a => `<option value="${a.id}" ${on === a.id ? 'selected' : ''}>${label(a)}</option>`).join('')}</optgroup>`).join('');
  const whereOpts = (on, any, label) => [['', any], ['here', '내 위치 근처'], ...(homeArea() ? [['home', '우리 집 근처']] : [])].map(([v, t]) => `<option value="${v}" ${on === v ? 'selected' : ''}>${t}</option>`).join('') + areaOpts(on, label);
  // 고른 값을 지도 위의 점으로 바꿔요
  const whereOf = v => (v === 'here' ? here && inSeoul(here) ? { ...E.areaOf(here), ...here, name: '내 위치' } : null : v === 'home' ? homeArea() : AREAS.find(a => a.id === v)) || null;
  const around = (p, k = 1.3) => [{ lat: p.lat - k / 111, lng: p.lng - k / 88 }, { lat: p.lat + k / 111, lng: p.lng + k / 88 }];
  const SEOUL = [{ lat: 37.5, lng: 126.88 }, { lat: 37.61, lng: 127.09 }];
  const evPlace = e => ({ id: 'e:' + e.id, name: e.title, cat: 'popup', lat: e.lat, lng: e.lng, indoor: e.indoor === false ? 0 : 1, tags: e.tags || [], desc: `${e.place}, ${md(e.end)}까지. ${e.note || ''}`, q: e.place.split(/ (지하 )?\d층| \(/)[0], venue: e.venue });
  const openEvents = () => E.activeEvents(events, today).filter(e => e.lat).map(evPlace);

  /* ── 지도 ── */
  const asPin = (p, num) => ({ id: p.id || 'n' + num, name: p.name, lat: p.lat, lng: p.lng, color: color(p.cat), num, small: p.small && !num, visited: !!S.visits[p.id] });
  function paintMap() {
    if (!map) return;
    let list, path = null;
    if (course && (tab === 'plan' || tab === 'courses')) {
      path = course.stops.filter(s => !s.flex || s.eat);
      list = course.stops.map((s, i) => ({ ...s, i: i + 1 })).filter(s => !s.flex || s.eat).map(s => asPin(s, s.i));
    } else if (tab === 'me') list = Object.entries(S.visits).filter(([, v]) => v.lat).map(([id, v]) => asPin({ id, ...v }));
    else if (tab === 'hot') list = hotList().filter(e => e.lat).map(e => asPin(evPlace(e)));
    else { list = listed.filter(p => p.lat).map(p => asPin(p)); if (here) list.push({ id: 'here', name: '나', lat: here.lat, lng: here.lng, color: '#2f7de1' }); }
    map.set(list, path);
    if (fitNext) {
      fitNext = false;
      if (tab !== 'map') map.fit(list);
      else if (found) map.fit(found.list.length ? found.list : SEOUL);
      else if (mapAt) map.to(mapAt);
      else map.fit(spot() ? around(spot()) : SEOUL);
    }
    if (detail && list.some(p => p.id === detail)) map.focus(detail);
  }

  /* ── 지도를 움직이면 그 동네로 바뀌어요 ── */
  let mapAt = null, view = null, extra = [], loading = false, lookJob = 0;
  const inView = p => !view || (p.lat > view.s && p.lat < view.n && p.lng > view.w && p.lng < view.e);
  const mid = () => (view ? { lat: (view.s + view.n) / 2, lng: (view.w + view.e) / 2 } : spot() || { lat: 37.55, lng: 126.99 });
  const flat = x => x.replace(/\s/g, '').slice(0, 3);
  const isNew = (p, own) => !own.some(o => flat(o.name) === flat(p.name) && E.km(o, p) < .3);
  const SKIP = /안내소|포토|화장실|주차|공연장|문화원|아트홀|아트센터|회관|극장|체험|대여|협회|키즈|어린이/;
  // 카카오 장소를 추천에 쓸 수 있는 모양으로 바꿔요. 영업시간은 모르니 넉넉히 좁게 잡아요.
  function toPlace(p, as) {
    const t = p.path || '', k = [
      [as === 'food', 'food', ['맛집'], 1, 50, [11, 21]], [as === 'cafe', 'cafe', ['카페'], 1, 60, [10, 22]],
      [as === 'cute', 'shop', ['키링', '쇼핑'], 1, 40, [12, 20]], [as === 'book', 'shop', ['책'], 1, 40, [12, 20]], [as === 'otaku', 'otaku', ['오타쿠', '키링'], 1, 50, [12, 20]], [as === 'vintage', 'shop', ['빈티지', '쇼핑'], 1, 40, [12, 20]], [as === 'lp', 'shop', ['음악', '빈티지'], 1, 40, [12, 20]],
      [SKIP.test(t + p.name), null], [/미술관|전시|갤러리/.test(t), 'show', ['전시', '사진'], 1, 60, [10, 18], [1]], [/박물관|기념관/.test(t), 'show', ['전시'], 1, 60, [10, 17], [1]], [/도서관/.test(t), 'cafe', ['책'], 1, 60, [10, 18], [1]],
      [/공원|수목원|호수|산책|숲|하천|궁|유적|거리|한옥|전망대|명소/.test(t), 'walk', ['산책', '사진'], 0, 45, [9, 20]],
    ].find(x => x[0]);
    return k && k[1] ? { ...p, cat: k[1], tags: k[2], indoor: k[3], mins: k[4], open: k[5], closed: k[6], area: E.areaOf(p).id, desc: `${p.sub}. ${p.addr}` } : null;
  }
  async function look(top = true) {
    if (tab !== 'map' || found || detail || !map) return;
    const b = map.bounds(); if (!b) return;
    const same = view && ['s', 'w', 'n', 'e'].every(k => Math.abs(view[k] - b[k]) < 1e-5);
    if (same && !loading && top) return;
    view = b; mapAt = map.at(); extra = extra.filter(inView);
    const job = ++lookJob, c = cat, small = E.km({ lat: b.s, lng: b.w }, { lat: b.n, lng: b.e }) < 14;
    loading = kakaoOn && c !== 'popup' && (!!c || small); if (!loading && !c) extra = [];
    render(top); if (!loading) return;
    let got = null;
    try { got = await HMap.browse(c ? [CATS[c].kakao] : [{ code: 'AT4' }, { code: 'CT1' }, { code: 'CE7', as: 'cafe' }, { code: 'FD6', as: 'food' }], b); } catch {}
    if (job !== lookJob) return;
    loading = false;
    if (got) extra = c ? got.map(p => ({ ...p, cat: c })) : got.map(p => toPlace(p, p.from)).filter(Boolean); else toast('카카오 검색이 잠깐 안 돼요');
    if (tab === 'map' && !found && !detail) render(false);
  }
  // 한 종류만 줄줄이 나오지 않게 섞어요
  function mixed(list, n, wide) { const c = {}, once = (k, max) => (c[k] = (c[k] || 0) + 1) <= max; return list.filter(r => (!wide || once(E.areaOf(r.p).gu, 1)) && once(r.p.cat, 3)).slice(0, n); }
  // 점수가 같을 때의 순서. 넓게 보면 들어올 때마다 다르게, 좁게 보면 가운데서 가까운 순서
  const salt = Math.floor(Math.random() * 1e6), dice = id => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 100003, salt);

  async function startMap(real) {
    if (real) {
      try { await HMap.loadKakao(CONFIG.KAKAO_JS_KEY); const b = map?.bounds(); map?.destroy(); map = HMap.kakaoMap($('#map'), pick, () => look()); swapTo(b); kakaoOn = true; }
      catch { toast('카카오맵을 못 불러와서 그림지도로 보여줄게요'); }
    }
    if (!real || !kakaoOn) { const b = map?.bounds(); map?.destroy(); kakaoOn = false; map = HMap.drawnMap($('#map'), pick, () => look()); if (real !== null) swapTo(b); }
    const b = $('#mapMode'); b.hidden = !CONFIG.KAKAO_JS_KEY; b.textContent = kakaoOn ? '그림지도' : '카카오맵';
    fitNext = true; paintMap(); look();
  }
  // 지도 종류를 바꿔도 보던 곳을 그대로 보여줘요
  function swapTo(b) { mapAt = null; view = null; if (b && tab === 'map' && !first) { const y = (b.s + b.n) / 2, x = (b.w + b.e) / 2; map.fit([{ lat: y - (b.n - b.s) / 4, lng: x - (b.e - b.w) / 4 }, { lat: y + (b.n - b.s) / 4, lng: x + (b.e - b.w) / 4 }]); mapAt = map.at(); } first = false; }
  let first = true;
  function pick(id) {
    if (tab === 'hot') { document.getElementById('ev-' + id)?.scrollIntoView({ block: 'start' }); return map.focus(id); }
    if (course && (tab === 'plan' || tab === 'courses')) { document.getElementById('st-' + id)?.scrollIntoView({ block: 'center' }); return map.focus(id); }
    openPlace(id);
  }

  /* ── 날씨 ── */
  let wxRaw = null, wxJob = null, wxWhy = '';
  // 이미 받는 중이면 같은 요청을 함께 기다리고, 실패했으면 다음 번에 다시 시도해요
  const loadWx = () => wxJob ||= (async () => {
    const u = 'https://api.open-meteo.com/v1/forecast?latitude=37.5326&longitude=126.9905&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m&wind_speed_unit=ms&timezone=Asia%2FSeoul&forecast_days=8';
    for (let i = 0; i < 2 && !wxRaw; i++) {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
      try { const r = await fetch(u, { signal: c.signal }); if (r.ok) wxRaw = await r.json(); else wxWhy = '오류 ' + r.status; }
      catch (e) { wxWhy = e.name === 'AbortError' ? '응답이 늦음' : '연결 막힘'; }
      clearTimeout(t);
    }
    if (!wxRaw) wxJob = null;
  })();
  async function weather(date, start, end) {
    if (plan.manual) return wx = { ...plan.manual, src: 'manual' };
    if (!wxRaw) await loadWx();
    wxDate = date;
    return wx = (wxRaw && E.sumWeather(wxRaw, date, start, end)) || E.guessWeather(date);
  }
  function weatherCard(o = {}) {
    const f = E.outfit(wx, { ...o, likes: S.profile?.likes });
    const say = wx.rain ? (wx.snow ? '눈 소식' : '비 소식') : wx.src === 'live' ? (wx.cloudy ? '구름 조금' : '맑음') : wx.src === 'manual' ? '직접 고른 날씨' : '이맘때 평균';
    return `<section class="weather">${snail(f.wear)}<h3>${say}, 체감 ${wx.feels}도</h3><p>${wx.src === 'live' ? `비 올 확률 ${wx.pop}%, 바람 최대 ${wx.wind}m/s` : wx.src === 'guess' ? wxRaw ? '이 날짜는 아직 예보가 없어요. 코스 짜기에서 날씨를 직접 골라도 돼요.' : `실시간 예보를 못 받아왔어요 (${wxWhy}). 코스 짜기에서 날씨를 직접 골라도 돼요.` : '고른 날씨에 맞췄어요.'}</p>
      <dl><dt>위</dt><dd>${f.top}</dd><dt>아래</dt><dd>${f.bottom}</dd><dt>겉옷</dt><dd>${f.outer}</dd><dt>신발</dt><dd>${f.shoes}</dd><dt>색 조합</dt><dd>${f.color}</dd><dt>챙기기</dt><dd>${f.extra.join(', ')}</dd></dl></section>`;
  }

  /* ── 조각들 ── */
  const starText = n => `별 ${n}점`;
  const buzzOf = p => { const b = trends.places?.[p.id]; return b?.score ? `<span class="sub">입소문 지수 ${b.score}/5 (최근 후기 ${b.recent}개, 광고 표시 글 제외)</span>` : ''; };
  const zoneNote = p => { const z = E.zoneOf(p); return z && z.id === p.zone || z?.block ? `<p class="warn">${esc(z.short)}: ${esc(z.text)} ${out(z.source, z.by)}</p>` : ''; };
  const card = (p, why) => `<article class="card">${icon(p.cat || cat)}<h3><button data-place="${esc(p.id)}">${esc(p.name)}</button></h3>
    ${why ? `<p class="why">${esc(why)}</p>` : ''}<p class="sub">${p.kakao ? esc(`${p.sub} · ${p.addr}`) : esc(p.desc)}</p>${S.visits[p.id] ? `<p class="why">내가 준 ${starText(S.visits[p.id].stars)}</p>` : buzzOf(p)}${zoneNote(p)}</article>`;
  const chips = (name, list, on, multi = 1) => `<div class="pick" data-pick="${name}" data-multi="${multi}">${list.map(x => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<button type="button" class="chip" data-v="${v}" aria-pressed="${on.includes(v)}">${t}</button>`; }).join('')}</div>`;
  const stars = n => `<div class="stars" role="group" aria-label="별점">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-star="${i}" class="${i <= n ? 'on' : ''}" aria-label="${i}점"><svg viewBox="0 0 24 24"><path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200-5.600-3-5.600 3 1.200-6.200L3 9.500l6.300-.8Z"/></svg></button>`).join('')}</div>`;
  const likes = () => LIKES.filter(t => !(t === '혼술' && E.isMinor(S.profile)));

  /* ── 지금 열려요: 동네별 ── */
  let hotArea = '', themes = [], themeArea = '', themeAt = 'none'; const HOT_KM = 2.5;
  function hotList(a = hotArea) {
    const w = whereOf(a), soon = addDay(7);
    return events.filter(e => e.end >= today && (!e.start || e.start <= soon) && (!w || (e.lat && E.km(e, w) < HOT_KM)));
  }
  /* ── 코스 모음: 볼 때마다 내 위치 근처로 새로 짜요 ── */
  function rollThemes() {
    const w = whereOf(themeArea) || spot(), date = plan.date, first = date === today ? Math.max(720, roundNow) : 780;
    themeAt = !w ? 'none' : w === here ? '내 위치' : w.name;
    const pick = THEMES.filter(t => !(E.isMinor(S.profile) && t.late)).sort(() => Math.random() - .5), avoid = recent.slice(-20), avoidAreas = [];
    themes = [];
    for (const t of pick) {
      if (themes.length === 6) break;
      const start = t.late ? Math.max(first, 1050) : Math.min(first, 1080), opts = { asked: '', date, start, end: Math.min(1380, start + 300), move: t.move || 'any', wants: t.tags, range: 'mid', dest: '', near: w, seed: 1 + Math.floor(Math.random() * 1e6) };
      const c = E.buildCourse(ctx({ ...opts, avoid, avoidAreas })); if (c.stops.filter(s => !s.flex).length < 2) continue;
      avoid.push(...c.stops.map(s => s.id).filter(Boolean)); avoidAreas.push(c.area);
      themes.push({ ...c, title: `${AREAS.find(a => a.id === c.area).name}, ${t.t}`, opts });
    }
  }

  /* ── 탭 화면 ── */
  const VIEWS = {
    map() {
      const more = (q, t) => `<a class="btn" href="${kmap(q)}" target="_blank" rel="noopener">${t}</a>`, name = E.areaOf(mid()).name, wait = loading ? '<p class="sub">이 동네 가게를 불러오는 중이에요.</p>' : '';
      if (found) {
        listed = found.list;
        return `<h2>${esc(found.text)}</h2><p class="sub">${found.list.length ? `${found.list.length}곳을 찾았어요.` : '딱 맞는 곳을 못 찾았어요. 다른 말로 찾아볼까요?'}</p>
          <div class="row mts"><button class="btn" data-act="clear">검색 끝내고 지도 둘러보기</button>${more(found.text, '카카오맵에서 더 보기')}</div>${found.list.map(p => card(p)).join('')}`;
      }
      const evs = openEvents().filter(inView), ownAll = [...PLACES, ...EATS].filter(p => !E.blocked(p) && inView(p)), m = mid(), wideView = view && view.n - view.s > .1;
      if (cat) {
        const own = cat === 'popup' ? evs : ownAll.filter(p => p.cat === cat), c = CATS[cat];
        listed = [...own, ...extra.filter(p => p.cat === cat && isNew(p, own))].sort((a, b) => E.km(a, m) - E.km(b, m));
        return `<h2>${wideView ? '서울' : name} ${c.name}</h2><p class="sub">${listed.length ? `지금 보이는 지도 안에 ${listed.length}곳이에요. 지도를 움직이면 바뀌어요.` : loading ? '' : '여기엔 없어요. 지도를 움직이거나 넓혀봐요.'}</p>${wait}
          <div class="row mts"><button class="btn" data-cat="${cat}">전체 보기</button>${more(`${name} ${c.kakao.q || c.name}`, '카카오맵에서 더 보기')}</div>${listed.slice(0, 80).map(p => card(p)).join('')}`;
      }
      listed = [...ownAll, ...evs, ...extra.filter(p => isNew(p, ownAll))];
      const rec = mixed(E.recommend(ctx(), 999, [...listed].sort((a, b) => (wideView ? dice(a.id) - dice(b.id) : E.km(a, m) - E.km(b, m)))), 10, wideView), zones = ZONES.filter(inView);
      return `<h2>${wideView ? '서울에서' : name + ' 근처,'} 여긴 어때요?</h2><p class="sub">지도를 움직이면 그 동네로 바뀌어요.${Object.keys(S.visits).length ? '' : ' 다녀온 곳에 별점을 주면 내 취향도 배워요.'}</p>${wait}${rec.map(r => card(r.p, r.why.join(', '))).join('') || (loading ? '' : '<p class="mt">여기엔 아는 곳이 없어요. 지도를 조금 옮겨봐요.</p>')}
        ${zones.length ? `<h2 class="mt">재개발, 공사 중인 곳</h2><p class="sub">12월 22일에 확인한 것만 있어요. 지도의 동그라미 자리는 대략이에요.</p>${zones.map(z => `<article class="event"><h3>${z.name}</h3><p>${z.text}</p><div class="links">${out(z.source, '출처: ' + z.by)}</div></article>`).join('')}` : ''}`;
    },
    plan() {
      if (course) return courseView();
      const t = v => Array.from({ length: 31 }, (_, i) => 540 + i * 30).map(m => `<option value="${m}" ${m === v ? 'selected' : ''}>${m === 1440 ? '24:00' : E.clock(m)}</option>`).join('');
      const m = plan.manual;
      const old = trail[trail.length - 1];
      return `<h2>오늘의 혼놀 코스 짜기</h2>${old ? `<button class="btn wide mts" data-act="last">← 아까 짠 코스로 돌아가기</button><p class="sub mts">${esc(old.title)}, ${old.stops.length}곳</p>` : ''}<div class="stack mt">
        <div class="two"><label class="f">언제<input type="date" id="pDate" min="${today}" value="${plan.date}"></label><label class="f">어디서<select id="pArea">${whereOpts(plan.area, '알아서 골라줘')}</select></label></div>
        <div class="two"><label class="f">몇 시부터<select id="pStart">${t(plan.start)}</select></label><label class="f">몇 시까지<select id="pEnd">${t(plan.end)}</select></label></div>
        <div class="f"><b>어디까지 갈까</b>${chips('range', [['near', '근처에서만'], ['mid', '옆 동네까지'], ['far', '멀리도 좋아']], [plan.range], 0)}</div>
        <label class="f" id="destBox" ${plan.range === 'far' ? '' : 'hidden'}>멀리 간다면 어디로<select id="pDest"><option value="">알아서 골라줘</option>${areaOpts(plan.dest)}</select></label>
        <div class="f"><b>몸 상태</b>${chips('move', [['any', '상관없음'], ['walk', '걷고 싶어'], ['in', '실내가 좋아']], [plan.move], 0)}</div>
        <div class="f"><b>오늘 끌리는 것</b>${chips('wants', likes(), plan.wants)}</div>
        <div class="f"><b>날씨</b>${chips('manual', [['', '예보대로'], ['cold', '추워'], ['mild', '선선해'], ['hot', '더워'], ['rain', '비 와']], [m?.k || ''], 0)}</div>
        <button class="btn go wide" data-act="make">코스 짜줘</button></div>`;
    },
    courses() {
      if (course) return courseView();
      const bg = ['#ffc2ce', '#ffe08a', '#b5e5fa', '#c5ebb0', '#ffcfa3', '#d9ccff'];
      return `<h2>골라 쓰는 혼놀 코스</h2>${S.courses.length ? `<h3 class="mt">내가 저장한 코스</h3><div class="stack mts">${S.courses.map((c, i) => `<button class="course" style="--c:#fff1f3" data-saved="${i}"><h3>${esc(c.title)}</h3><p>${md(c.date)} ${E.clock(c.start)}~${E.clock(c.end)}, ${c.stops.length}곳</p></button>`).join('')}</div>` : ''}
        <h3 class="mt">오늘의 코스</h3><p class="sub">${themeAt === 'none' ? '서울 곳곳에서 골랐어요. 내 위치를 알려주면 근처로 짜줄게요.' : `${esc(themeAt)} 쪽으로 골랐어요.`} 볼 때마다 바뀌어요.</p>
        <label class="f mts">어디 근처로<select id="cArea">${whereOpts(themeArea, '알아서 골라줘')}</select></label><button class="btn go wide mts" data-act="reroll">새 코스 보여줘</button>
        <div class="stack mt">${themes.map((c, i) => `<button class="course" style="--c:${bg[i % 6]}" data-theme="${i}"><h3>${esc(c.title)}</h3><p>${E.clock(c.start)}~${E.clock(c.end)}</p><p>${c.stops.map(s => esc(s.name.replace(/ \(.*/, ''))).join(' → ')}</p></button>`).join('')}</div>`;
    },
    hot() {
      const mine = new Set(S.profile?.likes || []), hit = e => e.tags?.some(t => mine.has(t) && t !== '팝업');
      const w = whereOf(hotArea), all = hotList(''), n = a => all.filter(e => e.lat && E.km(e, a) < HOT_KM).length;
      let list = hotList().sort((a, b) => hit(b) - hit(a) || a.end.localeCompare(b.end)); const total = list.length, none = !total && w; list = list.slice(0, 50);
      if (none) list = all.filter(e => e.lat).sort((a, b) => E.km(a, w) - E.km(b, w)).slice(0, 5);
      const sns = q => [['인스타그램', 'https://www.instagram.com/explore/search/keyword/?q='], ['X', 'https://x.com/search?f=live&q='], ['스레드', 'https://www.threads.net/search?q='], ['네이버 블로그', 'https://search.naver.com/search.naver?ssc=tab.blog.all&query=']].map(([n, u]) => out(u + encodeURIComponent(q), n)).join('');
      const nm = w ? (hotArea === 'here' ? E.areaOf(w).name : w.name).split('·')[0] : '서울';
      return `<h2>지금 열려요</h2><label class="f mts">어느 동네 소식을 볼까요?<select id="hArea">${whereOpts(hotArea, `서울 전체 (${all.length})`, a => a.name + (n(a) ? ` (${n(a)})` : ''))}</select></label>
        <p class="sub mts">${none ? `${nm} 근처엔 아직 확인된 게 없어서 제일 가까운 것부터 보여줘요.` : `${total}개 열려 있어요.${total > 50 ? ' 50개까지만 보여줘요.' : ''}`} ${checked ? md(checked) + '에 확인했어요. ' : ''}가기 전에 공식 안내를 꼭 확인해요.</p>
        ${list.length ? list.map(e => { const d = Math.round((E.parseDate(e.end) - E.parseDate(today)) / 864e5), soon = e.start > today; return `<article class="event" id="ev-e:${esc(e.id)}"><span class="dday ${d <= 7 && !soon ? 'hurry' : ''}">${soon ? `${md(e.start)} 시작` : d === 0 ? '오늘 마지막 날' : d <= 30 ? `${d}일 남음` : `${md(e.end)}까지`}</span>${hit(e) ? ' <span class="why">내 취향</span>' : ''}<h3>${esc(e.title)}</h3><p class="sub">${esc(e.place)}, ${e.start ? md(e.start) + '부터 ' : ''}${md(e.end)}까지</p><p>${esc(e.note || '')}</p><div class="links">${e.source ? out(e.source, '정보 출처') : ''}${out(kmap(e.place.split(/ \d층/)[0]), '카카오맵')}<button data-evplan="${esc(e.id)}">이걸로 코스 짜기</button></div></article>`; }).join('') : `<div class="empty"><div>${snail()}</div>지금 등록된 행사가 없어요. 아래 SNS 검색으로 찾아봐요.</div>`}
        <h2 class="mt">요즘 많이 말하는 것</h2>${buzz.filter(b => !b.area || !w || E.km(w, AREAS.find(a => a.id === b.area)) < 4).map(b => `<article class="event"><h3>${esc(b.title)}</h3><p>${esc(b.text)}</p><div class="links">${b.source ? out(b.source, `출처: ${b.sourceName}`) : ''}${sns(b.search)}</div></article>`).join('')}
        <h2 class="mt">SNS에서 바로 찾기</h2><p class="sub">눌러서 지금 올라온 글을 직접 봐요.</p>${[`${nm} 팝업`, `${nm} 전시`, `${nm} 플리마켓`, `${nm} 시음회`, `${nm} 혼술`].filter(q => !(E.isMinor(S.profile) && /시음|혼술/.test(q))).map(q => `<article class="event"><h3>${q}</h3><div class="links">${sns(q)}</div></article>`).join('')}`;
    },
    me() {
      const v = Object.entries(S.visits).sort((a, b) => (b[1].date || '').localeCompare(a[1].date || '')), t = E.taste(S.visits), top = Object.entries(t).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5), p = S.profile;
      const areas = {}; v.forEach(([, x]) => { if (x.lat) { const n = E.areaOf(x).name; areas[n] = (areas[n] || 0) + 1; } }); const best = Object.entries(areas).sort((a, b) => b[1] - a[1])[0];
      return `<h2>${p?.nick ? esc(p.nick) + '의 ' : '내 '}혼놀 기록</h2><p>${p ? esc([p.age, p.gender, homeArea()?.name].filter(Boolean).join(', ')) : ''}</p><p class="sub">${p?.likes?.length ? esc(p.likes.join(', ')) + ' 좋아함' : '아직 취향을 안 알려줬어요.'}</p>
        <div class="row mts"><button class="btn" data-act="profile">내 정보 고치기</button><button class="btn" data-act="addVisit">다녀온 곳 추가</button></div>
        ${top.length ? `<h3 class="mt">별점으로 본 내 취향</h3>${top.map(([n, x]) => `<div class="bar"><span>${esc(n)}</span><i style="width:${Math.max(8, x / top[0][1] * 100)}%"></i></div>`).join('')}${best ? `<p class="mts">제일 자주 간 동네는 ${best[0]}, ${best[1]}번이에요.</p>` : ''}` : ''}
        <h3 class="mt">다녀온 곳 ${v.length}</h3>${v.length ? v.map(([id, x]) => `<article class="card">${icon(x.cat)}<h3><button data-place="${esc(id)}">${esc(x.name)}</button></h3><p class="why">${starText(x.stars)}${x.date ? ', ' + md(x.date) : ''}</p>${x.memo ? `<p>${esc(x.memo)}</p>` : ''}</article>`).join('') : `<div class="empty"><div>${snail()}</div>아직 집에만 있었군요. 다녀온 곳에 별점을 주면 지도에 도장이 찍혀요.</div>`}
        <p class="note mt">기록은 이 기기에만 저장돼요. 브라우저 데이터를 지우면 같이 사라져요.</p><button class="btn mts" data-act="reset">기록 전부 지우기</button>`;
    },
  };
  function courseView() {
    const c = course, at = trail.findIndex(t => t.tid && t.tid === c.tid);
    return `<h2>${esc(c.title)}</h2><p class="sub">${md(c.date)} ${wd(c.date)}요일, ${E.clock(c.start)}부터 ${E.clock(c.end)}까지</p>
      <div class="row mts"><button class="btn go" data-act="${c.saved ? 'unsave' : 'save'}">${c.saved ? '저장 지우기' : '이 코스 저장'}</button>${c.opts ? '<button class="btn" data-act="again">다르게 짜줘</button>' : ''}<button class="btn" data-act="back">${tab === 'plan' ? '조건 바꾸기' : '목록으로'}</button>${at > 0 ? '<button class="btn" data-step="-1">← 이전 코스</button>' : ''}${at >= 0 && at < trail.length - 1 ? '<button class="btn" data-step="1">다음 코스 →</button>' : ''}</div>
      ${wx ? `<div class="mt">${weatherCard({ move: c.opts?.move, wants: c.opts?.wants })}</div>` : ''}
      <ol class="line">${c.stops.map((s, i) => `<li id="st-${esc(s.id || 'n' + (i + 1))}"><div class="time">${E.clock(s.at)}<small>${s.end - s.at}분</small></div><div class="num" style="--c:${color(s.cat)}">${i + 1}</div><div><h3>${esc(s.name)}</h3>${s.why?.length ? `<p class="why">${esc(s.why.join(', '))}</p>` : ''}<p>${esc(s.desc)}</p>${i ? `<p class="sub">앞에서 ${s.by === 'bus' ? `버스나 지하철로 약 ${s.move}분` : `걸어서 약 ${s.move}분`}</p>` : ''}<div class="links">${s.flex && FLEX[s.flex] && canSwap(s) ? `<button class="btn" data-swap="${i}">딴거</button>` : ''}${out(s.url && /^https:/.test(s.url) ? s.url : kmap(s.event ? s.event.place.split(/ \d층/)[0] : mapName(s)), s.flex && !s.eat ? '근처 가게 찾기' : '카카오맵')}${s.event?.source ? out(s.event.source, '행사 정보') : ''}${(s.flex && !s.eat) || s.event ? '' : `<button data-place="${esc(s.id)}">다녀왔어요</button>`}</div></div></li>`).join('')}</ol>
      <p class="note">시간과 거리는 대략이에요. 휴무일과 예약은 카카오맵에서 한 번 더 확인해요.</p>`;
  }

  function render(top = true) {
    $('#tabs').innerHTML = [['map', '지도'], ['plan', '코스 짜기'], ['courses', '코스 모음'], ['hot', '지금 열려요'], ['me', '내 기록']].map(([k, n]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${n}</a>`).join('');
    $('#cats').hidden = $('#noIdea').hidden = !!course && (tab === 'plan' || tab === 'courses');
    $('#cats').innerHTML = Object.entries(CATS).filter(([, c]) => !(c.adult && E.isMinor(S.profile))).map(([k, c]) => `<button class="chip" data-cat="${k}" aria-pressed="${tab === 'map' && cat === k}" style="--c:${c.color}"><i></i>${c.name}</button>`).join('');
    $('#app').classList.toggle('flat', !(tab === 'map' || (course && tab !== 'hot' && tab !== 'me')));
    if (tab === 'courses' && !themes.length) rollThemes();
    $('#panel').innerHTML = VIEWS[tab](); if (top) $('#panel').scrollTop = 0;
    paintMap();
  }
  function go(t) { if (location.hash.slice(1) !== t) location.hash = t; else route(); }
  function route() { const t = location.hash.slice(1), next = VIEWS[t] ? t : 'map'; if (next !== tab) { detail = null; if (next === 'courses') rollThemes(); if (!(keep && (next === 'plan'))) course = null; } keep = false; tab = next; fitNext = true; render(); if (tab === 'map') { view = null; requestAnimationFrame(() => look()); } }
  let keep = false;

  /* ── 짰던 코스 기억하기 (이전 코스, 다음 코스) ── */
  let trail = [], tid = 0, recent = [], recentAreas = [];
  // 지금 코스를 고치면 기억해둔 것도 같이 고쳐요
  function setCourse(c) { course = c; const i = trail.findIndex(t => t.tid === c.tid); if (c.tid && i >= 0) trail[i] = c; }
  function addCourse(c) {
    course = { ...c, tid: ++tid }; trail = [...trail, course].slice(-10); remember(course);
    recentAreas = [...recentAreas, c.area].slice(-4);
  }
  const remember = c => { recent = [...recent, ...c.stops.map(s => s.id || (s.flex && 'f:' + s.flex)).filter(Boolean)].slice(-36); };
  async function showCourse(c) { course = c; await weather(c.date, c.start, c.end); fitNext = true; render(); if (!c.filled) fillKakao(); }

  /* ── 가게 고르기와 딴거 버튼 ── */
  const USE = { meal: 'meal', cafe: 'cafe', book: 'cafe', bar: 'bar' };
  function choices(i) {
    const s = course.stops[i], taken = new Set(course.stops.filter((_, j) => j !== i).map(x => x.id));
    const own = E.eatsNear(USE[s.flex], course.stops[i - 1] || s, { date: course.date, visits: S.visits }, s.at), list = [...(course.pool?.[i] || []), ...own];
    return list.filter(e => !taken.has(e.id) && !E.blocked(e));
  }
  const canSwap = s => { const i = course.stops.indexOf(s); return USE[s.flex] && choices(i).some(e => e.id !== s.id); };
  function swapStop(i) {
    const list = choices(i), s = course.stops[i], k = list.findIndex(e => e.id === s.id);
    for (let n = 1; n <= list.length; n++) { const e = list[(k + n + list.length) % list.length]; if (e.id === s.id) continue; const c = E.swap(course, i, e); if (c) { setCourse({ ...c, saved: false }); render(false); return map.focus(e.id); } }
    toast('시간 안에 갈 수 있는 다른 가게가 없어요');
  }
  // 카카오맵이 켜져 있으면 실제 가게로 채워요
  async function fillKakao() {
    if (!kakaoOn || !course) return;
    const mine = course.stops[0], got = {}, ll = p => ({ lat: p.lat, lng: p.lng });
    await Promise.all(course.stops.map(async (s, i) => {
      if (!USE[s.flex]) return; const a = AREAS.find(x => x.id === s.area) || AREAS[0], pos = course.stops[i - 1] || s;
      try {
        let r = await HMap.kakaoSearch({ q: FLEX[s.flex].q }, { ...ll(pos), radius: 900 });
        if (r.length < 4 && s.flex !== 'bar') r = [...r, ...await HMap.kakaoSearch({ code: s.flex === 'meal' ? 'FD6' : 'CE7' }, { ...ll(pos), radius: 700 })];
        got[i] = r.filter((e, j, l) => l.findIndex(x => x.id === e.id) === j).map(e => ({ ...e, kind: e.sub, desc: `${e.sub}. ${e.addr}` }));
      } catch {}
    }));
    if (!course || course.stops[0] !== mine) return;
    setCourse({ ...course, pool: got, filled: true });
    // 앞에서부터 후보 중 아무 데나. 방금 나온 가게는 뒤로 미뤄요
    course.stops.forEach((s, i) => { if (USE[s.flex] && !s.eat) for (const e of choices(i).slice(0, 12).map(e => [recent.includes(e.id) + Math.random(), e]).sort((a, b) => a[0] - b[0]).map(x => x[1])) { const c = E.swap(course, i, e); if (c) { setCourse(c); break; } } });
    remember(course);
    fitNext = true; render(false);
  }

  /* ── 코스 만들기 ── */
  // 카카오에서 그 동네 가볼 만한 곳을 더 받아와요. 느리면 기다리지 않고 있는 것만 써요.
  const near_ = {};
  function nearby(a, tags) {
    if (!kakaoOn || !a) return [];
    const want = [['cute', '소품샵', ['키링', '쇼핑']], ['book', '독립서점', ['책']], ['otaku', '피규어', ['오타쿠']], ['vintage', '빈티지샵', ['빈티지']], ['lp', 'LP샵', ['음악']]].filter(w => w[2].some(t => tags.includes(t)));
    const what = [{ code: 'AT4' }, { code: 'CT1' }, ...(want.length ? want : [['cute', '소품샵']]).map(w => ({ q: w[1], as: w[0] }))], key = a.lat.toFixed(3) + a.lng.toFixed(3) + what.map(w => w.as).join();
    const job = near_[key] ||= Promise.allSettled(what.map(w => HMap.kakaoSearch(w, { lat: a.lat, lng: a.lng, radius: 1500 }).then(l => l.map(p => toPlace(p, w.as)))))
      .then(r => { if (r.some(z => z.status === 'rejected')) delete near_[key]; return r.flatMap(z => z.value || []).filter(p => p && isNew(p, PLACES)); });
    return Promise.race([job, new Promise(ok => setTimeout(ok, 3500, []))]);
  }
  let makeJob = 0;
  async function make(x = {}) {
    const o = { ...plan, ...x }, job = ++makeJob;
    if (o.area === 'here' && !here) await locate();
    const w = o.spot || (['here', 'home'].includes(o.area) ? whereOf(o.area) : null), a = w ? '' : o.area === 'here' || o.area === 'home' ? '' : o.area;
    let { start, end } = o; if (end <= start) { end = Math.min(1440, start + 180); toast('끝나는 시간이 더 빨라서 3시간으로 맞췄어요'); }
    toast('코스를 짜고 있어요');
    await weather(o.date, start, end);
    const opts = { asked: o.area, date: o.date, start, end, move: o.move, wants: o.wants, area: a, range: o.range, dest: o.dest, near: o.near || spot(), spot: o.spot, must: o.must, seed: 1 + Math.floor(Math.random() * 1e6) };
    const full = ctx({ ...opts, area: a || w?.id, avoid: recent.filter(i => i !== o.must), avoidAreas: recentAreas });
    const go2 = E.pickAreas(full), areaObj = w || go2.area, more = await Promise.all([nearby(areaObj, [...o.wants, ...(S.profile?.likes || [])]), nearby(go2.dest, o.wants)]);
    if (job !== makeJob) return;
    const c = { ...E.buildCourse({ ...full, areaObj, destObj: go2.dest, extra: [...new Map(more.flat().map(p => [p.id, p])).values()] }), opts };
    if (x.title) c.title = x.title.replace('{}', areaObj.name);
    if (!c.stops.length) { course = null; toast('그 시간엔 갈 곳을 못 찾았어요. 시간을 늘려봐요'); } else addCourse(c);
    keep = true; if (tab === 'plan') { fitNext = true; render(); keep = false; } else go('plan');
    fillKakao();
  }
  function noIdea() {
    const h = new Date().getHours(), late = h >= 19, start = late ? 780 : Math.max(660, roundNow);
    make({ date: late ? addDay(1) : today, start, end: Math.min(1320, start + 300), move: 'any', wants: [], area: '', range: 'mid', title: '{}에서 아무 생각 없이' });
  }
  async function search(text) {
    text = text.trim(); if (!text) return;
    const r = E.parse(text); if (E.isMinor(S.profile)) r.wants = r.wants.filter(w => w !== '혼술');
    if (r.course) {
      if (r.home && !homeArea()) toast('내 정보에 동네를 알려주면 집 근처로 짜줄게요');
      const start = r.start ?? plan.start, end = r.end ?? Math.min(1440, start + 300);
      return make({ date: r.day ? addDay(r.day) : r.start != null && r.start < now.getHours() * 60 && !r.allDay ? addDay(1) : r.allDay && now.getHours() >= 14 ? addDay(1) : today, start, end, move: r.move, wants: r.wants, range: r.range || (r.home ? 'near' : plan.range), dest: r.dest || '', area: r.area || (r.home && homeArea() ? 'home' : '') });
    }
    const close_ = r.home || /근처|주변/.test(text), a = AREAS.find(x => x.id === r.area), me = close_ && !a ? (r.home && homeArea()) || spot() : null, c = a || me || mid();
    cat = null; extra = []; course = null; detail = null; const res = { text, list: E.find(text, r, c) };
    if (kakaoOn) try {
      const q = text.replace(/근처|주변|추천|해\s*줘|알려\s*줘|찾아\s*줘|분위기\s*좋은|예쁜|(우리|울|내)\s*(집|동네)/g, ' ').replace(/\s+/g, ' ').trim() || text;
      let k = !a && !close_ && view ? await HMap.kakaoSearch({ q }, view, 2) : [];
      if (k.length < 3) k = await HMap.kakaoSearch({ q }, { lat: c.lat, lng: c.lng, radius: a || close_ ? 2500 : 20000 }, 2);
      res.list = [...res.list.filter(p => a || E.km(p, c) < 4 || p.name.includes(text)).slice(0, 4), ...k.filter(p => isNew(p, res.list.slice(0, 4))).map(p => ({ ...p, cat: /카페/.test(p.path) ? 'cafe' : /술집/.test(p.path) ? 'bar' : /음식점/.test(p.path) ? 'food' : /문화|예술/.test(p.path) ? 'show' : /공원|관광/.test(p.path) ? 'walk' : 'shop' }))];
    } catch { toast('카카오 검색이 잠깐 안 돼요'); }
    found = res; fitNext = true; tab === 'map' ? render() : go('map');
  }
  function pickCat(k) {
    cat = cat === k ? null : k; found = null; detail = null; extra = []; view = null;
    if (tab !== 'map') go('map'); else { render(); look(); }
  }

  /* ── 창 ── */
  let lastFocus;
  function modal(html) { lastFocus ||= document.activeElement; const m = $('#modal'); m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; m.querySelector('input,select,.btn')?.focus({ preventScroll: true }); return m.firstChild; }
  function close() { $('#modal').hidden = true; $('#modal').innerHTML = ''; const was = detail; detail = null; lastFocus?.isConnected && lastFocus.focus(); lastFocus = null; if (was && tab === 'map') look(false); }
  const X = '<button class="x" data-act="close" aria-label="닫기">×</button>';
  const lookup = id => E.byId(id) || (String(id).startsWith('e:') && openEvents().find(p => p.id === id)) || found?.list.find(p => p.id === id) || extra.find(p => p.id === id) || Object.values(course?.pool || {}).flat().find(p => p.id === id) || course?.stops.find(p => p.id === id) || (S.visits[id] && { id, ...S.visits[id], desc: '내가 직접 추가한 곳' });
  function openPlace(id) {
    const p = lookup(id); if (!p) return; if (tab === 'map' && !found) mapAt = map.at(); detail = id; map.focus(id);
    const v = S.visits[id]; let n = v?.stars || 0;
    const ev = E.activeEvents(events, today).filter(e => e.venue === id);
    const el = modal(`${X}${icon(p.cat || cat)}<h2 class="mts">${esc(p.name)}</h2><p>${esc(p.desc || `${p.sub} · ${p.addr}`)}</p>${zoneNote(p)}${p.fee ? `<p class="sub">${esc(p.fee)}</p>` : ''}${p.tags ? `<p class="sub">${esc(p.tags.join(', '))}</p>` : ''}${buzzOf(p)}
      ${ev.map(e => `<p class="why">지금 열려요: ${esc(e.title)} (${md(e.end)}까지)</p>`).join('')}
      <a class="btn wide mts" href="${esc(p.url && /^https:/.test(p.url) ? p.url : kmap(mapName(p)))}" target="_blank" rel="noopener">카카오맵에서 별점, 영업시간 보기</a>
      <h3 class="mt">다녀왔나요? 별점을 줘요</h3><div id="starBox">${stars(n)}</div>
      <label class="f mts">한 줄 메모<input id="vMemo" maxlength="100" value="${esc(v?.memo || '')}" placeholder="창가 2번 자리가 최고"></label>
      <div class="row mt"><button class="btn go" id="vSave">${v ? '고쳐서 저장' : '지도에 도장 찍기'}</button>${v ? '<button class="btn" id="vDel">기록 지우기</button>' : ''}</div>`);
    el.querySelector('#starBox').onclick = e => { const b = e.target.closest('[data-star]'); if (b) { n = +b.dataset.star; el.querySelectorAll('[data-star]').forEach(s => s.classList.toggle('on', +s.dataset.star <= n)); } };
    el.querySelector('#vSave').onclick = () => { if (!n) return toast('별을 눌러 점수를 골라줘요'); const c = p.cat || cat; S.visits[id] = { name: p.name, lat: p.lat, lng: p.lng, cat: c, small: p.small, tags: p.tags || { food: ['맛집'], cafe: ['카페'], bar: ['혼술'], shop: ['쇼핑'], show: ['전시'], otaku: ['오타쿠'], walk: ['산책'] }[c] || [], stars: n, memo: el.querySelector('#vMemo').value.trim(), date: v?.date || today }; save(); close(); toast('지도에 도장 찍었어요'); render(false); };
    const d = el.querySelector('#vDel'); if (d) d.onclick = () => { delete S.visits[id]; save(); close(); render(false); };
  }
  function addVisit() {
    const el = modal(`${X}<h2>다녀온 곳 추가</h2><div class="stack mt"><label class="f">목록에서 고르기<select id="aSel"><option value="">골라줘요</option>${[...PLACES, ...EATS].filter(p => !S.visits[p.id]).map(p => `<option value="${p.id}">${p.name}</option>`).join('')}</select></label>
      <label class="f">목록에 없으면 직접 쓰기<input id="aName" maxlength="40" placeholder="가게 이름"></label><div class="two"><label class="f">종류<select id="aCat">${Object.entries(CATS).filter(([k, c]) => k !== 'popup' && !(c.adult && E.isMinor(S.profile))).map(([k, c]) => `<option value="${k}">${c.name}</option>`).join('')}</select></label><label class="f">동네<select id="aArea">${areaOpts('')}</select></label></div><button class="btn go" id="aGo">별점 주러 가기</button></div>`);
    el.querySelector('#aGo').onclick = () => {
      const id = el.querySelector('#aSel').value, name = el.querySelector('#aName').value.trim(); if (id) return openPlace(id); if (!name) return toast('장소를 고르거나 이름을 써줘요');
      const a = AREAS.find(x => x.id === el.querySelector('#aArea').value), j = () => (Math.random() - .5) * .0016;
      const p = { id: 'u:' + Date.now(), name, cat: el.querySelector('#aCat').value, lat: a.lat + j(), lng: a.lng + j(), desc: `${a.name}에서 다녀온 곳 (지도 위치는 동네 근처로 대략 찍혀요)`, q: `${a.name} ${name}` };
      const old = found; found = { text: name, list: [p] }; openPlace(p.id); found = old;
    };
  }
  function onboarding(first) {
    const p = { nick: '', gender: '', age: '', likes: [], home: '', ...S.profile }; let step = 0;
    const draw = () => {
      const el = modal(`${first ? '' : X}<div class="hero">${snail({ hat: step === 1, scarf: step >= 1 })}</div>` + [
        `<h2>안녕, 나는 혼달이!</h2><p>집을 지고 다니는 집순이 달팽이예요. 어떤 사람인지 알려주면 딱 맞는 데로 데려갈게요.</p><div class="stack mt"><label class="f">뭐라고 부를까요?<input id="oNick" maxlength="12" value="${esc(p.nick)}" placeholder="별명"></label><div class="f"><b>성별</b>${chips('gender', ['여성', '남성', '말 안 할래'], [p.gender], 0)}</div><div class="f"><b>나이</b>${chips('age', ['10대', '20대', '30대', '40대', '50대 이상'], [p.age], 0)}</div><button class="btn go" data-n="1">다음</button>${first ? '<button class="btn" data-n="9">나중에 할래요</button>' : ''}</div>`,
        `<h2>뭐 좋아해요?</h2><p>마음껏 골라요.</p><div class="mt">${chips('likes', LIKES.filter(t => !(t === '혼술' && p.age === '10대')), p.likes)}</div><div class="row mt"><button class="btn go" data-n="2">다음</button><button class="btn" data-n="0">이전</button></div>`,
        `<h2>어느 동네에 살아요?</h2><p>"집 근처"라고 말하면 여기를 떠올릴게요. 정확한 주소는 안 물어봐요.</p><label class="f mt">우리 동네<select id="oHome"><option value="">안 고를래요</option>${areaOpts(p.home)}</select></label><div class="row mt"><button class="btn go" data-n="3">${first ? '지도 펼치기' : '저장'}</button><button class="btn" data-n="1">이전</button></div>`][step]);
      el.onclick = e => {
        const c = e.target.closest('[data-v]'), n = e.target.closest('[data-n]');
        if (c) { const k = c.parentElement.dataset.pick, v = c.dataset.v; toggle(c); if (k === 'likes') p.likes = p.likes.includes(v) ? p.likes.filter(x => x !== v) : [...p.likes, v]; else p[k] = v; }
        if (n) { const i = el.querySelector('#oNick'); if (i) p.nick = i.value.trim(); const hm = el.querySelector('#oHome'); if (hm) p.home = hm.value; step = +n.dataset.n; if (p.age === '10대') p.likes = p.likes.filter(x => x !== '혼술'); if (step < 3) return draw(); S.profile = step === 9 ? { likes: [] } : p; plan.wants = []; mapAt = null; fitNext = true; save(); close(); if (step === 3 && first && !Object.keys(S.visits).length) toast('다녀온 곳에 별점을 주면 추천이 똑똑해져요'); render(); }
      };
    }; draw();
  }
  function toggle(b) { const g = b.parentElement; if (g.dataset.multi === '0') g.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x === b)); else b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); }

  /* ── 누르기 ── */
  const MAN = { cold: { k: 'cold', feels: -2, temp: 0, wind: 4 }, mild: { k: 'mild', feels: 14, temp: 15, wind: 3 }, hot: { k: 'hot', feels: 32, temp: 30, wind: 2 }, rain: { k: 'rain', rain: true, wind: 4 } };
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.v != null && b.closest('#panel')) {
      toggle(b); const k = b.parentElement.dataset.pick;
      if (k === 'wants') plan.wants = plan.wants.includes(d.v) ? plan.wants.filter(x => x !== d.v) : [...plan.wants, d.v]; else if (k === 'move') plan.move = d.v; else if (k === 'range') { plan.range = d.v; $('#destBox').hidden = d.v !== 'far'; }
      else if (k === 'manual') { plan.manual = MAN[d.v] ? { ...MAN[d.v] } : null; if (d.v === 'rain') plan.manual.feels = plan.manual.temp = E.guessWeather(plan.date).feels; }
      return;
    }
    if (d.swap) return swapStop(+d.swap);
    if (d.step) { const i = trail.findIndex(t => t.tid === course.tid) + +d.step; return trail[i] && showCourse(trail[i]); }
    if (b.id === 'locate') { if (!await locate()) return; found = null; view = null; mapAt = null; fitNext = true; if (tab === 'map') { render(); return look(); } return go('map'); }
    if (d.cat) return pickCat(d.cat);
    if (d.place) return openPlace(d.place);
    if (d.z) return map.zoom(+d.z);
    if (d.theme) { addCourse(themes[d.theme]); return showCourse(course); }
    if (b.id === 'mapMode') return startMap(!kakaoOn);
    if (b.id === 'noIdea') return noIdea();
    if (d.saved) { course = { ...S.courses[d.saved], saved: true, idx: +d.saved }; await weather(course.date, course.start, course.end); fitNext = true; return render(); }
    if (d.evplan) {
      const ev = events.find(x => x.id === d.evplan), a = E.areaOf(ev), op = ev.open || [11, 20];
      let s = ev.start > plan.date ? ev.start : plan.date; if (s > ev.end) s = ev.end;
      for (let i = 0; i < 7 && (ev.closed || []).includes(E.parseDate(s).getDay()); i++) { const n = E.parseDate(s); n.setDate(n.getDate() + 1); if (E.ymd(n) > ev.end) break; s = E.ymd(n); }
      const end = Math.max(1140, Math.min(op[1], op[0] + 3) * 60);
      return make({ date: s, start: Math.max(720, end - 420), end, wants: ev.tags.filter(t => t !== '팝업').slice(0, 3), area: '', spot: { ...a, lat: ev.lat, lng: ev.lng }, must: 'e:' + ev.id, range: 'near', move: 'any', title: `${ev.title} 보러 가는 날` });
    }
    const act = {
      close, make: () => make(), again: () => make({ ...course.opts, area: course.opts.asked, near: undefined }), last: () => showCourse(trail[trail.length - 1]), reroll: () => { rollThemes(); render(); }, back: () => { course = null; fitNext = true; render(); }, clear: () => { found = null; cat = null; $('#q').value = ''; view = null; extra = []; mapAt = map.at(); render(); look(); },
      save: () => { const { opts, pool, tid: _, filled, ...c } = course; delete c.saved; delete c.idx; S.courses.unshift(c); S.courses = S.courses.slice(0, 30); save(); setCourse({ ...course, saved: true, idx: 0 }); toast('코스 모음에 저장했어요'); render(false); },
      unsave: () => { S.courses.splice(course.idx, 1); save(); trail = trail.map(t => ({ ...t, saved: false })); course = null; render(); toast('저장을 지웠어요'); }, profile: () => onboarding(false), addVisit,
      reset: () => { if (b.dataset.sure) { S = { profile: S.profile, visits: {}, courses: [] }; save(); render(); toast('깨끗하게 지웠어요'); } else { b.dataset.sure = 1; b.textContent = '정말 지울까요? 한 번 더 눌러요'; } },
    }[d.act]; act?.();
  });
  document.addEventListener('change', async e => {
    const id = e.target.id, val = e.target.value; if (id !== 'hArea' && id !== 'cArea') return;
    const ok = val !== 'here' || (await locate()) && inSeoul(here); // 위치를 못 받으면 전체로 돌아가요
    if (id === 'hArea') hotArea = ok ? val : ''; else { themeArea = ok ? val : ''; rollThemes(); }
    fitNext = true; render();
  });
  document.addEventListener('change', e => { const v = e.target.value, k = { pDate: 'date', pStart: 'start', pEnd: 'end', pArea: 'area', pDest: 'dest' }[e.target.id]; if (k && v !== undefined) plan[k] = k === 'start' || k === 'end' ? +v : v || (k === 'date' ? today : ''); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden && $('#modal [data-act=close]')) close(); });
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && $('#modal [data-act=close]')) close(); });
  $('#searchForm').onsubmit = e => { e.preventDefault(); search($('#q').value); $('#q').blur(); };
  addEventListener('hashchange', route);

  /* ── 시작 ── */
  $('#logoSnail').innerHTML = $('#ideaSnail').innerHTML = snail();
  const json = u => fetch(u, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  const okEvent = e => e && e.id && e.title && e.place && /^\d{4}-\d\d-\d\d$/.test(e.end);
  (async () => {
    wx = E.guessWeather(today); await startMap(null); route(); if (!S.profile) onboarding(true);
    const [a, b, t] = await Promise.all([json('data/events.json'), json('data/events-auto.json'), json('data/trends.json'), weather(today, 660, 1260)]);
    const seen = new Set((a.events || []).map(e => e.title.replace(/\s/g, '')));
    events = [...(a.events || []), ...(b.events || []).filter(e => !seen.has(String(e.title).replace(/\s/g, '')))].filter(okEvent); buzz = a.buzz || []; checked = b.updated || a.checked || ''; if (t.places) trends = t;
    if (!course && $('#modal').hidden) render(false); else if (!course) paintMap();
    if (CONFIG.KAKAO_JS_KEY) await startMap(true);
    // 전에 위치를 허용한 적이 있을 때만 묻지 않고 내 주변부터 보여줘요
    const ok = await navigator.permissions?.query({ name: 'geolocation' }).catch(() => null);
    if (ok?.state === 'granted' && await locate(false) && tab === 'map' && !found && !detail && !cat) { mapAt = null; view = null; fitNext = true; paintMap(); }
  })();
}
