// Logo no cabecalho e no rodape (07/12/2026). Sem dependencia e sem rede.
//   node scripts/tests/marca.test.js
//
// O site novo subiu com um circulo vazio no lugar do logo: o css/vidro.css
// desenhava a marca em gradiente e escondia a imagem do rodape.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const css = read('css/vidro.css');

const glyph = css.match(/\.site-nav \.brand \.glyph\{[^}]*\}/);
assert.ok(glyph, 'css/vidro.css sem a regra do logo do cabecalho');
const arquivo = glyph[0].match(/url\("\/([^"]+)"\)/);
assert.ok(arquivo, 'o logo do cabecalho precisa ser a imagem da marca');
assert.ok(fs.existsSync(path.join(ROOT, arquivo[1])), 'arquivo do logo nao existe: ' + arquivo[1]);
assert.ok(!/\.site-footer[^{}]*img[^{}]*\{[^}]*display:\s*none/.test(css), 'o logo do rodape esta escondido');
const MARCA = 'assets/brand/logo-aura.svg';
assert.equal(arquivo[1], MARCA, 'o cabecalho usa a marca dos aneis');
assert.ok(read('js/chrome.js').includes('<img src="/' + MARCA + '" alt="Aura"'), 'rodape sem a imagem do logo');
for (const f of fs.readdirSync(ROOT).filter((n) => n.endsWith('.html'))) {
  const rodape = read(f).match(/<footer[^>]*class="site-footer[\s\S]*?<\/footer>/);
  if (rodape && /<img[^>]*alt="Aura"/.test(rodape[0])) {
    assert.ok(rodape[0].includes('src="/' + MARCA + '"'), f + ': rodape com logo antigo (rode scripts/inject-chrome.py)');
  }
}
assert.equal((read(MARCA).match(/stroke-dasharray/g) || []).length, 4, 'a marca tem 4 aneis, como no topo das paginas');
console.log('ok   - logo no cabecalho e no rodape');
