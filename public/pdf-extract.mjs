
const base='/vendor/pdfjs-6.5.438/';
let library;
async function loadPdf(){
 if(!library)library=import(base+'pdf.min.mjs').then(pdf=>{
  pdf.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';
  if('rendererSrc' in pdf.GlobalWorkerOptions)pdf.GlobalWorkerOptions.rendererSrc=base+'pdf.renderer.mjs';
  return pdf;
 }).catch(error=>{library=null;throw error;});
 return library;
}
export function pageText(items){
 let output='';
 for(const item of items){
  if(typeof item.str!=='string')continue;
  if(item.str){if(output&&!/\s$/.test(output)&&!/^\s/.test(item.str))output+=' ';output+=item.str;}
  if(item.hasEOL)output+='\n';
 }
 return output.trim();
}
export async function extractPdfText(file,{isCurrent=()=>true,tr=(en)=>en,load=loadPdf}={}){
 const message=(en,es)=>new Error(tr(en,es));
 if(!file||file.size>5*1024*1024)throw message('File exceeds 5 MB.','Archivo superior a 5 MB.');
 let pdf;try{pdf=await load();}catch{throw message('PDF reader unavailable. Reconnect or reload the app, then try again.','Lector PDF no disponible. Conéctate o recarga la aplicación y vuelve a intentar.');}
 let task,timer,expired=false;
 try{
  const data=new Uint8Array(await file.arrayBuffer());
  if(!isCurrent())return '';
  task=pdf.getDocument({data,isEvalSupported:false,useWasm:false,disableFontFace:true,useSystemFonts:true,cMapUrl:base+'cmaps/',cMapPacked:true,standardFontDataUrl:base+'standard_fonts/'});
  const work=async()=>{
   const doc=await task.promise;
   if(doc.numPages>100)throw message('PDF exceeds the 100-page limit.','El PDF supera el límite de 100 páginas.');
   let text='';
   for(let i=1;i<=doc.numPages;i++){
    if(!isCurrent())return '';
    const page=await doc.getPage(i);
    try{const content=await page.getTextContent();text+=pageText(content.items)+'\n\n';}finally{page.cleanup?.();}
    if(text.length>=60001)break;
   }
   if(!text.trim())throw message('No selectable text found. This PDF may be scanned; use OCR or paste the text.','No se encontró texto seleccionable. El PDF puede estar escaneado; usa OCR o pega el texto.');
   return text.trim().slice(0,60001);
  };
  return await Promise.race([work(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(message('PDF reading timed out. Try a smaller text-based PDF.','Tiempo de lectura agotado. Prueba un PDF de texto más pequeño.'));},30000);})]);
 }catch(error){
  if(error?.name==='PasswordException')throw message('Password-protected PDF. Unlock it before uploading.','PDF protegido con contraseña. Desbloquéalo antes de subirlo.');
  if(error?.name==='InvalidPDFException')throw message('Invalid or damaged PDF.','PDF inválido o dañado.');
  throw error;
 }finally{clearTimeout(timer);if(task){try{const cleanup=task.destroy();if(expired)cleanup?.catch(()=>{});else await cleanup;}catch{}}}
}
