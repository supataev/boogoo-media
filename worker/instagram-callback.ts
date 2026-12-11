// Operator redirect for Meta's Instagram API with Unified Login.
// /auth/callback is the Supabase Google return path and is not handled here.
// Do not log the request URL, the authorization code, or the access token.

/** Graph version named by Meta's Unified Login guide (checked 2026-12-11). */
export const GRAPH_VERSION = 'v27.0'

export const REDIRECT_URI = 'https://boogoo.media/instagram/callback'

export const TOKEN_URL = `https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`

const MAX_CODE_CHARS = 4096
const MAX_TOKEN_CHARS = 8192
const MAX_ERROR_CHARS = 2000
const MAX_BODY_CHARS = 100_000
const EXCHANGE_TIMEOUT_MS = 15_000

const ERROR_FIELDS = [
  ['error', 'Error'],
  ['error_reason', 'Reason'],
  ['error_description', 'Description'],
  ['error_code', 'Code'],
  ['error_message', 'Message'],
] as const

export interface InstagramEnv {
  META_APP_ID?: string
  META_APP_SECRET?: string
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export function isInstagramCallbackPath(pathname: string): boolean {
  return pathname === '/instagram/callback' || pathname === '/instagram/callback/'
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export async function handleInstagramCallback(
  request: Request,
  env: InstagramEnv = {},
  fetchImpl: FetchLike = fetch,
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return htmlResponse(405, {
      heading: 'This address only accepts GET.',
      paragraphs: ['Meta sends the Instagram redirect as a GET request.'],
    }, env)
  }

  // HEAD is a health check. Never exchange a code as a side effect of HEAD.
  if (request.method === 'HEAD') {
    return htmlResponse(200, {
      heading: 'Instagram OAuth callback is active.',
      paragraphs: [],
    }, env, { empty: true })
  }

  const url = new URL(request.url)
  const errors = errorRows(url)
  if (errors.length > 0) {
    const paragraphs = ['Meta returned an error instead of an authorization code. Nothing was exchanged.']
    if (url.searchParams.get('error') === 'access_denied') {
      paragraphs.push('The login was cancelled or denied.')
    }
    return htmlResponse(200, {
      heading: 'Instagram authorization did not complete.',
      paragraphs,
      rows: errors,
    }, env)
  }

  const code = url.searchParams.get('code')
  if (!code) {
    return htmlResponse(200, {
      heading: 'Instagram OAuth callback is active.',
      paragraphs: [
        'This address is the redirect URL for the Instagram API with Unified Login.',
        'Register https://boogoo.media/instagram/callback in the Meta app. Google sign-in stays on /auth/callback.',
      ],
    }, env)
  }

  if (code.length > MAX_CODE_CHARS) {
    return htmlResponse(200, {
      heading: 'Authorization code received.',
      paragraphs: ['The code is too long to show or exchange.'],
    }, env)
  }

  const creds = credentials(env)
  if (!creds) {
    const rows: Row[] = [{ label: 'Authorization code', value: code, copy: true }]
    const state = url.searchParams.get('state')
    if (state) rows.push({ label: 'State', value: state, copy: true })
    return htmlResponse(200, {
      heading: 'Authorization code received.',
      paragraphs: [
        'Server-side token exchange activates automatically once META_APP_ID and META_APP_SECRET are set as Cloudflare Worker secrets.',
        'The app secret is never shown on this page. This page does not store the code.',
      ],
      rows,
    }, env)
  }

  let response: Response
  try {
    const body = new URLSearchParams({
      client_id: creds.appId,
      client_secret: creds.appSecret,
      redirect_uri: REDIRECT_URI,
      code,
    })
    response = await fetchImpl(TOKEN_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        accept: 'application/json',
      },
      body,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(EXCHANGE_TIMEOUT_MS),
    })
  } catch {
    return exchangeFailed(env, ['The token request to Meta did not complete.'])
  }

  if (response.status === 0 || (response.status >= 300 && response.status < 400)) {
    return exchangeFailed(env, ['Meta redirected the token request. The exchange was stopped.'])
  }

  let payload: unknown
  try {
    payload = await readPayload(response)
  } catch {
    return exchangeFailed(env, ['Meta returned a response that could not be read.'])
  }

  if (!response.ok) {
    const parsed = readError(payload)
    const paragraphs = [
      parsed?.summary ?? 'Meta refused the code exchange.',
      `Meta responded with HTTP ${response.status}.`,
    ]
    return exchangeFailed(env, paragraphs, parsed?.rows)
  }

  const token = readToken(payload)
  if (!token) {
    return exchangeFailed(env, ['Meta did not return an access token.'])
  }

  const rows: Row[] = []
  if (token.tokenType) rows.push({ label: 'Token type', value: token.tokenType, max: MAX_ERROR_CHARS })
  rows.push({
    label: 'Expires in',
    value: token.expiresIn ? `${token.expiresIn} seconds` : 'Not included',
    max: MAX_ERROR_CHARS,
  })
  rows.push({ label: 'Access token', value: token.token, copy: true, max: MAX_TOKEN_CHARS })

  return htmlResponse(200, {
    heading: 'Access token received.',
    paragraphs: [
      'This page does not store the token. Copy it now. The authorization code cannot be exchanged twice.',
      'Treat the token like a password.',
    ],
    rows,
  }, env)
}

interface Row {
  label: string
  value: string
  copy?: boolean
  max?: number
}

function credentials(env: InstagramEnv): { appId: string; appSecret: string } | null {
  const appId = env.META_APP_ID?.trim() ?? ''
  const appSecret = env.META_APP_SECRET?.trim() ?? ''
  if (!appId || !appSecret) return null
  return { appId, appSecret }
}

