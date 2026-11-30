// Appearance is intentionally independent of candidate/workspace data.
export const paletteNames=Object.freeze(['blue','sage','rose','sand','lavender','slate']);
export const patternNames=Object.freeze(['mountains','clouds','waves','dots','solid']);
export const defaultAppearance=Object.freeze({palette:'blue',pattern:'mountains'});
export const appearanceKey='recruitment-workspace.appearance.v1';
export const appearanceSpanish=Object.freeze({
 appearance:'Apariencia',appearanceTitle:'Apariencia',appearanceIntro:'Personaliza tu espacio. Los cambios se guardan en este navegador.',
 paletteTitle:'Paleta de colores',patternTitle:'Patrón de fondo',appearanceReset:'Restaurar valores',appearanceDone:'Listo',
 palette_blue:'Azul glaciar',palette_sage:'Verde salvia',palette_rose:'Rosa suave',palette_sand:'Arena cálida',palette_lavender:'Lavanda',palette_slate:'Gris pizarra',
 pattern_mountains:'Montañas',pattern_clouds:'Nubes',pattern_waves:'Olas',pattern_dots:'Puntos',pattern_solid:'Liso'
});
export function normalizeAppearance(value){
 return {palette:paletteNames.includes(value?.palette)?value.palette:defaultAppearance.palette,pattern:patternNames.includes(value?.pattern)?value.pattern:defaultAppearance.pattern};
}
export function readAppearance(storage){
 try{return normalizeAppearance(JSON.parse(storage.getItem(appearanceKey)));}catch{return {...defaultAppearance};}
}
export function saveAppearance(storage,value){
 try{storage.setItem(appearanceKey,JSON.stringify(normalizeAppearance(value)));return true;}catch{return false;}
}
export function setupAppearance({document,window,translate}){
 const get=id=>document.getElementById(id);
 const dialog=get('appearanceDialog'),status=get('appearanceStatus'),root=document.documentElement;
 // Accessing localStorage itself can throw in sandboxed or private contexts.
 let storage;try{storage=window.localStorage;}catch{}
 let current=readAppearance(storage);
 function apply(){
  root.dataset.palette=current.palette;root.dataset.pattern=current.pattern;
  for(const button of dialog.querySelectorAll('[data-palette-option]'))button.setAttribute('aria-pressed',String(button.dataset.paletteOption===current.palette));
  for(const button of dialog.querySelectorAll('[data-pattern-option]'))button.setAttribute('aria-pressed',String(button.dataset.patternOption===current.pattern));
 }
 function change(patch){
  current=normalizeAppearance({...current,...patch});apply();
  status.textContent=saveAppearance(storage,current)?'':translate('Preferences apply for this session only. Browser storage is unavailable.','Las preferencias se aplican solo en esta sesión. El almacenamiento no está disponible.');
 }
 for(const button of dialog.querySelectorAll('[data-palette-option]'))button.addEventListener('click',()=>change({palette:button.dataset.paletteOption}));
 for(const button of dialog.querySelectorAll('[data-pattern-option]'))button.addEventListener('click',()=>change({pattern:button.dataset.patternOption}));
 get('appearanceOpen').addEventListener('click',()=>{status.textContent='';dialog.showModal();});
 get('appearanceClose').addEventListener('click',()=>dialog.close());
 get('appearanceDone').addEventListener('click',()=>dialog.close());
 get('appearanceReset').addEventListener('click',()=>change(defaultAppearance));
 dialog.addEventListener('close',()=>get('appearanceOpen').focus());
 apply();
}
