import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

const CANDIDATE_EXTENSIONS = ['.ts', '.tsx', '.mts', '/index.ts', '/index.tsx'];

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      context.parentURL?.startsWith('file:')
    ) {
      const hasKnownExtension = /\.(?:[cm]?[jt]sx?|json)$/i.test(specifier);
      if (!hasKnownExtension) {
        for (const ext of CANDIDATE_EXTENSIONS) {
          const candidateUrl = new URL(`${specifier}${ext}`, context.parentURL);
          if (existsSync(fileURLToPath(candidateUrl))) {
            return nextResolve(candidateUrl.href, context);
          }
        }
      }
    }
    return nextResolve(specifier, context);
  },

  load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    if (
      url.startsWith('file:') &&
      url.includes('/src/') &&
      (url.endsWith('.ts') || url.endsWith('.tsx')) &&
      result.source != null
    ) {
      const text =
        typeof result.source === 'string'
          ? result.source
          : Buffer.from(result.source).toString('utf8');
      if (text.includes('import.meta.env')) {
        return {
          ...result,
          source: text.replaceAll('import.meta.env', '(globalThis.__TEST_VITE_ENV__ ?? {})'),
        };
      }
    }
    return result;
  },
});
