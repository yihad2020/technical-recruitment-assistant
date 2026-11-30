export const paletteNames = Object.freeze(['blue','sage','rose','sand','lavender','slate']);
export const patternNames = Object.freeze(['mountains','clouds','waves','topography','grid','solid']);
export const defaults = Object.freeze({palette:'blue',pattern:'mountains'});
export const key = 'recruitment-workspace.appearance.v2';
export const appearanceSpanish = Object.freeze({
  appearance:'Apariencia',
  appearanceTitle:'Personaliza tu espacio',
  appearanceIntro:'Elige una paleta y un fondo. Solo se guardan estas preferencias en este navegador.',
  paletteLabel:'Paleta',
  patternLabel:'Fondo',
  appearanceReset:'Restablecer',
  appearanceDone:'Listo',
  palette_blue:'Azul glaciar',
  palette_sage:'Verde salvia',
  palette_rose:'Rosa suave',
  palette_sand:'Arena cálida',
  palette_lavender:'Lavanda',
  palette_slate:'Gris pizarra',
  pattern_mountains:'Montañas',
  pattern_clouds:'Nubes',
  pattern_waves:'Ondas',
  pattern_topography:'Topográfico',
  pattern_grid:'Retícula',
  pattern_solid:'Color liso'
});
export function normalize(v){
  return {
    palette: paletteNames.includes(v?.palette) ? v.palette : defaults.palette,
    pattern: v?.pattern==='dots' ? 'grid' : patternNames.includes(v?.pattern) ? v.pattern : defaults.pattern,
  };
}
export function read(storage){
  try { return normalize(JSON.parse(storage.getItem(key) || storage.getItem('recruitment-workspace.appearance.v1') || 'null')); }
  catch { return {...defaults}; }
}
export function save(storage,v){
  try { storage.setItem(key, JSON.stringify(normalize(v))); return true; }
  catch { return false; }
}
export function setupAppearance({document, tr}){
  const $ = id => document.getElementById(id);
  const dialog = $('appearanceDialog');
  const root = document.documentElement;
  let storage; try { storage=document.defaultView.localStorage; } catch {}
  let current = read(storage);
  function apply(){
    root.dataset.palette = current.palette;
    root.dataset.pattern = current.pattern;
    for(const node of document.querySelectorAll('[data-palette-option]')) node.setAttribute('aria-pressed', String(node.dataset.paletteOption === current.palette));
    for(const node of document.querySelectorAll('[data-pattern-option]')) node.setAttribute('aria-pressed', String(node.dataset.patternOption === current.pattern));
  }
  function choose(patch){
    current = normalize({...current, ...patch});
    apply();
    $('appearanceStatus').textContent=save(storage,current)?'':tr('Browser storage unavailable; changes apply for this session only.','Almacenamiento no disponible; los cambios se aplican solo a esta sesión.');
  }
  $('appearanceOpen').onclick = () => { $('appearanceStatus').textContent=''; dialog.showModal(); };
  $('appearanceClose').onclick = () => dialog.close();
  $('appearanceDone').onclick = () => dialog.close();
  $('appearanceReset').onclick = () => choose(defaults);
  for(const b of document.querySelectorAll('[data-palette-option]')) b.onclick = () => choose({palette:b.dataset.paletteOption});
  for(const b of document.querySelectorAll('[data-pattern-option]')) b.onclick = () => choose({pattern:b.dataset.patternOption});
  dialog.addEventListener('close', () => $('appearanceOpen').focus());
  apply();
}
