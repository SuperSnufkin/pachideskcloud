import { build } from 'esbuild'; import fs from 'node:fs'; import crypto from 'node:crypto';
fs.rmSync('docs', { recursive: true, force: true }); fs.cpSync('static', 'docs', { recursive: true });
await build({ entryPoints: { app: 'src/main.js', telegram: 'src/telegram.js', code: 'src/codemirror.js', peer: 'src/peer.js' }, outdir: 'docs', bundle: true, format: 'esm', target: 'es2022', minify: true, legalComments: 'linked', external: ['node:*'], logLevel: 'warning' });
fs.copyFileSync('node_modules/@mtcute/wasm/mtcute.wasm', 'docs/mtcute.wasm'); for (const [a, b] of [['pdfjs-dist/build/pdf.min.mjs', 'pdf.js'], ['pdfjs-dist/build/pdf.worker.min.mjs', 'pdf.worker.js'], ['pdfjs-dist/wasm/openjpeg.wasm', 'openjpeg.wasm'], ['pdfjs-dist/wasm/jbig2.wasm', 'jbig2.wasm'], ['pdfjs-dist/wasm/qcms_bg.wasm', 'qcms_bg.wasm'], ['libraw-wasm/dist/libraw.wasm', 'libraw.wasm']]) fs.copyFileSync('node_modules/' + a, 'docs/' + b);
fs.writeFileSync('docs/raw-worker.js', fs.readFileSync('node_modules/libraw-wasm/dist/worker.js', 'utf8').replaceAll('worker.js', 'raw-worker.js').replace(/\/\/# sourceMappingURL.*/, ''));
fs.writeFileSync('docs/.nojekyll', '');
const h = crypto.createHash('sha256'); for (const f of ['app.js', 'telegram.js', 'code.js', 'peer.js', 'pdf.js', 'raw-worker.js', 'manifest.webmanifest', 'style.css', 'index.html', 'runner.html']) h.update(fs.readFileSync('docs/' + f));
fs.writeFileSync('docs/sw.js', fs.readFileSync('static/sw.js', 'utf8').replace('__BUILD__', h.digest('hex').slice(0, 12)));
