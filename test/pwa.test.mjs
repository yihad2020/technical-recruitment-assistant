
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeDraft,draftFields} from '../public/draft.mjs';
import {createServer} from '../src/server.mjs';
const read=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');
test('draft normalization keeps only allowed fields and validates workflow',()=>{
 const d=normalizeDraft({fields:{job:'React',resume:'React',notes:'note',secret:'discard'},rows:[{name:'React',priority:'required',source:'React',extra:'discard'}],stage:'results',step:4,tab:'notes',lang:'es',repoData:{token:'discard'}});
 assert.deepEqual(Object.keys(d.fields),draftFields);assert.equal(d.step,4);assert.equal(d.fields.notes,'note');assert.deepEqual(d.rows,[{name:'React',priority:'required',source:'React'}]);assert.equal(d.repoData,undefined);
 assert.equal(normalizeDraft({stage:'results',step:4}).step,1);
 assert.equal(normalizeDraft({fields:{job:'x',resume:'y'},stage:'results',rows:[{name:''}]}).stage,'requirements');
 assert.equal(normalizeDraft({fields:{job:'x'.repeat(70000)}}).fields.job.length,60000);
});
test('manifest includes real install icons and standalone display',()=>{
 const m=JSON.parse(read('manifest.webmanifest'));assert.equal(m.display,'standalone');assert.equal(m.start_url,'/');assert.deepEqual(m.icons.map(i=>i.sizes),['192x192','512x512']);
 for(const i of m.icons){const png=readFileSync(new URL('../public'+i.src,import.meta.url));assert.equal(png.readUInt32BE(16),parseInt(i.sizes));assert.equal(png.readUInt32BE(20),parseInt(i.sizes));}
});
test('worker caches only static shell, not API requests or forced updates',()=>{
 const sw=read('service-worker.js');assert.match(sw,/url.pathname.startsWith\('\/api\/'\)/);assert.doesNotMatch(sw,/skipWaiting\s*\(/);
 const assets=JSON.parse(sw.match(/const ASSETS=(\[[^\n]+\]);/)[1].replaceAll("'",'"'));assert.ok(assets.every(a=>!a.startsWith('/api/')));
 for(const a of assets){const path=a.split('?')[0];assert.ok(readFileSync(new URL('../public'+(path==='/'?'/index.html':path),import.meta.url)).length>0);}
});
test('PWA endpoints deliver manifest, scripts and PNGs',async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const base='http://127.0.0.1:'+server.address().port;
 for(const [path,type] of [['/manifest.webmanifest','application/manifest+json'],['/service-worker.js','text/javascript'],['/draft.mjs?v=1.1.0','text/javascript'],['/pwa.mjs?v=1.1.0','text/javascript'],['/icon-192.png','image/png'],['/icon-512.png','image/png']]){const res=await fetch(base+path);assert.equal(res.status,200);assert.ok(res.headers.get('content-type').startsWith(type));await res.arrayBuffer();}
 }finally{await new Promise(r=>server.close(r));}
});
