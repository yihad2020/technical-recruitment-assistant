
export const draftFields=Object.freeze(['company','role','region','compensation','job','resume','repo','notes','custom']);
const limits={company:150,role:150,region:100,compensation:100,job:60000,resume:60000,repo:2000,notes:60000,custom:100};
const str=(value,max)=>typeof value==='string'?value.slice(0,max):'';
export const draftSpanish={
 draftOpen:'Borrador local',draftTitle:'Borrador local',draftIntro:'Guarda opcionalmente una revisión en este dispositivo, incluyendo texto de documentos, requisitos y notas. No se suben archivos ni perfiles para guardarlos.',
 draftWarning:'Usa solo datos ficticios o anonimizados. El borrador no está cifrado; alguien con acceso a este perfil del navegador podría leerlo. El almacenamiento puede borrarse o perderse. Usa una sola pestaña del espacio.',
 draftEnable:'Activar guardado',draftRestore:'Restaurar revisión',draftDelete:'Eliminar borrador',draftScope:'Desactivar el guardado elimina el borrador. Exporta tu guía antes de borrar los datos del navegador.'
};
export function normalizeDraft(value){
 const v=value&&typeof value==='object'?value:{};
 const fields=Object.fromEntries(draftFields.map(id=>[id,str(v.fields?.[id],limits[id])]));
 const rows=Array.isArray(v.rows)?v.rows.slice(0,50).filter(r=>r&&typeof r==='object').map(r=>({name:str(r.name,100),priority:['required','preferred','unspecified'].includes(r.priority)?r.priority:'unspecified',source:str(r.source,60000)})):[];
 const complete=!!fields.job.trim()&&!!fields.resume.trim();
 let stage=complete&&['requirements','results'].includes(v.stage)?v.stage:'empty';
 if(stage==='results'&&(!rows.length||rows.some(r=>!r.name.trim())||new Set(rows.map(r=>r.name.trim().toLowerCase())).size!==rows.length))stage='requirements';
 const maxStep=stage==='results'?4:stage==='requirements'?3:fields.job.trim()?2:1;
 const step=Number.isInteger(v.step)?Math.min(maxStep,Math.max(1,v.step)):1;
 return {schema:1,fields,rows:stage==='empty'?[]:rows,stage,step,maxStep,tab:['evidence','questions','notes'].includes(v.tab)?v.tab:'evidence',lang:v.lang==='es'?'es':'en'};
}
export function openDraftDatabase(indexedDB){
 return new Promise((resolve,reject)=>{
  if(!indexedDB){reject(new Error('IndexedDB unavailable'));return;}
  const request=indexedDB.open('recruitment-workspace-drafts',1);
  request.onupgradeneeded=()=>{request.result.createObjectStore('drafts');};
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>db.close();resolve(db);};
  request.onerror=()=>reject(request.error||new Error('Cannot open storage'));
  request.onblocked=()=>reject(new Error('Storage blocked by another tab'));
 });
}
export function createDraftStore(db){
 function operation(mode,run){return new Promise((resolve,reject)=>{
  let tx;try{tx=db.transaction('drafts',mode);const req=run(tx.objectStore('drafts'));tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error||new Error('Storage failed'));tx.onabort=()=>reject(tx.error||new Error('Storage aborted'));}catch(e){reject(e);}
 });}
 return {get:()=>operation('readonly',s=>s.get('current')),put:v=>operation('readwrite',s=>s.put(normalizeDraft(v),'current')),remove:()=>operation('readwrite',s=>s.delete('current'))};
}
export function setupDraft({document,window,tr,snapshot,restore,busy}){
 const $=id=>document.getElementById(id);
 let store=null,enabled=false,exists=false,ready=false,failed=false,queued=false,last='',serial=Promise.resolve(),saving=false;
 const status=$('draftStatus'),badge=$('draftBadge'),dialog=$('draftDialog');
 function refresh(){
  $('draftEnable').textContent=enabled?tr('Turn off autosave','Desactivar guardado'):exists?tr('Replace saved draft','Reemplazar borrador'):tr('Enable autosave','Activar guardado');
  $('draftEnable').disabled=!ready||saving;$('draftRestore').disabled=!ready||!exists||saving;$('draftDelete').disabled=!ready||!exists||saving;
  badge.hidden=!enabled&&!exists&&!failed;
  badge.textContent=failed?tr('Draft storage unavailable','Almacenamiento no disponible'):saving?tr('Saving draft…','Guardando borrador…'):enabled?tr('Local draft saved','Borrador local guardado'):tr('Saved review available','Revisión guardada disponible');
  status.textContent=failed?tr('Storage could not be accessed. Keep this tab open and export your briefing.','No se pudo acceder al almacenamiento. Mantén esta pestaña abierta y exporta la guía.'):!ready?tr('Checking local storage…','Comprobando almacenamiento…'):saving?tr('Saving changes…','Guardando cambios…'):enabled?tr('Autosave is enabled for this review.','Guardado automático activo para esta revisión.'):exists?tr('A saved review is available. Restore it or replace it with this review.','Hay una revisión guardada. Restáurala o reemplázala con esta revisión.'):tr('No saved draft. Autosave is off.','Sin borrador guardado. Guardado desactivado.');
  $('draftClose').setAttribute('aria-label',tr('Close local draft','Cerrar borrador local'));
 }
 function enqueue(task){serial=serial.then(task).catch(()=>{failed=true;enabled=false;saving=false;refresh();});return serial;}
 function notify(){
  if(!enabled||!store||queued)return;
  queued=true;queueMicrotask(()=>{
   queued=false;if(!enabled||!store)return;
   const value=snapshot(),fingerprint=JSON.stringify(value);
   if(fingerprint===last)return;
   last=fingerprint;saving=true;refresh();
   enqueue(async()=>{await store.put(value);exists=true;saving=false;failed=false;refresh();});
  });
 }
 async function remove(){
  enabled=false;last='';saving=true;refresh();
  await enqueue(async()=>{await store.remove();exists=false;failed=false;saving=false;refresh();});
 }
 function clearActive(){if(enabled&&store)void remove();}
 $('draftOpen').onclick=()=>{refresh();dialog.showModal();};
 $('draftClose').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>$('draftOpen').focus());
 $('draftEnable').onclick=()=>{
  if(!store||saving)return;
  if(enabled){if(window.confirm(tr('Turn off autosave and delete the local draft?','¿Desactivar el guardado y eliminar el borrador?')))void remove();return;}
  if(exists&&!window.confirm(tr('Replace the saved review with the current workspace?','¿Reemplazar la revisión guardada con el espacio actual?')))return;
  if(!window.confirm(tr('Save document text and notes in this browser? Use fictional or anonymized data only.','¿Guardar textos y notas en este navegador? Usa solo datos ficticios o anonimizados.')))return;
  enabled=true;failed=false;last='';notify();refresh();
  try{window.navigator.storage?.persist?.().catch(()=>{});}catch{}
 };
 $('draftRestore').onclick=async()=>{
  if(!store||saving||busy())return;
  if(!window.confirm(tr('Restore the saved review and replace this tab’s current contents?','¿Restaurar la revisión guardada y reemplazar el contenido actual?')))return;
  saving=true;refresh();
  await enqueue(async()=>{const raw=await store.get();if(!raw){exists=false;saving=false;refresh();return;}if(raw.schema!==1)throw Error('Unsupported draft schema');
   enabled=false;const value=normalizeDraft(raw);restore(value);last='';enabled=true;exists=true;saving=false;failed=false;refresh();notify();dialog.close();});
 };
 $('draftDelete').onclick=()=>{if(store&&!saving&&window.confirm(tr('Permanently delete this browser’s saved draft?','¿Eliminar el borrador guardado en este navegador?')))void remove();};
 (async()=>{try{store=createDraftStore(await openDraftDatabase(window.indexedDB));exists=!!(await store.get());ready=true;}catch{failed=true;}refresh();})();
 refresh();return {notify,refresh,clearActive};
}
