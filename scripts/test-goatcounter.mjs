import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const page = await readFile('worker/page.html', 'utf8');
const config = page.match(/<script id="medicao">([\s\S]*?)<\/script>/);
const loaders = [...page.matchAll(/<script [^>]*src="https:\/\/gc\.zgo\.at\/count\.js"[^>]*>/g)];
assert.equal(loaders.length, 1);
assert.ok(config && config.index < loaders[0].index);
assert.doesNotMatch(loaders[0][0], /data-goatcounter-settings/, 'A configuração do script sobrescreveria o caminho.');

const buttons = [...page.matchAll(/<a [^>]*data-goatcounter-click="apoiar"[^>]*>/g)];
assert.equal(buttons.length, 4);
for (const button of buttons) {
  assert.ok(button.index < config.index);
  assert.match(button[0], /href="https:\/\/www12\.senado\.leg\.br\/ecidadania\/visualizacaoideia\?id=258092"/);
  assert.match(button[0], /rel="noopener noreferrer"/);
}

function measure(search) {
  const links = buttons.map(([html]) => ({
    dataset: {
      goatcounterClick: 'apoiar',
      goatcounterTitle: html.match(/data-goatcounter-title="([^"]+)"/)[1],
      goatcounterNoSession: html.match(/data-goatcounter-no-session="([^"]+)"/)?.[1],
    },
  }));
  const window = {};
  const document = {
    querySelectorAll(selector) {
      assert.equal(selector, '[data-goatcounter-click="apoiar"]');
      return links;
    },
  };
  vm.runInNewContext(config[1], { window, document, location: { search }, URLSearchParams });
  return { settings: window.goatcounter, links };
}

function checkAd(search, expected) {
  const { settings, links } = measure(search);
  assert.equal(settings.path, '/?anuncio=' + expected);
  assert.equal(settings.title, 'Visitas · ' + expected);
  for (const { dataset } of links) {
    assert.equal(dataset.goatcounterClick, 'assinar/' + expected);
    assert.equal(dataset.goatcounterTitle, 'Assinar · ' + expected);
    assert.equal(dataset.goatcounterNoSession, undefined, 'O GoatCounter deve deduplicar por sessão.');
  }
}

checkAd('?anuncio=ig-simulador-01', 'ig-simulador-01');
checkAd('?cidade=2504009&anuncio=ig-passo-a-passo-01&fbclid=abc', 'ig-passo-a-passo-01');
checkAd('?anuncio=ig-simulador-01&utm_source=ig&utm_campaign=123&ad_id=456&cidade=2611606', 'ig-simulador-01');
checkAd('?ad_id=456&utm_campaign=123', '456');
checkAd('?utm_source=ig&utm_campaign=52722844811834', 'ig.52722844811834');
checkAd('?utm_source=ig&utm_campaign=fuso&utm_content=video1', 'ig.fuso.video1');
checkAd('?utm_source=ig&utm_campaign=fuso&utm_content=video2', 'ig.fuso.video2');
checkAd('?campaign=outra', 'outra');
checkAd('?utm_id=789', '789');
checkAd('?cidade=2504009&via=mandar', 'mandar');
checkAd('?anuncio=ig-simulador-01&via=mandar', 'ig-simulador-01');
checkAd('?via=mandar&utm_source=ig&utm_campaign=123', 'mandar');

// Quem recebe o compartilhamento entra pela cidade e é contado como via=mandar, sem herdar o anúncio.
const share = page.match(/\$\('#share'\)\.addEventListener\('click',([\s\S]*?\n\})\);/);
assert.ok(share);
let shared;
const send = vm.runInNewContext(`(${share[1]})`, {
  location: new URL('https://umahoraparaviver.com.br/?anuncio=ig-simulador-01&utm_campaign=123&cidade=2504009'),
  place: { code: 2504009, name: 'Campina Grande' },
  navigator: { share: ({ url }) => { shared = url; } },
  SunCalc: { getTimes: () => ({ sunset: 1050 }) },
  todayBase: () => 0, toLocal: t => t, hhmm: String,
});
await send();
assert.equal(shared, 'https://umahoraparaviver.com.br/?cidade=2504009&via=mandar');
assert.match(page, /<button class="share" id="share"[^>]*data-goatcounter-click="compartilhar"/);

for (const search of ['', '?cidade=2504009', '?utm_source=ig&fbclid=abc&gclid=def',
  '?anuncio=', '?via=', '?anuncio=../x', '?anuncio=nome%40exemplo.com', '?anuncio=' + 'a'.repeat(65)]) {
  const { settings, links } = measure(search);
  assert.equal(settings.path, '/');
  for (const { dataset } of links) {
    assert.equal(dataset.goatcounterClick, 'apoiar');
    assert.equal(dataset.goatcounterNoSession, '1');
  }
}
console.log('Visitas e cliques dos quatro botões verificados com e sem anúncio.');
