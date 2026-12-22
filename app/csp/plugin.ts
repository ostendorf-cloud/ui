// SPDX-License-Identifier: Apache-2.0

// A Vite plugin that swaps the modules which write styles the policy of a static site blocks:
// `style-src 'self'` without 'unsafe-inline'. The upstream components stay unedited.
import { realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

// The layer ships its source, and pnpm links packages, so both sides are compared as real paths.
const own = (path: string) => realpathSync(fileURLToPath(new URL(path, import.meta.url)))

interface Resolver {
  resolve(
    source: string,
    importer: string | undefined,
    options: object,
  ): Promise<{ id: string } | null>
}

export function cspReplacements() {
  const unovisCss = createRequire(import.meta.url).resolve('@unovis/ts/styles/css')
  const replacements = new Map([
    [own('../components/ui/chart/ChartStyle.vue'), own('./ChartStyle.vue')],
    [own('../components/ui/chart/utils.ts'), own('./chart-utils.ts')],
    [realpathSync(unovisCss), own('./unovis-css.ts')],
  ])
  return {
    name: 'ui-csp-replacements',
    enforce: 'pre' as const,
    async resolveId(this: Resolver, source: string, importer: string | undefined, options: object) {
      // unovis imports its style module in three spellings, one of them is `./css.js`.
      if (!/(?:ChartStyle\.vue|\/utils|\/css(?:\.js)?)$/.test(source)) return
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true })
      if (!resolved) return
      return replacements.get(resolved.id.split('?')[0]!)
    },
  }
}
