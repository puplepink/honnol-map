import { test } from 'node:test'; import assert from 'node:assert/strict';
import { toEvent, buzzScore } from '../scripts/update-data.mjs';
test('서울 행사 변환', () => {
  const r = { GUNAME: '용산구', TITLE: '겨울 <b>음악회</b>', CODENAME: '콘서트', PLACE: '노들섬', STRTDATE: '2026-12-20 00:00:00.0', END_DATE: '2026-12-30 00:00:00.0', LAT: '126.958', LOT: '37.517', IS_FREE: '무료', HMPG_ADDR: 'javascript:alert(1)' };
  const e = toEvent(r); assert.equal(e.title, '겨울 음악회'); assert.equal(e.end, '2026-12-30'); assert.equal(e.lat, 37.517); assert.equal(e.source, undefined); assert.equal(toEvent({ ...r, END_DATE: '' }), null);
});
test('광고 글은 빼고, 광고가 많으면 점수를 안 준다', () => {
  const mk = (n, d, day = '20261215') => Array.from({ length: n }, (_, i) => ({ title: '후기', description: d, postdate: day, bloggerlink: d + i }));
  assert.equal(buzzScore([...mk(30, '좋았다'), ...mk(5, '업체로부터 제공받아')], '2026-12-22').score, 3);
  assert.equal(buzzScore([...mk(10, '좋았다'), ...mk(30, '체험단')], '2026-12-22').score, 0);
  assert.equal(buzzScore(mk(50, '옛날', '20260101'), '2026-12-22').score, 0);
});
