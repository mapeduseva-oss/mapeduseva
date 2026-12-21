import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1];
  const isUserOrOrgSite = Boolean(repoName && repoName.endsWith('.github.io'));
  const ciPagesBase =
    process.env.GITHUB_ACTIONS === 'true' && repoName && !isUserOrOrgSite
      ? `/${repoName}/`
      : undefined;
  const base = process.env.VITE_BASE_PATH || ciPagesBase || '/';
  const outDir = process.env.VITE_OUT_DIR || 'dist';

  return {
    base,
    build: {
      outDir,
      emptyOutDir: true,
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into build outDir and generates GitHub Pages SPA helpers (CNAME, .nojekyll, 404.html).
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const resolvedOutDir = path.resolve(import.meta.dirname, outDir);
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const outAssets = path.resolve(resolvedOutDir, 'src/assets');
          if (fs.existsSync(resolvedOutDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, outAssets, {recursive: true, force: true});
          }
          if (fs.existsSync(resolvedOutDir)) {
            fs.writeFileSync(path.join(resolvedOutDir, '.nojekyll'), '');
            const rootCname = path.resolve(import.meta.dirname, 'CNAME');
            if (fs.existsSync(rootCname)) {
              fs.copyFileSync(rootCname, path.join(resolvedOutDir, 'CNAME'));
            }
            const indexHtml = path.join(resolvedOutDir, 'index.html');
            const fallback404 = path.join(resolvedOutDir, '404.html');
            if (fs.existsSync(indexHtml)) {
              fs.copyFileSync(indexHtml, fallback404);
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
