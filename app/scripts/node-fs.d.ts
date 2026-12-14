// The one Node function vite.config.ts uses (the app has no Node types, on purpose: it runs in browsers).
declare module 'node:fs' {
  export function readFileSync(path: string, encoding: 'utf8'): string;
}
