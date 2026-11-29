// Calcula o horizonte de cada uma das 751 sedes municipais a partir do relevo real (SRTM,
// pelos Terrain Tiles da AWS), marca os municípios defrontantes com o mar e o bioma
// predominante (Caatinga ou Mata Atlântica), ambos do IBGE.
// Grava data/horizontes.json, que o build embute na página.
// Rodar só quando quiser atualizar esses dados. Os blocos baixados ficam em cache no
// diretório temporário do sistema.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateSync, inflateRawSync } from 'node:zlib';

const Z = 10, N = 2 ** Z;                       // ~150 m por pixel nesta latitude
const AZ = Array.from({ length: 25 }, (_, i) => 90 + i * 7.5); // de leste (90°) a oeste (270°), olhando para o sul
const DIST = [0.4, 0.8, 1.2, 1.7, 2.3, 3, 3.8, 4.7, 5.7, 7, 8.5, 10, 12, 14.5, 17, 20, 24, 28, 33, 39, 46, 54]; // km
const NEAR = 3;                                 // km: até aqui é o relevo "de perto"
const R = 6371e3 * 7 / 6;                       // raio da Terra com refração atmosférica padrão
// Cada ângulo vira um caractere de A64 (64 níveis), mais finos perto de zero: graus = (nível/63)² × MAX
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', MAX = 12;
const enc = deg => A64[Math.round(Math.sqrt(Math.min(1, Math.max(0, deg) / MAX)) * 63)];
const CACHE = join(tmpdir(), 'fuso-nordeste-terrarium');
await mkdir(CACHE, { recursive: true });

function decodePng(buf) {
  let p = 8, w, h, ct, idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ct = data[9]; if (data[8] !== 8 || data[12]) throw new Error('PNG não suportado'); }
    else if (type === 'IDAT') idat.push(data);
    p += 12 + len;
  }
  const bpp = { 2: 3, 6: 4 }[ct]; if (!bpp) throw new Error('PNG não suportado: tipo ' + ct);
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = new Uint8Array(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, row = y * stride, prev = row - stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[row + x - bpp] : 0, b = y ? out[prev + x] : 0, c = x >= bpp && y ? out[prev + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[row + x] = v;
    }
  }
  const elev = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) elev[i] = out[i * bpp] * 256 + out[i * bpp + 1] + out[i * bpp + 2] / 256 - 32768;
  return elev;
}

const tiles = new Map();
async function tile(x, y) {
  const key = x + '/' + y;
  if (!tiles.has(key)) tiles.set(key, (async () => {
    const file = join(CACHE, `${Z}-${x}-${y}.png`);
    let buf = await readFile(file).catch(() => null);
    if (!buf) {
      const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`Terrain Tiles respondeu ${r.status} para ${key}`);
      buf = Buffer.from(await r.arrayBuffer());
      await writeFile(file, buf);
    }
    return decodePng(buf);
  })());
  return tiles.get(key);
}
function pixel(lat, lon) {
  const s = Math.sin(lat * Math.PI / 180);
  return [(lon + 180) / 360 * N * 256, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * N * 256];
}
async function elevation(lat, lon) { // bilinear
  const [px, py] = pixel(lat, lon), x0 = Math.floor(px - .5), y0 = Math.floor(py - .5), fx = px - .5 - x0, fy = py - .5 - y0;
  const at = async (x, y) => (await tile(x >> 8, y >> 8))[(y & 255) * 256 + (x & 255)];
  const [a, b, c, d] = await Promise.all([at(x0, y0), at(x0 + 1, y0), at(x0, y0 + 1), at(x0 + 1, y0 + 1)]);
  return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy;
}
const dest = (lat, lon, az, km) => { // aproximação plana, suficiente até 60 km
  const r = az * Math.PI / 180;
  return [lat + km * Math.cos(r) / 111.2, lon + km * Math.sin(r) / (111.2 * Math.cos(lat * Math.PI / 180))];
};

