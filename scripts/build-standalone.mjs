import fs from 'node:fs';
import path from 'node:path';
import esbuild from 'esbuild';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const assetsDir = path.join(distDir, 'assets');

// Copy Vite's compiled Tailwind CSS output to dist/standalone.css
const cssFiles = fs
  .readdirSync(assetsDir)
  .filter((name) => name.endsWith('.css'));

if (cssFiles.length === 0) {
  throw new Error('Expected compiled CSS in dist/assets before running build-standalone.');
}

const combinedCss = cssFiles
  .map((name) => fs.readFileSync(path.join(assetsDir, name), 'utf8'))
  .join('\n');
fs.writeFileSync(path.join(distDir, 'standalone.css'), combinedCss, 'utf8');

// Bundle src/main.tsx into a classic IIFE script so file:// opens without ESM CORS errors.
await esbuild.build({
  entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
  outfile: path.join(distDir, 'standalone.js'),
  bundle: true,
  minify: true,
  format: 'iife',
  jsx: 'automatic',
  target: ['es2020'],
  define: {
    'process.env.NODE_ENV': '"production"'
  },
  plugins: [
    {
      name: 'skip-css-imports',
      setup(build) {
        build.onResolve({ filter: /\.css$/ }, () => ({
          path: 'skipped-css',
          namespace: 'skip-css'
        }));
        build.onLoad({ filter: /.*/, namespace: 'skip-css' }, () => ({
          contents: '',
          loader: 'js'
        }));
      }
    }
  ]
});

console.log('Generated dist/standalone.css and dist/standalone.js for direct file:// opening.');
