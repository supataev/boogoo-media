import { handleInstagramCallback, isInstagramCallbackPath, type InstagramEnv } from './instagram-callback.ts'

export interface Env extends InstagramEnv {
  ASSETS: { fetch(request: Request): Promise<Response> }
}

// run_worker_first only invokes this script for /instagram/callback.
// Any other path that still arrives here is served as a static asset or the SPA shell.
export const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const pathname = new URL(request.url).pathname
    if (isInstagramCallbackPath(pathname)) return handleInstagramCallback(request, env)
    return env.ASSETS.fetch(request)
  },
}

export default worker
