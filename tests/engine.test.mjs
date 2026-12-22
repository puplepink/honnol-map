import '../js/data.js'; import '../js/engine.js';
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const E = globalThis.Engine, ev = JSON.parse(fs.readFileSync(new URL('../data/events.json', import.meta.url))).events;
const base = { date: '2026-12-22', start: 660, end: 1260, profile: { age: '20대', likes: ['오타쿠', '키링'] }, visits: {}, events: ev, weather: { feels: 5 } };
test('코스는 시간 안에 있고 겹치지 않고 중복이 없다', () => {
  for (const d of ['2026-12-21', '2026-12-22', '2026-12-27']) for (const range of ['near', 'mid', 'far']) for (const move of ['any', 'in', 'walk']) for (const likes of [[], ['책', '카페'], ['혼술', '맛집'], ['뷰티', '쇼핑'], ['전시']]) for (let start = 540; start <= 1200; start += 60) for (let seed = 1; seed < 8; seed++) {
    const end = Math.min(1440, start + 120 + seed * 60), c = E.buildCourse({ ...base, date: d, range, move, start, end, seed, profile: { age: '20대', likes } });
    let t = start; const ids = new Set();
    for (const s of c.stops) {
      assert.ok(s.at >= t && s.end > s.at && s.end <= end, JSON.stringify([d, move, start, end, s.name]));
      if (s.id) { assert.ok(!ids.has(s.id)); ids.add(s.id); const p = E.byId(s.id); if (p) { assert.ok(!(p.closed || []).includes(E.parseDate(d).getDay())); if (p.open) assert.ok(s.at >= p.open[0] * 60 && s.end <= p.open[1] * 60); assert.ok(!E.blocked(p)); } }
      t = s.end;
    }
    assert.ok(c.stops.length, `빈 코스 ${d} ${move} ${likes} ${start}-${end}`);
  }
});
test('미성년자에게 술집을 넣지 않는다', () => {
  for (let seed = 1; seed < 30; seed++) assert.ok(!E.buildCourse({ ...base, end: 1380, seed, wants: ['혼술'], profile: { age: '10대', likes: ['혼술'] } }).stops.some(s => s.cat === 'bar'));
});
test('비 오면 실내', () => { for (let s = 1; s < 20; s++) assert.ok(E.buildCourse({ ...base, seed: s, range: 'far', weather: { feels: 8, rain: true } }).stops.every(x => x.indoor)); });
test('끝난 행사는 안 나온다', () => assert.ok(!E.activeEvents(ev, '2027-01-02').some(e => e.id === 'sanrio')));
test('문장 이해', () => {
  let r = E.parse('분위기 좋은 근처 카페'); assert.equal(r.course, false); assert.ok(r.wants.includes('카페')); assert.ok(E.find('분위기 좋은 근처 카페').length);
  r = E.parse('울집근처하루종일 놀곳 추천해줘'); assert.ok(r.course && r.home && r.allDay); assert.deepEqual([r.start, r.end], [660, 1260]);
  r = E.parse('해방촌에서 2시부터 7시까지 책 읽고 싶어'); assert.deepEqual([r.area, r.start, r.end], ['hbc', 840, 1140]); assert.ok(r.wants.includes('책'));
  r = E.parse('오전 10시부터 3시까지'); assert.deepEqual([r.start, r.end], [600, 900]);
  r = E.parse('3시간만 놀래'); assert.equal(r.end - r.start, 180);
  assert.equal(E.find('리움')[0].id, 'leeum');
});
test('별점이 추천을 바꾼다', () => {
  const v = { x: { name: '어떤 미술관', stars: 5, tags: ['전시'] } }, top = E.recommend({ profile: {}, visits: v }, 3);
  assert.ok(top.every(x => x.p.tags.includes('전시')));
});
test('데이터 짝이 맞다', () => {
  for (const e of ev) { if (e.venue) assert.ok(E.byId(e.venue), e.id); assert.ok(e.tags.every(t => globalThis.TAGS.includes(t)), e.id); assert.match(e.source, /^https:/); }
  const ids = [...globalThis.PLACES, ...globalThis.EATS].map(p => p.id); assert.equal(new Set(ids).size, ids.length);
  for (const p of globalThis.PLACES) { assert.ok(globalThis.AREAS.some(a => a.id === p.area), p.id); assert.ok(p.tags.every(t => globalThis.TAGS.includes(t)), p.id); }
  assert.equal(new Set(globalThis.AREAS.map(a => a.gu)).size, 25);
});
test('다르게 짜면 정말 달라지고 서울 여러 동네가 나온다', () => {
  const areas = new Set(); let avoid = [], avoidAreas = [], same = 0, all = 0;
  for (let seed = 1; seed < 40; seed++) { const c = E.buildCourse({ ...base, events: [], seed, avoid, avoidAreas }); const ids = c.stops.map(s => s.id).filter(Boolean); same += ids.filter(i => avoid.slice(-8).includes(i)).length; all += ids.length; avoid = [...avoid, ...ids].slice(-24); avoidAreas = [...avoidAreas, c.area].slice(-4); areas.add(c.area); }
  assert.ok(same / all < .15, `겹침 ${same}/${all}`); assert.ok(areas.size >= 8, [...areas].join());
});
test('근처만은 가깝게, 멀리는 다른 동네까지', () => {
  for (let seed = 1; seed < 40; seed++) {
    const n = E.buildCourse({ ...base, seed, range: 'near', area: 'yongsan' }), A = globalThis.AREAS[0]; assert.ok(n.stops.every(s => E.km(s, A) < 3));
    const f = E.buildCourse({ ...base, seed, range: 'far', area: 'yongsan', dest: 'coex' }), last = f.stops.at(-1);
    assert.equal(last.area, 'coex'); assert.equal(f.title, '용산역에서 코엑스까지'); assert.equal(f.stops.filter(s => s.by === 'bus').length, 1);
  }
});
test('딴거를 눌러도 앞뒤 시간이 안 겹친다', () => {
  let n = 0;
  for (let seed = 1; seed < 60; seed++) { const c = E.buildCourse({ ...base, seed, range: 'mid' }); c.stops.forEach((s, i) => { if (s.flex !== 'meal') return; for (const e of E.eatsNear('meal', c.stops[i - 1] || s, base, s.at)) { const x = E.swap(c, i, e); if (!x) continue; n++; let t = 0; for (const q of x.stops) { assert.ok(q.at >= t + (t ? q.move : 0) && q.end > q.at); t = q.end; } } }); }
  assert.ok(n > 50);
});
test('재개발 구역은 추천하지 않는다', () => {
  assert.ok(E.blocked(E.byId('usadan')) && E.blocked(E.byId('antique')) && !E.blocked(E.byId('elec')));
  assert.ok(E.find('우사단길').some(p => p.id === 'usadan')); assert.ok(!E.find('사진 찍기 좋은 곳').some(p => p.id === 'usadan'));
  for (const p of [...globalThis.PLACES, ...globalThis.EATS]) if (E.blocked(p)) assert.ok(['usadan', 'antique'].includes(p.id), p.name);
});
test('멀리 가는 문장', () => {
  let r = E.parse('용산에서 코엑스까지 놀 코스 짜줘'); assert.equal(r.range, 'far'); assert.equal(r.dest, 'coex');
  r = E.parse('이태원에서 성수까지 하루종일'); assert.deepEqual([r.area, r.dest, r.range], ['itaewon', 'seongsu', 'far']);
  assert.equal(E.parse('가까운 데서 놀 거리').range, 'near');
});
test('행사로 코스 짜면 그 행사가 꼭 들어간다', () => {
  for (const e of ev) { const a = E.areaOf(e), op = e.open || [11, 20], end = Math.max(1140, Math.min(op[1], op[0] + 3) * 60); let d = e.start > '2026-12-22' ? e.start : '2026-12-22'; while ((e.closed || []).includes(E.parseDate(d).getDay())) { const n = E.parseDate(d); n.setDate(n.getDate() + 1); d = E.ymd(n); }
    for (let seed = 1; seed < 6; seed++) assert.ok(E.buildCourse({ ...base, date: d, seed: seed * 991, start: Math.max(720, end - 420), end, range: 'near', areaObj: { ...a, lat: e.lat, lng: e.lng }, must: 'e:' + e.id }).stops.some(s => s.id === 'e:' + e.id), e.id + seed); }
});
