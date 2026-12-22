// 매일 자동으로 도는 스크립트. 키가 없으면 그 부분만 조용히 건너뛰어요.
// SEOUL_API_KEY : 서울 열린데이터광장(문화행사 정보) / NAVER_KEY_ID, NAVER_KEY : 네이버 API HUB(블로그 검색)
import fs from 'node:fs';
import '../js/data.js'; import '../js/engine.js';
const file = n => new URL('../data/' + n, import.meta.url);
const strip = s => String(s ?? '').replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
const seoulDate = (n = 0) => new Date(Date.now() + 9 * 36e5 + n * 864e5).toISOString().slice(0, 10);

const GENRE = [[/전시|미술/, ['전시', '사진'], '전시'], [/콘서트|클래식|국악|독주|독창|음악/, ['공연', '음악'], '공연'], [/뮤지컬|오페라|연극|무용/, ['공연'], '공연'], [/영화/, ['영화'], '영화'], [/축제/, ['팝업', '사진', '산책'], '축제'], [/교육|체험/, ['팝업'], '체험']];
export function toEvent(r) {
  let lat = +r.LAT, lng = +r.LOT; if (lat > 90) [lat, lng] = [lng, lat]; // 두 값이 뒤바뀌어 오는 경우가 있어요
  const g = GENRE.find(x => x[0].test(r.CODENAME || '')), end = String(r.END_DATE || '').slice(0, 10), link = [r.HMPG_ADDR, r.ORG_LINK].find(u => /^https:\/\//.test(u || ''));
  if (!r.TITLE || !/^\d{4}-\d\d-\d\d$/.test(end)) return null;
  return { id: 'seoul' + [...(r.TITLE + end)].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7).toString(36), title: strip(r.TITLE), place: strip(r.PLACE) || strip(r.GUNAME) || '서울', start: String(r.STRTDATE || '').slice(0, 10) || undefined, end, ...(lat > 37 && lat < 38 && lng > 126 && lng < 128 ? { lat, lng } : {}), tags: g ? g[1] : ['팝업'], note: [strip(r.CODENAME), r.IS_FREE === '무료' ? '무료' : strip(r.USE_FEE)].filter(Boolean).join(', ').slice(0, 90), source: link };
}
async function seoul(key) {
  const out = [];
  for (let i = 1; i <= 5001; i += 1000) {
    const r = await fetch(`http://openapi.seoul.go.kr:8088/${key}/json/culturalEventInfo/${i}/${i + 999}/`, { signal: AbortSignal.timeout(30000) });
    const j = (await r.json()).culturalEventInfo; if (!j?.row) { if (i === 1) throw new Error('서울 API 응답이 이상해요. 키를 확인해 주세요.'); break; }
    out.push(...j.row); if (i + 999 >= j.list_total_count) break;
  }
  const t = seoulDate(), seen = new Set();
  return out.map(toEvent).filter(e => e && e.lat && e.end >= t && (!e.start || e.start <= seoulDate(14)) && !seen.has(e.id) && seen.add(e.id));
}

// 입소문 지수: 최근 30일 블로그 후기 수로 1~5점. 광고 표시가 있는 글은 세지 않아요.
const AD = /협찬|제공\s?받|원고료|체험단|서포터즈|파트너스|소정의|광고/;
export function buzzScore(items, today) {
  const from = new Date(today); from.setDate(from.getDate() - 30); const f = from.toISOString().slice(0, 10).replace(/-/g, '');
  const recent = items.filter(i => i.postdate >= f), real = recent.filter(i => !AD.test(strip(i.title + ' ' + i.description)));
  // 후기의 절반 넘게 광고 표시가 있으면 점수를 매기지 않아요
  if (!recent.length || real.length < recent.length / 2) return { recent: real.length, score: 0 };
  const n = new Set(real.map(i => i.bloggerlink || i.link)).size;
  return { recent: n, score: n >= 80 ? 5 : n >= 50 ? 4 : n >= 25 ? 3 : n >= 10 ? 2 : n >= 3 ? 1 : 0 };
}
async function naver(id, key) {
  const places = {};
  for (const p of globalThis.PLACES) {
    const q = globalThis.AREAS.find(a => a.id === p.area).gu + ' ' + p.name.replace(/\(.*\)/, '').trim();
    const r = await fetch('https://naverapihub.apigw.ntruss.com/search/v1/blog?display=100&sort=date&query=' + encodeURIComponent(q), { headers: { 'X-NCP-APIGW-API-KEY-ID': id, 'X-NCP-APIGW-API-KEY': key }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error('네이버 API 오류 ' + r.status);
    places[p.id] = buzzScore((await r.json()).items || [], seoulDate()); await new Promise(z => setTimeout(z, 120));
  }
  return places;
}
const run = async (name, ok, fn) => { if (!ok) return console.log(name + ': 키가 없어서 건너뛰어요'); try { await fn(); } catch (e) { console.log(`::warning::${name} 실패: ${e.name === 'Error' ? e.message : e.name}`); } };
if (process.argv[1]?.endsWith('update-data.mjs')) {
  const { SEOUL_API_KEY: s, NAVER_KEY_ID: i, NAVER_KEY: n } = process.env;
  await run('서울 문화행사', s, async () => { const events = await seoul(s); fs.writeFileSync(file('events-auto.json'), JSON.stringify({ updated: seoulDate(), events }, null, 1)); console.log(`서울 문화행사: ${events.length}개`); });
  await run('네이버 입소문', i && n, async () => { fs.writeFileSync(file('trends.json'), JSON.stringify({ updated: seoulDate(), places: await naver(i, n) }, null, 1)); console.log('네이버 입소문: 완료'); });
}
