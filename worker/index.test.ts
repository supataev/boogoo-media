import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isInstagramCallbackPath } from './instagram-callback.ts'
import { worker, type Env } from './index.ts'

function fakeAssets() {
  const seen: string[] = []
  const env: Env = {
    ASSETS: {
      async fetch(request: Request) {
        seen.push(new URL(request.url).pathname)
        return new Response(`asset ${new URL(request.url).pathname}`, {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        })
      },
    },
  }
  return { seen, env }
}

test('callback paths are exact', () => {
  assert.equal(isInstagramCallbackPath('/instagram/callback'), true)
  assert.equal(isInstagramCallbackPath('/instagram/callback/'), true)
  assert.equal(isInstagramCallbackPath('/instagram/callback/extra'), false)
  assert.equal(isInstagramCallbackPath('/instagram/callback-extra'), false)
  assert.equal(isInstagramCallbackPath('/auth/callback'), false)
  assert.equal(isInstagramCallbackPath('/'), false)
})

test('the callback is not served from assets', async () => {
  const { seen, env } = fakeAssets()
  const res = await worker.fetch(new Request('https://boogoo.media/instagram/callback?code=%3Cscript%3Ealert(1)%3C/script%3E'), env)
  assert.equal(seen.length, 0)
  assert.equal(res.status, 200)
  const html = await res.text()
  assert.match(html, /Authorization code received/)
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
  assert.equal(html.includes('<script>alert'), false)
})

test('the trailing-slash callback is handled by the worker', async () => {
  const { seen, env } = fakeAssets()
  const res = await worker.fetch(new Request('https://boogoo.media/instagram/callback/'), env)
  assert.equal(seen.length, 0)
  assert.match(await res.text(), /Instagram OAuth callback is active/)
})

test('other paths keep the asset and SPA fallback', async () => {
  for (const path of ['/', '/auth/callback', '/favicon.svg', '/instagram/callback/extra', '/w/qotd']) {
    const { seen, env } = fakeAssets()
    const res = await worker.fetch(new Request(`https://boogoo.media${path}`), env)
    assert.deepEqual(seen, [path])
    assert.equal(await res.text(), `asset ${path}`)
  }
})

test('a non-GET callback is not forwarded to the SPA', async () => {
  const { seen, env } = fakeAssets()
  const res = await worker.fetch(new Request('https://boogoo.media/instagram/callback', { method: 'POST' }), env)
  assert.equal(seen.length, 0)
  assert.equal(res.status, 405)
})
