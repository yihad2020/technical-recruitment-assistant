
export const pwaSpanish={
 installApp:'Instalar app',installTitle:'Instalar espacio de reclutamiento',installHelp:'En Chrome o Edge, abre el menú y busca Instalar aplicación o Aplicaciones → Instalar este sitio como aplicación. En Safari para macOS, usa Archivo → Añadir al Dock. La instalación depende del navegador y requiere HTTPS o localhost.',
 installOffline:'Tras la primera carga en línea correcta, el análisis de texto y la creación de guías pueden funcionar sin conexión. La extracción de DOCX y GitHub requieren conexión. Para leer PDF sin conexión, el lector PDF debe haberse cargado correctamente.'
};
export function setupPwa({document,window,tr}){
 const $=id=>document.getElementById(id),nav=window.navigator;
 const install=$('installApp'),dialog=$('installDialog');
 let prompt=null,installed=false,updateReady=false;
 const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||nav.standalone===true||installed;
 function refresh(){
  install.hidden=standalone();
  const connection=$('connectionStatus');connection.hidden=nav.onLine;connection.textContent=tr('Offline · text reviews only','Sin conexión · solo texto');
  const update=$('updateStatus');update.hidden=!updateReady;update.textContent=tr('Update ready · close all workspace windows, then reopen','Actualización lista · cierra todas las ventanas y vuelve a abrir');
  $('installClose').setAttribute('aria-label',tr('Close installation help','Cerrar ayuda de instalación'));
 }
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;refresh();});
 window.addEventListener('appinstalled',()=>{installed=true;prompt=null;refresh();});
 window.addEventListener('online',refresh);window.addEventListener('offline',refresh);
 window.matchMedia('(display-mode: standalone)').addEventListener?.('change',refresh);
 install.onclick=async()=>{
  if(!prompt){dialog.showModal();return;}
  const event=prompt;prompt=null;try{await event.prompt();const choice=await event.userChoice;if(choice.outcome==='accepted')installed=true;}catch{dialog.showModal();}refresh();
 };
 $('installClose').onclick=$('installDone').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{if(!install.hidden)install.focus();});
 if(window.isSecureContext&&'serviceWorker' in nav){
  nav.serviceWorker.register('/service-worker.js',{updateViaCache:'none'}).then(reg=>{
   const check=()=>{updateReady=!!reg.waiting&&!!nav.serviceWorker.controller;refresh();};
   check();reg.addEventListener('updatefound',()=>{const worker=reg.installing;worker?.addEventListener('statechange',check);});
   nav.serviceWorker.addEventListener('controllerchange',()=>{updateReady=false;refresh();});
  }).catch(()=>{ /* Online application remains usable if installation/caching is blocked. */ });
 }
 refresh();return {refresh};
}