function errorRows(url: URL): Row[] {
  const rows: Row[] = []
  for (const [key, label] of ERROR_FIELDS) {
    const value = url.searchParams.get(key)
    if (!value) continue
    rows.push({ label, value, max: MAX_ERROR_CHARS })
  }
  return rows
}

function exchangeFailed(env: InstagramEnv, paragraphs: string[], rows?: Row[]): Response {
  return htmlResponse(502, {
    heading: 'Token exchange failed.',
    paragraphs,
    rows,
  }, env)
}

async function readPayload(response: Response): Promise<unknown> {
  const text = await response.text()
  if (text.length > MAX_BODY_CHARS) throw new Error('too large')
  const trimmed = text.trim()
  if (!trimmed) return null
  const type = response.headers.get('content-type') ?? ''
  if (type.includes('json') || trimmed.startsWith('{')) return JSON.parse(trimmed) as unknown
  return Object.fromEntries(new URLSearchParams(trimmed))
}

function readError(data: unknown): { summary: string; rows: Row[] } | null {
  if (!data || typeof data !== 'object') return null
  const error = (data as { error?: unknown }).error
  if (typeof error === 'string' && error) {
    return { summary: 'Meta refused the code exchange.', rows: [{ label: 'Error', value: error, max: MAX_ERROR_CHARS }] }
  }
  if (!error || typeof error !== 'object') return null
  const record = error as Record<string, unknown>
  const rows: Row[] = []
  pushField(rows, 'Message', record.message)
  pushField(rows, 'Type', record.type)
  pushField(rows, 'Code', record.code)
  pushField(rows, 'Subcode', record.error_subcode)
  if (rows.length === 0) return null
  return { summary: 'Meta refused the code exchange.', rows }
}

function pushField(rows: Row[], label: string, value: unknown) {
  if (typeof value === 'string' && value) rows.push({ label, value, max: MAX_ERROR_CHARS })
  else if (typeof value === 'number' && Number.isFinite(value)) {
    rows.push({ label, value: String(value), max: MAX_ERROR_CHARS })
  }
}

function readToken(data: unknown): { token: string; tokenType: string | null; expiresIn: string | null } | null {
  if (!data || typeof data !== 'object') return null
  const record = data as Record<string, unknown>
  const token = record.access_token
  if (typeof token !== 'string' || token.length === 0 || token.length > MAX_TOKEN_CHARS) return null
  const tokenType = typeof record.token_type === 'string' && record.token_type ? record.token_type : null
  return { token, tokenType, expiresIn: readExpires(record.expires_in) }
}

function readExpires(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value === 'string' && value.trim()) return value.trim()
  return null
}

function htmlResponse(
  status: number,
  parts: { heading: string; paragraphs: string[]; rows?: Row[] },
  env: InstagramEnv,
  options?: { empty?: boolean },
): Response {
  const nonce = crypto.randomUUID()
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'CDN-Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': [
      "default-src 'none'",
      `style-src 'nonce-${nonce}'`,
      `script-src 'nonce-${nonce}'`,
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
      "connect-src 'none'",
      "img-src 'none'",
    ].join('; '),
  })
  if (options?.empty) return new Response(null, { status, headers })

  const secret = env.META_APP_SECRET?.trim() ?? ''
  const safe = (value: string) => escapeHtml(redact(value, secret))
  const rows = (parts.rows ?? []).map((row, index) => {
    const id = `v${index}`
    const shown = clip(row.value, row.max ?? MAX_CODE_CHARS)
    const button = row.copy ? `<button type="button" data-copy="${id}">Copy</button>` : ''
    return `<dt>${safe(row.label)}</dt><dd id="${id}" translate="no">${safe(shown)}</dd>${button}`
  }).join('')
  const paragraphs = parts.paragraphs.map((paragraph) => `<p>${safe(paragraph)}</p>`).join('')
  const list = rows ? `<dl>${rows}</dl>` : ''
  const body = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex">
<title>Instagram OAuth callback · BooGoo</title>
<style nonce="${nonce}">
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; background: #F5F6FA; color: #15171C;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 16px; line-height: 1.45;
  }
  main { max-width: 36rem; margin: 0 auto; padding: 24px 16px 48px; }
  h1 { font-size: 1.375rem; line-height: 1.25; margin: 0 0 12px; }
  p { margin: 0 0 12px; }
  dl { margin: 16px 0; }
  dt { font-size: 0.8rem; font-weight: 650; margin-top: 14px; }
  dd {
    margin: 4px 0 0; padding: 10px 12px; background: #fff; border-radius: 12px;
    overflow-wrap: anywhere; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.85rem;
  }
  button {
    appearance: none; margin-top: 8px; min-height: 44px; padding: 0 16px; border: 0;
    border-radius: 12px; background: #3355E0; color: #fff; font: inherit; font-weight: 650;
  }
  button:focus-visible { outline: 3px solid #15171C; outline-offset: 2px; }
</style>
</head>
<body>
<main>
<h1>${safe(parts.heading)}</h1>
${paragraphs}
${list}
</main>
<script nonce="${nonce}">
document.querySelectorAll("[data-copy]").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var id = btn.getAttribute("data-copy");
    var el = id ? document.getElementById(id) : null;
    var text = el ? (el.textContent || "") : "";
    var done = function (ok) { btn.textContent = ok ? "Copied" : "Select the value and copy"; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    } else {
      done(false);
    }
  });
});
if (location.search || location.hash) history.replaceState(null, "", location.pathname);
</script>
</body>
</html>`

  return new Response(redact(body, secret), { status, headers })
}

function clip(value: string, max: number): string {
  if (value.length <= max) return value
  return `${value.slice(0, max)}…`
}

function redact(value: string, secret: string): string {
  if (secret.length < 8 || !value.includes(secret)) return value
  return value.split(secret).join('[redacted]')
}
