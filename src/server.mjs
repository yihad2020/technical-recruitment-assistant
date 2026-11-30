import http from 'node:http';import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';import {execFile} from 'node:child_process';import {promisify} from 'node:util';
const exec=promisify(execFile);const max=5*1024*1024;const files={
  '/social-preview.jpg':['image/jpeg',()=>readFile(new URL('../public/social-preview.jpg',import.meta.url))],
  '/pdf-extract.mjs':['text/javascript; charset=utf-8',()=>readFile(new URL('../public/pdf-extract.mjs',import.meta.url))],
  '/vendor/pdfjs-6.5.438/pdf.min.mjs':['text/javascript; charset=utf-8',()=>readFile(new URL('../node_modules/pdfjs-dist/build/pdf.min.mjs',import.meta.url))],
  '/vendor/pdfjs-6.5.438/pdf.worker.min.mjs':['text/javascript; charset=utf-8',()=>readFile(new URL('../node_modules/pdfjs-dist/build/pdf.worker.min.mjs',import.meta.url))],
  '/vendor/pdfjs-6.5.438/pdf.renderer.mjs':['text/javascript; charset=utf-8',()=>readFile(new URL('../node_modules/pdfjs-dist/build/pdf.renderer.mjs',import.meta.url))],
  '/manifest.webmanifest':['application/manifest+json; charset=utf-8',()=>readFile(new URL('../public/manifest.webmanifest',import.meta.url))],
  '/service-worker.js':['text/javascript; charset=utf-8',()=>readFile(new URL('../public/service-worker.js',import.meta.url))],
  '/draft.mjs':['text/javascript; charset=utf-8',()=>readFile(new URL('../public/draft.mjs',import.meta.url))],
  '/pwa.mjs':['text/javascript; charset=utf-8',()=>readFile(new URL('../public/pwa.mjs',import.meta.url))],
  '/icon-192.png':['image/png',()=>readFile(new URL('../public/icon-192.png',import.meta.url))],
  '/icon-512.png':['image/png',()=>readFile(new URL('../public/icon-512.png',import.meta.url))],
  '/':['text/html; charset=utf-8',()=>readFile(new URL('../public/index.html',import.meta.url))],
  '/styles.css':['text/css; charset=utf-8',()=>readFile(new URL('../public/styles.css',import.meta.url))],
  '/app.mjs':['text/javascript; charset=utf-8',()=>readFile(new URL('../public/app.mjs',import.meta.url))],
  '/analysis.mjs':['text/javascript; charset=utf-8',()=>readFile(new URL('../public/analysis.mjs',import.meta.url))],
  '/appearance.mjs':['text/javascript; charset=utf-8',()=>readFile(new URL('../public/appearance.mjs',import.meta.url))],
  '/mountains.svg':['image/svg+xml',()=>readFile(new URL('../public/mountains.svg',import.meta.url))],
  '/bg-mountains.svg':['image/svg+xml',()=>readFile(new URL('../public/bg-mountains.svg',import.meta.url))],
  '/bg-clouds.svg':['image/svg+xml',()=>readFile(new URL('../public/bg-clouds.svg',import.meta.url))],
  '/bg-waves.svg':['image/svg+xml',()=>readFile(new URL('../public/bg-waves.svg',import.meta.url))],
  '/bg-topography.svg':['image/svg+xml',()=>readFile(new URL('../public/bg-topography.svg',import.meta.url))],
  '/bg-grid.svg':['image/svg+xml',()=>readFile(new URL('../public/bg-grid.svg',import.meta.url))],
  '/favicon.ico':['image/png',()=>readFile(new URL('../public/icon-192.png',import.meta.url))],
  '/favicon.png':['image/png',()=>readFile(new URL('../public/icon-192.png',import.meta.url))]
};
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
function fail(message,status=400){return Object.assign(new Error(message),{status});}
async function readBody(req){if(Number(req.headers['content-length'])>max)throw fail('File exceeds 5 MB.',413);const parts=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>max)throw fail('File exceeds 5 MB.',413);parts.push(chunk);}return Buffer.concat(parts);}
const decodeXml=s=>s.replace(/&(?:lt|gt|amp|quot|apos|#\d+|#x[\da-fA-F]+);/g,e=>{const map={'&lt;':'<','&gt;':'>','&amp;':'&','&quot;':'"','&apos;':"'"};if(map[e])return map[e];const cp=e.startsWith('&#x')?parseInt(e.slice(3,-1),16):Number(e.slice(2,-1));return cp>=0&&cp<=0x10ffff?String.fromCodePoint(cp):'';});
export async function extractDocument(buffer,type){if(type==='pdf'&&!buffer.subarray(0,5).equals(Buffer.from('%PDF-')))throw fail('Invalid PDF.');if(type==='docx'&&!buffer.subarray(0,4).equals(Buffer.from([80,75,3,4])))throw fail('Invalid DOCX.');if(!['pdf','docx'].includes(type))throw fail('Unsupported document type.');const dir=await mkdtemp(join(tmpdir(),'recruit-doc-'));try{const path=join(dir,'input.'+type);await writeFile(path,buffer,{mode:0o600});let text;if(type==='pdf'){const result=await exec('pdftotext',['-layout','-enc','UTF-8',path,'-'],{timeout:8000,maxBuffer:1024*1024});text=result.stdout;}else{const result=await exec('unzip',['-p',path,'word/document.xml'],{timeout:8000,maxBuffer:1024*1024});text=decodeXml(result.stdout.replace(/<w:tab\b[^>]*\/>/g,'\t').replace(/<w:br\b[^>]*\/>/g,'\n').replace(/<\/w:p>/g,'\n').replace(/<[^>]*>/g,''));}if(!text.trim())throw fail('No readable text. Scanned PDFs need OCR; paste the text instead.',422);return text.trim();}catch(e){if(e.status)throw e;if(e.code==='ENOENT')throw fail('Document extractor unavailable. Paste text instead.',503);throw fail('Document could not be read. Try a text-based file or paste text.',422);}finally{await rm(dir,{recursive:true,force:true});}}
export function parseRepository(value){let u;try{u=new URL(value);}catch{throw fail('Use a valid public GitHub repository URL.');}if(u.protocol!=='https:'||u.hostname!=='github.com'||u.port||u.username||u.password||u.search||u.hash)throw fail('Use https://github.com/owner/repository.');const m=u.pathname.match(/^\/([A-Za-z0-9-]{1,39})\/([A-Za-z0-9_.-]{1,100})\/?$/);if(!m||['.','..'].includes(m[2]))throw fail('Use https://github.com/owner/repository.');return [m[1],m[2].replace(/\.git$/,'')];}
export async function repository(value,fetcher=fetch){const [owner,name]=parseRepository(value);const base=`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;const headers={'Accept':'application/vnd.github+json','User-Agent':'technical-recruitment-assistant','X-GitHub-Api-Version':'2022-11-28'};const get=async url=>{const r=await fetcher(url,{headers,redirect:'error',signal:AbortSignal.timeout(6000)});if(!r.ok)throw fail(r.status===404?'Public repository not found.':'GitHub API unavailable or rate limited.',502);return r.json();};const data=await get(base);if(data.private!==false)throw fail('Only public repositories are supported.');const langs=await get(base+'/languages');return {fullName:String(data.full_name??owner+'/'+name),url:`https://github.com/${owner}/${name}`,description:String(data.description??'').slice(0,500),languages:Object.keys(langs).slice(0,15)};}
const requests=new Map();let active=0;const limit=Number(process.env.REQUESTS_PER_MINUTE)||12;
export async function handleRequest(req,res){res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; worker-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");try{const url=new URL(req.url,'http://localhost');if(req.method==='GET'&&Object.hasOwn(files,url.pathname)){const [type,load]=files[url.pathname];const body=await load();res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});return res.end(body);}if(req.method==='GET'){
 const cmap=url.pathname.match(/^\/vendor\/pdfjs-6\.5\.438\/cmaps\/([A-Za-z0-9_-]+\.bcmap)$/);
 const font=url.pathname.match(/^\/vendor\/pdfjs-6\.5\.438\/standard_fonts\/([A-Za-z0-9_-]+\.(?:pfb|ttf|otf))$/);
 if(cmap||font){
  try{const body=cmap?await readFile(new URL('../node_modules/pdfjs-dist/cmaps/'+cmap[1],import.meta.url)):await readFile(new URL('../node_modules/pdfjs-dist/standard_fonts/'+font[1],import.meta.url));
   res.writeHead(200,{'Content-Type':'application/octet-stream','Cache-Control':'public, max-age=86400'});return res.end(body);
  }catch(e){if(e.code==='ENOENT')return json(res,404,{error:'PDF resource not found'});throw e;}
 }
}
if(!['/api/extract','/api/repository'].includes(url.pathname))return json(res,404,{error:'Not found'});if(req.headers['sec-fetch-site']==='cross-site')return json(res,403,{error:'Cross-site requests are not allowed.'});const now=Date.now(),key=req.socket.remoteAddress??'unknown';for(const [k,v] of requests)if(v.until<now)requests.delete(k);const rec=requests.get(key)??{count:0,until:now+60000};if(++rec.count>limit||active>=4)return json(res,429,{error:'Too many requests. Try again shortly.'});requests.set(key,rec);active++;try{if(req.method==='POST'&&url.pathname==='/api/extract'){const buffer=await readBody(req);return json(res,200,{text:await extractDocument(buffer,url.searchParams.get('type'))});}if(req.method==='GET'&&url.pathname==='/api/repository')return json(res,200,await repository(url.searchParams.get('url')));return json(res,405,{error:'Method not allowed'});}finally{active--;}}catch(e){if(!res.headersSent)json(res,e.status??500,{error:e.status?e.message:'Request could not be completed.'});else res.end();}}
export function createServer(){return http.createServer(handleRequest);}
// Vercel invokes the default export; importing this module never opens a listening socket.
export default handleRequest;
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){const port=Number(process.env.PORT)||3000;const server=createServer();server.requestTimeout=15000;server.headersTimeout=10000;server.listen(port,'0.0.0.0',()=>console.log(`Recruitment assistant: http://localhost:${port}`));}
