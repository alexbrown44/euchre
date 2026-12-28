import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { guidePage } from './scripts/guide-page.ts';
import { rulesPage } from './scripts/rules-page.tsx';
import { learnPage } from './scripts/learn-page.tsx';
import { goingAlonePage } from './scripts/going-alone-page.tsx';
import { historyPage } from './scripts/history-page.tsx';

/**
 * Pages of their own that search engines can read, made on every build: propereuchre.com/guide/
 * from STRATEGY_GUIDE.md (scripts/guide-page.ts), and /rules/, /learn/ and /going-alone/ from the
 * app's own pages (scripts/rules-page.tsx, learn-page.tsx, going-alone-page.tsx). /history/ is written
 * in scripts/history-page.tsx.
 */
function sitePagesPlugin(): Plugin {
  let root = '';
  return {
    name: 'site-pages',
    apply: 'build',
    configResolved(config) {
      root = config.root;
    },
    generateBundle(_options, bundle) {
      const css = Object.values(bundle).find((f) => f.type === 'asset' && f.fileName.endsWith('.css'));
      if (!css) this.error('site-pages: no stylesheet in the build');
      const source = readFileSync(`${root}/../STRATEGY_GUIDE.md`, 'utf8');
      const today = new Date().toISOString().slice(0, 10);
      this.emitFile({ type: 'asset', fileName: 'guide/index.html', source: guidePage(source, '/' + css.fileName, today) });
      this.emitFile({ type: 'asset', fileName: 'rules/index.html', source: rulesPage('/' + css.fileName, today) });
      this.emitFile({ type: 'asset', fileName: 'learn/index.html', source: learnPage('/' + css.fileName, today) });
      this.emitFile({ type: 'asset', fileName: 'going-alone/index.html', source: goingAlonePage('/' + css.fileName, today) });
      this.emitFile({ type: 'asset', fileName: 'history/index.html', source: historyPage('/' + css.fileName, today) });
    },
  };
}

// The engine lives next to the app (../engine), so the dev server may read files there.
export default defineConfig({
  plugins: [react(), sitePagesPlugin()],
  server: { fs: { allow: ['..'] } },
});
