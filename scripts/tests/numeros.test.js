// Numeros da Aura nas paginas (06/12/2026). Sem dependencia e sem rede.
//   node scripts/tests/numeros.test.js
//
// Garante que:
//   - os numeros das paginas e do llms.txt sao os de data/numeros.json (o script
//     scripts/inject-numeros.py nao mudaria nada);
//   - a data de referencia tem no maximo 40 dias (o PR mensal do Leo atualiza o JSON);
//   - as faixas nao tem as palavras proibidas pelo Caio ("recebidos pela Aura",
//     "recuperamos", "ajudamos a receber", "a receber"), nem travessao, nem contagem
//     de lojas, clientes ou assinantes;
//   - todo bloco leva a data "Posicao de dd/mm/aaaa" igual a do JSON.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const dados = JSON.parse(read('data/numeros.json'));

let falhas = 0;
function teste(nome, fn) {
  try { fn(); console.log('ok   - ' + nome); }
  catch (e) { falhas++; console.log('FAIL - ' + nome + '\n       ' + String(e.message).replace(/\n/g, '\n       ')); }
}

const NOMES = ['home', 'sobre', 'roupas', 'llms'];
const ARQUIVOS = { home: 'index.html', sobre: 'sobre.html', roupas: 'sistema-para-loja-de-roupas.html', llms: 'llms.txt' };
// o bloco de crediario entra quando a /sistema-de-crediario for redesenhada; aqui ele ja vale
if (fs.existsSync(path.join(ROOT, 'sistema-de-crediario.html')) && /numeros:crediario:start/.test(read('sistema-de-crediario.html'))) {
  NOMES.push('crediario');
  ARQUIVOS.crediario = 'sistema-de-crediario.html';
}

function bloco(nome) {
  const t = read(ARQUIVOS[nome]);
  const m = t.match(new RegExp('<!-- numeros:' + nome + ':start[^\\n]*-->\\n([\\s\\S]*?)\\n<!-- numeros:' + nome + ':end -->'));
  assert.ok(m, 'faltam os marcadores numeros:' + nome + ' em ' + ARQUIVOS[nome]);
  return m[1];
}
const semTags = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const dataBr = (iso) => iso.split('-').reverse().join('/');

teste('data/numeros.json: a data de referencia tem no maximo 40 dias', () => {
  assert.match(dados.referencia, /^\d{4}-\d{2}-\d{2}$/);
  const dias = (Date.now() - new Date(dados.referencia + 'T12:00:00Z').getTime()) / 86400000;
  assert.ok(dias >= -1, 'a data de referencia esta no futuro: ' + dados.referencia);
  assert.ok(dias <= 40, 'numeros velhos: a referencia e ' + dados.referencia + ' (' + Math.floor(dias) + ' dias). Atualize data/numeros.json e rode python scripts/inject-numeros.py');
});

teste('scripts/inject-numeros.py --check: as paginas e o llms.txt tem os numeros do JSON', () => {
  let py = null;
  for (const c of ['python3', 'python']) {
    const r = spawnSync(c, ['--version'], { encoding: 'utf8' });
    if (!r.error && r.status === 0) { py = c; break; }
  }
  if (!py) { console.log('       (sem python no PATH: conferencia pulada)'); return; }
  const r = spawnSync(py, [path.join(ROOT, 'scripts', 'inject-numeros.py'), '--check'], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  assert.equal(r.status, 0, 'rode: python scripts/inject-numeros.py\n' + r.stdout + r.stderr);
});

for (const nome of NOMES) {
  teste('numeros ' + nome + ': com a data de referencia, sem as palavras proibidas', () => {
    const txt = semTags(bloco(nome));
    assert.ok(txt.includes(dataBr(dados.referencia)), 'sem a data ' + dataBr(dados.referencia));
    for (const proibido of [/recebidos? pela Aura/i, /recuper/i, /ajud\w+ a receber/i, /a receber/i, /—|–/, /\d+\s+(lojas|clientes|assinantes)/i, /\d+\s+(lojistas|empresas)/i]) {
      assert.ok(!proibido.test(txt), nome + ' tem ' + proibido + ': ' + txt);
    }
  });
}

teste('numeros: o JSON inteiro sem as palavras proibidas', () => {
  const tudo = JSON.stringify({ ...dados, _leia: undefined });
  for (const proibido of [/recebidos? pela Aura/i, /recuper/i, /ajud\w+ a receber/i, /a receber/i, /—|–/]) {
    assert.ok(!proibido.test(tudo), 'data/numeros.json tem ' + proibido);
  }
});

teste('numeros: a faixa tem quatro itens, o dos estados primeiro e em destaque', () => {
  const itens = dados.faixa.itens;
  assert.equal(itens.length, 4);
  assert.equal(itens[0].id, 'estados');
  for (const nome of ['home', 'sobre']) {
    const html = bloco(nome);
    assert.equal((html.match(/class="num rv"/g) || []).length, 3, nome + ': tres numeros comuns');
    assert.equal((html.match(/class="num num-dest rv"/g) || []).length, 1, nome + ': um destaque');
    assert.ok(html.indexOf('num-dest') < html.indexOf('class="num rv"'), nome + ': o destaque abre a faixa');
  }
});

teste('numeros: a nota abaixo da faixa traz a data e o "Atualizado todo mes"', () => {
  for (const nome of ['home', 'sobre']) {
    const txt = semTags(bloco(nome));
    assert.match(txt, new RegExp('Posição de ' + dataBr(dados.referencia).replace(/\//g, '\\/') + ', a partir dos registros das lojas na Aura\\. Atualizado todo mês\\.'));
  }
});

teste('llms.txt: a frase datada traz os mesmos numeros do JSON', () => {
  const txt = bloco('llms');
  assert.ok(txt.includes(dataBr(dados.referencia)));
  assert.ok(txt.includes('R$ 1,7 milhão') && txt.includes('21 estados'));
});

if (falhas) { console.log('\n' + falhas + ' falha(s)'); process.exit(1); }
console.log('\ntodos os testes passaram');