// Municípios defrontantes com o mar, IBGE 2024 (planilha .ods, que é um zip)
const MAR_URL = 'https://geoftp.ibge.gov.br/organizacao_do_territorio/estrutura_territorial/municipios_defrontantes_com_o_mar/2024/Municipios_Defrontantes_com_o_Mar_2024.ods';
function unzipEntry(zip, name) {
  let p = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = zip.readUInt16LE(p + 10); p = zip.readUInt32LE(p + 16);
  for (let i = 0; i < count; i++) {
    const method = zip.readUInt16LE(p + 10), size = zip.readUInt32LE(p + 20), nl = zip.readUInt16LE(p + 28);
    const el = zip.readUInt16LE(p + 30), cl = zip.readUInt16LE(p + 32), local = zip.readUInt32LE(p + 42);
    if (zip.toString('utf8', p + 46, p + 46 + nl) === name) {
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28), data = zip.subarray(start, start + size);
      return method ? inflateRawSync(data) : data;
    }
    p += 46 + nl + el + cl;
  }
  throw new Error(name + ' não encontrado');
}
const ods = Buffer.from(await (await fetch(MAR_URL, { signal: AbortSignal.timeout(30000) })).arrayBuffer());
const costeiros = new Set([...unzipEntry(ods, 'content.xml').toString('utf8').matchAll(/<text:p>(\d{7})<\/text:p>/g)].map(m => Number(m[1])));

// Bioma predominante por município, IBGE 2024 (CSV com ponto e vírgula)
const BIOMA_URL = 'https://geoftp.ibge.gov.br/informacoes_ambientais/estudos_ambientais/biomas/documentos/Bioma_Predominante_por_Municipio_2024.csv';
const biomas = new Map((await (await fetch(BIOMA_URL, { signal: AbortSignal.timeout(30000) })).text())
  .split('\n').map(l => l.trim()).slice(1).filter(Boolean).map(l => l.split(';')).map(([code, , , bioma]) => [Number(code), bioma]));

const { cidades } = JSON.parse(await readFile('data/cidades.json', 'utf8'));
const out = {};
let feitas = 0;
for (const [code, nome, , lat, lon] of cidades) {
  const h0 = await elevation(lat, lon) + 2;
  const mar = costeiros.has(code), bioma = biomas.get(code);
  if (!mar && bioma !== 'Caatinga' && bioma !== 'Mata Atlântica') throw new Error(`Bioma inesperado para ${nome}: ${bioma}`);
  const longe = [], perto = [];
  for (const az of AZ) {
    let far = 0, near = 0;
    for (const km of DIST) {
      const d = km * 1000, e = Math.max(0, await elevation(...dest(lat, lon, az, km)));
      const ang = Math.atan2(e - h0 - d * d / (2 * R), d) * 180 / Math.PI;
      if (ang > far) far = ang;
      if (km <= NEAR && ang > near) near = ang;
    }
    longe.push(enc(far));
    perto.push(enc(near));
  }
  out[code] = mar ? 'm' : (bioma === 'Caatinga' ? 'c' : 'a') + longe.join('') + perto.join('');
  if (++feitas % 50 === 0) console.log(`${feitas}/${cidades.length} (${nome})`);
}
await writeFile('data/horizontes.json', JSON.stringify({
  fonte: 'Relevo SRTM (NASA) pelos Terrain Tiles da AWS, com curvatura e refração; mar: IBGE, Municípios Defrontantes com o Mar 2024; bioma: IBGE, Bioma Predominante por Município 2024',
  formato: `por cidade, "m" (mar) ou "c"/"a" (Caatinga/Mata Atlântica) seguido de ${AZ.length} caracteres do horizonte inteiro e ${AZ.length} do relevo até ${NEAR} km; graus = (posição em A64 / 63)² × ${MAX}`,
  A64, max: MAX, azimutes: AZ, horizontes: out,
}) + '\n');
const costa = Object.values(out).filter(v => v === 'm').length;
console.log(`Horizontes de ${feitas} cidades gravados (${costa} defrontantes com o mar).`);
