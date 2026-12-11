import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  REDIRECT_URI,
  TOKEN_URL,
  handleInstagramCallback,
  type FetchLike,
  type InstagramEnv,
} from './instagram-callback.ts'

const SECRET = 'META_SECRET_VALUE_9f3a'
const APP_ID = 'BoogooMetaApp'

function assertSecurity(res: Response) {
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer')
  assert.equal(res.headers.get('x-robots-tag'), 'noindex')
  assert.equal(res.headers.get('content-type'), 'text/html; charset=utf-8')
  const csp = res.headers.get('content-security-policy') ?? ''
  assert.match(csp, /default-src 'none'/)
  assert.match(csp, /script-src 'nonce-/)
}

function neverFetch(): FetchLike {
  return async () => {
    throw new Error('fetch should not be called')
  }
}

async function get(
  path: string,
  env: InstagramEnv = {},
  fetchImpl: FetchLike = neverFetch(),
  method = 'GET',
) {
  const res = await handleInstagramCallback(
    new Request(`https://boogoo.media${path}`, { method }),
    env,
    fetchImpl,
  )
  assertSecurity(res)
  return res
}

test('health check with no code or error', async () => {
  const res = await get('/instagram/callback')
  assert.equal(res.status, 200)
  const html = await res.text()
  assert.match(html, /Instagram OAuth callback is active/)
  assert.match(html, /Google sign-in stays on \/auth\/callback/)
  assert.doesNotMatch(html, /Authorization code received/)
  assert.doesNotMatch(html, /<a /)
})

test('Meta error is escaped and does not exchange', async () => {
  const params = new URLSearchParams({
    error: '<script>alert(1)</script>',
    error_reason: '"><img src=x onerror=alert(1)>',
    error_description: 'javascript:alert(1)',
    error_code: "'</dd><script>alert(2)</script>",
    error_message: '</script><script>alert(3)</script>',
  })
  const res = await get(`/instagram/callback?${params}`)
  assert.equal(res.status, 200)
  const html = await res.text()
  assert.match(html, /Instagram authorization did not complete/)
  assert.equal(html.includes('<script>alert'), false)
  assert.equal(html.includes('<img'), false)
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
  assert.match(html, /&quot;&gt;&lt;img src=x onerror=alert\(1\)&gt;/)
  assert.match(html, /&#39;&lt;\/dd&gt;&lt;script&gt;alert\(2\)&lt;\/script&gt;/)
  assert.match(html, /&lt;\/script&gt;&lt;script&gt;alert\(3\)&lt;\/script&gt;/)
})

test('access_denied explains the cancellation and ignores a code', async () => {
  const res = await get('/instagram/callback?error=access_denied&error_reason=user_denied&code=SHOULD_NOT_EXCHANGE')
  assert.equal(res.status, 200)
  const html = await res.text()
  assert.match(html, /The login was cancelled or denied/)
  assert.equal(html.includes('SHOULD_NOT_EXCHANGE'), false)
})

test('code without secrets shows the code and state with a copy button', async () => {
  const code = 'abc"def&<tag>'
  const state = "q'</script><script>alert(1)</script>"
  const params = new URLSearchParams({ code, state })
  const res = await get(`/instagram/callback?${params}`)
  assert.equal(res.status, 200)
  const html = await res.text()
  assert.match(html, /Authorization code received/)
  assert.match(html, /META_APP_ID/)
  assert.match(html, /META_APP_SECRET are set as Cloudflare Worker secrets/)
  assert.match(html, />Copy</)
  assert.match(html, /abc&quot;def&amp;&lt;tag&gt;/)
  assert.match(html, /q&#39;&lt;\/script&gt;&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
  assert.equal(html.includes('<script>alert'), false)
  assert.equal(html.includes('<img'), false)
})

test('a single secret is not enough to exchange', async () => {
  const res = await get('/instagram/callback?code=only-code', { META_APP_ID: APP_ID, META_APP_SECRET: '   ' })
  assert.equal(res.status, 200)
  assert.match(await res.text(), /only-code/)
})

test('a code that is too long is not shown or exchanged', async () => {
  const code = `Z${'a'.repeat(4096)}`
  const res = await get(`/instagram/callback?code=${code}`)
  assert.equal(res.status, 200)
  const html = await res.text()
  assert.match(html, /too long to show or exchange/)
  assert.equal(html.includes(code), false)
})

test('code with secrets exchanges on the server and hides the secret', async () => {
  const calls: { url: string; init?: RequestInit }[] = []
  const fetchImpl: FetchLike = async (url, init) => {
    calls.push({ url, init })
    return new Response(JSON.stringify({
      access_token: 'EAA_TOKEN_VALUE',
      token_type: 'bearer',
      expires_in: 5183944,
    }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  const code = 'abc+def/ghi='
  const res = await get(
    `/instagram/callback?code=${encodeURIComponent(code)}&state=opaque-state`,
    { META_APP_ID: APP_ID, META_APP_SECRET: SECRET },
    fetchImpl,
  )
  assert.equal(res.status, 200)
  assert.equal(calls.length, 1)
  assert.equal(calls[0]?.url, TOKEN_URL)
  assert.equal(calls[0]?.url.includes(SECRET), false)
  assert.equal(calls[0]?.init?.method, 'POST')
  assert.equal(calls[0]?.init?.redirect, 'manual')
  const params = calls[0]?.init?.body
  assert.ok(params instanceof URLSearchParams)
  assert.equal(params.get('client_id'), APP_ID)
  assert.equal(params.get('client_secret'), SECRET)
  assert.equal(params.get('redirect_uri'), REDIRECT_URI)
  assert.equal(params.get('code'), code)
  const html = await res.text()
  assert.match(html, /Access token received/)
  assert.match(html, /EAA_TOKEN_VALUE/)
  assert.match(html, /bearer/)
  assert.match(html, /5183944 seconds/)
  assert.match(html, />Copy</)
  assert.equal(html.includes(SECRET), false)
  assert.equal(html.includes(APP_ID), false)
  assert.equal(html.includes(code), false)
  assert.equal(html.includes('opaque-state'), false)
})

test('form-encoded token responses are accepted', async () => {
  const fetchImpl: FetchLike = async () => new Response(
    'access_token=EAA_FORM&token_type=bearer&expires_in=10',
    { status: 200, headers: { 'content-type': 'application/x-www-form-urlencoded' } },
  )
  const res = await get('/instagram/callback?code=form-code', { META_APP_ID: APP_ID, META_APP_SECRET: SECRET }, fetchImpl)
  const html = await res.text()
  assert.match(html, /EAA_FORM/)
  assert.match(html, /10 seconds/)
})

test('token fields from Meta are escaped', async () => {
  const fetchImpl: FetchLike = async () => new Response(JSON.stringify({
    access_token: 'EAA_OK',
    token_type: '<img src=x onerror=alert(1)>',
    expires_in: '<script>alert(1)</script>',
  }), { status: 200, headers: { 'content-type': 'application/json' } })
  const res = await get('/instagram/callback?code=xss-token', { META_APP_ID: APP_ID, META_APP_SECRET: SECRET }, fetchImpl)
  const html = await res.text()
  assert.equal(html.includes('<img'), false)
  assert.equal(html.includes('<script>alert'), false)
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/)
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
})

test('Meta error JSON is escaped, scrubbed, and does not echo the secret', async () => {
  const fetchImpl: FetchLike = async () => new Response(JSON.stringify({
    error: {
      message: `bad ${SECRET} <b>code</b>`,
      type: 'OAuthException',
      code: 190,
      error_subcode: 123,
    },
  }), { status: 400, headers: { 'content-type': 'application/json' } })
  const res = await get('/instagram/callback?code=spent', { META_APP_ID: APP_ID, META_APP_SECRET: SECRET }, fetchImpl)
  assert.equal(res.status, 502)
  const html = await res.text()
  assert.match(html, /Token exchange failed/)
  assert.match(html, /\[redacted\]/)
  assert.match(html, /&lt;b&gt;code&lt;\/b&gt;/)
  assert.match(html, /OAuthException/)
  assert.match(html, /HTTP 400/)
  assert.equal(html.includes(SECRET), false)
  assert.equal(html.includes('<b>'), false)
})

test('a redirect from Meta is not followed', async () => {
  const fetchImpl: FetchLike = async () => new Response(null, {
    status: 302,
    headers: { location: `https://evil.example/steal?secret=${SECRET}` },
  })
  const res = await get('/instagram/callback?code=redir', { META_APP_ID: APP_ID, META_APP_SECRET: SECRET }, fetchImpl)
  assert.equal(res.status, 502)
  const html = await res.text()
  assert.match(html, /redirected the token request/)
  assert.equal(html.includes('evil.example'), false)
  assert.equal(html.includes(SECRET), false)
})

test('a network failure stays generic', async () => {
  const fetchImpl: FetchLike = async () => {
    throw new Error(`connect ${SECRET} failed`)
  }
  const res = await get('/instagram/callback?code=net', { META_APP_ID: APP_ID, META_APP_SECRET: SECRET }, fetchImpl)
  assert.equal(res.status, 502)
  const html = await res.text()
  assert.match(html, /The token request to Meta did not complete/)
  assert.equal(html.includes(SECRET), false)
  assert.equal(html.includes('connect '), false)
})

test('an unexpected Meta body is not echoed', async () => {
  const fetchImpl: FetchLike = async () => new Response(`nope ${SECRET}`, {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
  const res = await get('/instagram/callback?code=plain', { META_APP_ID: APP_ID, META_APP_SECRET: SECRET }, fetchImpl)
  assert.equal(res.status, 502)
  const html = await res.text()
  assert.match(html, /could not be read/)
  assert.equal(html.includes('nope'), false)
  assert.equal(html.includes(SECRET), false)
})

test('HEAD does not exchange a code', async () => {
  const res = await get(
    '/instagram/callback?code=head-code',
    { META_APP_ID: APP_ID, META_APP_SECRET: SECRET },
    neverFetch(),
    'HEAD',
  )
  assert.equal(res.status, 200)
  assert.equal(await res.text(), '')
})

test('POST is rejected', async () => {
  const res = await get('/instagram/callback?code=post-code', { META_APP_ID: APP_ID, META_APP_SECRET: SECRET }, neverFetch(), 'POST')
  assert.equal(res.status, 405)
  assert.match(await res.text(), /only accepts GET/)
})
