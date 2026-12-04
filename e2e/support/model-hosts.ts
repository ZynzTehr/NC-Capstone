// e2e/support/model-hosts.ts
// The eight model hosts that ticket 31 names, and the route that records an attempt to reach one.
import type { Page } from '../privacy-guard.ts'

type Context = ReturnType<Page['context']>

export const MODEL_HOSTS = [
  'api.openai.com',
  'api.anthropic.com',
  'generativelanguage.googleapis.com',
  'api.mistral.ai',
  'api.cohere.com',
  'api.groq.com',
  'openrouter.ai',
  'api-inference.huggingface.co',
] as const

/** Aborts every request to a model host and returns the list of addresses it was asked for, filled as they come.
 *  A caller that also counts the contacts its policy blocks passes the list to fill.
 *  The guard's own route already aborts every host but the site's. This one is registered after it, so it runs
 *  first for these hosts, and it only adds the record. */
export async function blockModelHosts(context: Context, attempts: string[] = []): Promise<string[]> {
  await context.route(
    (url) => MODEL_HOSTS.some((host) => url.hostname === host),
    async (route) => {
      attempts.push(route.request().url())
      await route.abort()
    },
  )
  return attempts
}
