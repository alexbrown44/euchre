import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { guidePage } from './scripts/guide-page.ts';

/**
 * propereuchre.com/guide/: the strategy guide as a plain page that search engines can read,
 * made from STRATEGY_GUIDE.md on every build (see scripts/guide-page.ts).
 */
function guidePagePlugin(): Plugin {
  let root = '';
  return {
    name: 'guide-page',
    apply: 'build',
    configResolved(config) {
      root = config.root;
    },
    generateBundle(_options, bundle) {
      const css = Object.values(bundle).find((f) => f.type === 'asset' && f.fileName.endsWith('.css'));
      if (!css) this.error('guide-page: no stylesheet in the build');
      const source = readFileSync(`${root}/../STRATEGY_GUIDE.md`, 'utf8');
      const today = new Date().toISOString().slice(0, 10);
      this.emitFile({ type: 'asset', fileName: 'guide/index.html', source: guidePage(source, '/' + css.fileName, today) });
    },
  };
}

// The engine lives next to the app (../engine), so the dev server may read files there.
export default defineConfig({
  plugins: [react(), guidePagePlugin()],
  server: { fs: { allow: ['..'] } },
});
