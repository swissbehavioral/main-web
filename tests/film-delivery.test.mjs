import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../workers/app.mjs';

const files = ['/videos/sbh-welcome.mp4', '/videos/sbh-welcome-640.mp4'];
const contents = 'abcdefghij';
function request(path, headers, length = true, method = 'GET') {
  const ASSETS = {
    fetch: async () => new Response(method === 'GET' ? contents : null, {
      headers: {
        'Content-Type': 'video/mp4',
        'ETag': '"film"',
        ...(length && { 'Content-Length': String(contents.length) }),
      },
    }),
  };
  return worker.fetch(new Request('https://worker.test' + path, { headers, method }), { ASSETS });
}

test('Only the two welcome films need Worker-first delivery', () => {
  const config = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url)));
  assert.deepEqual(config.assets.run_worker_first, files);
});

test('Both MP4s support the first two bytes, initial playback, seeking, and suffix ranges', async () => {
  for (const path of files) {
    for (const [range, start, end] of [['0-1', 0, 1], ['0-', 0, 9], ['4-7', 4, 7], ['-3', 7, 9], ['6-55', 6, 9]]) {
      const response = await request(path, { Range: 'bytes=' + range }, range !== '4-7');
      assert.equal(response.status, 206);
      assert.equal(response.headers.get('Content-Range'), 'bytes ' + start + '-' + end + '/10');
      assert.equal(response.headers.get('Content-Length'), String(end - start + 1));
      assert.equal(response.headers.get('Content-Type'), 'video/mp4');
      assert.equal(await response.text(), contents.slice(start, end + 1));
    }
  }
});

test('Invalid offsets, ordinary downloads, stale If-Range and HEAD are handled separately', async () => {
  for (const range of ['10-', '5-3', '-0']) {
    const response = await request(files[0], { Range: 'bytes=' + range });
    assert.equal(response.status, 416);
    assert.equal(response.headers.get('Content-Range'), 'bytes */10');
  }
  for (const headers of [{}, { Range: 'bytes=0-1', 'If-Range': '"older"' }, { Range: 'bytes=0-1,3-4' }]) {
    const response = await request(files[1], headers);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Accept-Ranges'), 'bytes');
    assert.equal(await response.text(), contents);
  }
  const head = await request(files[0], { Range: 'bytes=0-1' }, true, 'HEAD');
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('Content-Length'), '10');
  assert.equal(await head.text(), '');
});
