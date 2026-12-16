import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import raw from '../../templates/templates.json';
import { parsePreviewFlag, parsePreviewMessage, readyMessage, resolvePendingSelect, withDraft, PREVIEW_MESSAGE_TYPE } from '../preview';
import { loadTemplates } from '../validate';

const all = loadTemplates(raw);
const ORIGIN = 'https://admin.example.com';
const msg = (data: unknown, origin = ORIGIN, allowed: string | null = ORIGIN) => parsePreviewMessage(data, origin, allowed);

describe('preview', () => {
  test('flag only for preview=1', () => {
    assert.equal(parsePreviewFlag('?preview=1'), true);
    assert.equal(parsePreviewFlag('?a=b&preview=1'), true);
    assert.equal(parsePreviewFlag('?preview=0'), false);
    assert.equal(parsePreviewFlag(''), false);
  });

  test('select message from allowed origin', () => {
    assert.deepEqual(msg({ type: PREVIEW_MESSAGE_TYPE, templateId: 'thirds' }), { kind: 'select', templateId: 'thirds' });
  });

  test('other origin or type is ignored', () => {
    const ok = { type: PREVIEW_MESSAGE_TYPE, templateId: 'thirds' };
    assert.equal(msg(ok, 'https://evil.example.com'), null);
    assert.equal(msg(ok, ORIGIN, null), null);
    assert.equal(msg({ type: 'other', templateId: 'thirds' }), null);
    assert.equal(msg({ templateId: 'thirds' }), null);
    assert.equal(msg({ type: PREVIEW_MESSAGE_TYPE, templateId: '' }), null);
    assert.equal(msg({ type: PREVIEW_MESSAGE_TYPE, templateId: 3 }), null);
    assert.equal(msg({ type: PREVIEW_MESSAGE_TYPE }), null);
    for (const bad of [null, undefined, 'x', 5, []]) assert.equal(msg(bad), null);
  });

  test('valid draft passes; invalid draft is ignored', () => {
    assert.deepEqual(msg({ type: PREVIEW_MESSAGE_TYPE, draft: raw[0] }), { kind: 'draft', template: all[0] });
    assert.equal(msg({ type: PREVIEW_MESSAGE_TYPE, draft: { ...raw[0], shapes: [] } }), null);
    assert.equal(msg({ type: PREVIEW_MESSAGE_TYPE, draft: 'x' }), null);
  });

  test('null draft clears', () => {
    assert.deepEqual(msg({ type: PREVIEW_MESSAGE_TYPE, draft: null }), { kind: 'draft', template: null });
  });

  test('draft key wins over templateId', () => {
    assert.deepEqual(msg({ type: PREVIEW_MESSAGE_TYPE, templateId: 'a', draft: null }), { kind: 'draft', template: null });
  });

  test('withDraft replaces in place or prepends', () => {
    const list = all.slice(0, 3);
    const snapshot = [...list];
    const edited = { ...list[1], name: { ko: '수정됨', en: 'edited' } };
    assert.deepEqual(withDraft(list, edited).map((t) => t.name.ko), [list[0].name.ko, '수정됨', list[2].name.ko]);
    const fresh = { ...list[0], id: 'brand-new' };
    assert.deepEqual(withDraft(list, fresh).map((t) => t.id), ['brand-new', ...list.map((t) => t.id)]);
    assert.deepEqual(withDraft(list, null), list);
    assert.deepEqual(list, snapshot);
  });

  test('pending select applies once the id is in the list, otherwise waits', () => {
    const id = all[1].id;
    assert.deepEqual(resolvePendingSelect(null, all), { apply: null, pending: null });
    assert.deepEqual(resolvePendingSelect(id, all), { apply: id, pending: null });
    // 서버 전용 템플릿: 동기화 전 목록에는 없으니 기다렸다가, 목록에 생기면 적용
    assert.deepEqual(resolvePendingSelect('server_only', all), { apply: null, pending: 'server_only' });
    const synced = [...all, { ...all[0], id: 'server_only' }];
    assert.deepEqual(resolvePendingSelect('server_only', synced), { apply: 'server_only', pending: null });
  });

  test('ready message (app → admin) has the preview type and is ignored by the app parser', () => {
    const r = readyMessage();
    assert.deepEqual(r, { type: PREVIEW_MESSAGE_TYPE, ready: true });
    assert.equal(msg(r), null);
    // 준비 신호에 다른 키가 섞여도 앱 쪽에선 명령으로 받지 않는다
    assert.equal(msg({ ...r, templateId: 'thirds' }), null);
  });
});
