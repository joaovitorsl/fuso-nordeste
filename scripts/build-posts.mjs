// Completa data/posts.json com o texto, o autor e a data de cada post do X, pelo oEmbed
// oficial (publish.x.com). Para incluir um post, acrescente {"url": "link do post"} à lista e
// rode `node scripts/build-posts.mjs`; entradas já preenchidas não são consultadas de novo.
// A página mostra só esses dados, sem carregar nada do X para quem a visita.
import { readFile, writeFile } from 'node:fs/promises';

const FILE = 'data/posts.json';
const data = JSON.parse(await readFile(FILE, 'utf8'));
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
const decode = s => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) =>
  e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENT[e] ?? m);

const seen = new Set();
const posts = [];
for (const p of data.posts) {
  const m = String(p.url).match(/^https:\/\/(?:www\.)?(?:x|twitter)\.com\/(\w{1,15})\/status\/(\d+)/);
  if (!m) throw new Error('Link de post inválido: ' + p.url);
  const url = `https://x.com/${m[1]}/status/${m[2]}`;
  if (seen.has(m[2])) { console.log('Repetido, ignorado:', url); continue; }
  seen.add(m[2]);
  if (p.texto && p.nome && p.autor && p.data) { posts.push({ ...p, url }); continue; }
  const r = await fetch(`https://publish.x.com/oembed?url=${encodeURIComponent(url)}&omit_script=1&dnt=true&lang=en`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`O X respondeu ${r.status} para ${url} (post apagado ou protegido?)`);
  const { html, author_name, author_url } = await r.json();
  const body = html.match(/<p[^>]*>([\s\S]*?)<\/p>/)[1];
  const texto = decode(body.replace(/<br\s*\/?>/g, '\n').replace(/<a[^>]*>(pic\.twitter\.com\/\w+|https:\/\/t\.co\/\w+)<\/a>/g, '').replace(/<[^>]+>/g, ''))
    .replace(/^(@\w+\s+)+/, '')             // respostas: tira as menções do começo
    .replace(/[ \t]+\n/g, '\n').trim();
  const quando = new Date([...html.matchAll(/<a [^>]*>([^<]+)<\/a>/g)].at(-1)[1] + ' 12:00 UTC');
  if (!texto || isNaN(quando)) throw new Error('Não foi possível ler o post ' + url);
  posts.push({ url, nome: decode(author_name), autor: '@' + author_url.split('/').pop(), data: quando.toISOString().slice(0, 10), texto });
  console.log('Lido:', url);
}
await writeFile(FILE, JSON.stringify({ ...data, posts }, null, 2) + '\n');
console.log(`${posts.length} posts em ${FILE}.`);
