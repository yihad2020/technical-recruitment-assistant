
import test from 'node:test';import assert from 'node:assert/strict';
import {extractPdfText,pageText} from '../public/pdf-extract.mjs';
import {createServer} from '../src/server.mjs';
test('PDF text preserves page line breaks',()=>{assert.equal(pageText([{str:'React',hasEOL:false},{str:'developer',hasEOL:true},{str:'TypeScript'}]),'React developer\nTypeScript');});
test('PDF extracts text locally and destroys loading task',async()=>{
 let destroyed=false,opts;
 const file=new Blob(['%PDF-1.7']);
 const load=async()=>({getDocument:o=>{opts=o;return {promise:Promise.resolve({numPages:2,getPage:async i=>({getTextContent:async()=>({items:[{str:'Page '+i}]}),cleanup(){}})}),destroy:async()=>{destroyed=true;}}}});
 assert.equal(await extractPdfText(file,{load}),'Page 1\n\nPage 2');assert.ok(opts.data instanceof Uint8Array);assert.equal(opts.isEvalSupported,false);assert.equal(destroyed,true);
});
test('scanned or password protected PDF gives meaningful error',async()=>{
 const file=new Blob(['%PDF']);
 const load=async()=>({getDocument:()=>({promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:[]})})}),destroy:async()=>{}})});
 await assert.rejects(extractPdfText(file,{load}),/No selectable text/);
 const password=async()=>({getDocument:()=>({promise:Promise.reject(Object.assign(new Error('password'),{name:'PasswordException'})),destroy:async()=>{}})});
 await assert.rejects(extractPdfText(file,{load:password}),/Password-protected/);
});
test('PDF reader endpoints deliver JavaScript from the installed dependency',async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 const base='http://127.0.0.1:'+server.address().port;
 for(const path of ['/pdf-extract.mjs?v=1.1.1','/vendor/pdfjs-6.5.438/pdf.min.mjs','/vendor/pdfjs-6.5.438/pdf.worker.min.mjs','/vendor/pdfjs-6.5.438/pdf.renderer.mjs']){
 const r=await fetch(base+path);assert.equal(r.status,200,path);assert.match(r.headers.get('content-type'),/javascript/);assert.ok((await r.arrayBuffer()).byteLength>0);}
 }finally{await new Promise(r=>server.close(r));}
});
