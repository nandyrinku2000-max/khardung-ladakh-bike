const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');

async function build() {
  const outDir = path.join(__dirname, 'dist');
  fs.mkdirSync(outDir, { recursive: true });

  const result = await esbuild.build({
    entryPoints: [path.join(__dirname, 'src/main.js')],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2020'],
    write: false,
  });

  const jsCode = result.outputFiles[0].text;
  const cssCode = fs.readFileSync(path.join(__dirname, 'src/styles.css'), 'utf8');
  const htmlTemplate = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');

  const safeJs = jsCode.replace(/<\/script>/gi, '<\\/script>');
  const bundledHtml = htmlTemplate
    .replace('<link rel="stylesheet" href="src/styles.css" />', () => `<style>\n${cssCode}\n</style>`)
    .replace('<script type="module" src="src/main.js"></script>', () => `<script>\n${safeJs}\n</script>`);

  fs.writeFileSync(path.join(outDir, 'index.html'), bundledHtml, 'utf8');
  const docsDir = path.join(__dirname, 'docs');
  fs.mkdirSync(docsDir, { recursive: true });
  fs.writeFileSync(path.join(docsDir, 'index.html'), bundledHtml, 'utf8');

  const assetsSrc = path.join(__dirname, 'assets');
  if (fs.existsSync(assetsSrc)) {
    fs.cpSync(assetsSrc, path.join(outDir, 'assets'), { recursive: true, force: true });
    fs.cpSync(assetsSrc, path.join(docsDir, 'assets'), { recursive: true, force: true });
  }

  const sizeKb = Math.round(Buffer.byteLength(bundledHtml, 'utf8') / 1024);
  console.log(`Built dist/index.html & docs/index.html (${sizeKb} KB JS/HTML + synced real PBR/HDRI assets/)`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
