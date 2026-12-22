import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';

let html=await readFile('worker/page.html','utf8');
function change(before,after){if(!html.includes(before))throw new Error('Trecho esperado ausente: '+before.slice(0,60));html=html.replaceAll(before,()=>after)}
change('/*SUN_CALC_LIBRARY*/',await readFile('vendor/suncalc.js','utf8'));
const cidades=JSON.parse(await readFile('data/cidades.json','utf8'));
if(!Array.isArray(cidades.cidades)||cidades.cidades.length<700)throw new Error('Lista de cidades incompleta.');
change("/*CIDADES*/{cidades:[[2611606,'Recife','PE',-8.0632,-34.8711]]}",JSON.stringify({cidades:cidades.cidades}));
const populacao=JSON.parse(await readFile('data/populacao.json','utf8')),estados=JSON.parse(await readFile('data/estados.json','utf8'));
if(Object.keys(populacao.populacao).length!==cidades.cidades.length)throw new Error('População não cobre todas as cidades.');
change('/*POPULACAO*/{}',JSON.stringify(populacao.populacao));
change('/*ESTADOS*/[]',JSON.stringify(estados.aneis));
const horizontes=JSON.parse(await readFile('data/horizontes.json','utf8')).horizontes;
if(cidades.cidades.some(c=>!horizontes[c[0]]))throw new Error('Horizonte não cobre todas as cidades.');
change('/*HORIZONTES*/{}',JSON.stringify(horizontes));
const videos=JSON.parse(await readFile('data/videos.json','utf8')).videos;
for(const v of videos)if(!/^https:\/\/www\.instagram\.com\/(reel|p)\/[\w-]+\/?$/.test(v.url)||!/^@[\w.]+$/.test(v.autor))throw new Error('Vídeo inválido em data/videos.json: '+JSON.stringify(v));
change('/*VIDEOS*/[]',JSON.stringify(videos.map(v=>({url:v.url.replace(/\/?$/,'/'),autor:v.autor}))));
const posts=JSON.parse(await readFile('data/posts.json','utf8')).posts;
for(const p of posts)if(!/^https:\/\/x\.com\/\w{1,15}\/status\/\d+$/.test(p.url)||!/^@\w{1,15}$/.test(p.autor)||!/^\d{4}-\d{2}-\d{2}$/.test(p.data)||!p.nome||!p.texto||p.texto.length>1200)throw new Error('Post incompleto em data/posts.json (rode node scripts/build-posts.mjs): '+p.url);
// "<" escapado: o texto de um post não pode fechar o <script> em que está embutido
change('/*POSTS*/[]',JSON.stringify(posts.map(({url,nome,autor,data,texto})=>({url,nome,autor,data,texto}))).replace(/</g,'\\u003c'));
const history=JSON.parse(await readFile('data/history.json','utf8'));
if(!Array.isArray(history.pontos)||!history.pontos.length)throw new Error('Não há medições verificadas para publicar.');
const latest=history.pontos.at(-1);
await mkdir('public/data',{recursive:true});
await writeFile('public/index.html',html,'utf8');
await copyFile('data/history.json','public/data/history.json');
await writeFile('public/data/current.json',JSON.stringify({apoios:latest.count,consultadoEm:new Date(latest.observed_at*1000).toISOString(),historicoDisponivel:true})+'\n','utf8');
// og.jpg vai nas prévias (o WhatsApp pede menos de 600 KB); og.png fica para links antigos
await copyFile('worker/og.jpg','public/og.jpg');
await copyFile('worker/og.png','public/og.png');
for(const name of ['favicon.ico','favicon.svg','favicon-192.png','apple-touch-icon.png'])await copyFile('worker/'+name,'public/'+name);
// para os buscadores: o endereço canônico e a única página do site
const SITE='https://umahoraparaviver.com.br/';
await writeFile('public/robots.txt',`User-agent: *
Allow: /
Sitemap: ${SITE}sitemap.xml
`);
await writeFile('public/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE}</loc></url></urlset>
`);
await writeFile('public/.nojekyll','');
console.log('GitHub Pages gerado. Última medição:',latest.count);
