import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {appearanceKey,defaultAppearance,normalizeAppearance,readAppearance,saveAppearance,paletteNames,patternNames} from '../public/appearance.mjs';
test('appearance defaults and independent validated choices',()=>{
 assert.deepEqual(normalizeAppearance(null),defaultAppearance);
 assert.deepEqual(normalizeAppearance({palette:'sage',pattern:'clouds',candidate:'private'}),{palette:'sage',pattern:'clouds'});
 assert.deepEqual(normalizeAppearance({palette:'bad',pattern:'dots'}),{palette:'blue',pattern:'dots'});
});
test('appearance round trip stores only allowed preferences',()=>{
 const values=new Map(), storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 assert.equal(saveAppearance(storage,{palette:'rose',pattern:'waves',resume:'private'}),true);
 assert.deepEqual(readAppearance(storage),{palette:'rose',pattern:'waves'});
 assert.deepEqual(JSON.parse(values.get(appearanceKey)),{palette:'rose',pattern:'waves'});
});
test('invalid or unavailable browser storage falls back safely',()=>{
 assert.deepEqual(readAppearance({getItem:()=>'{bad json'}),defaultAppearance);
 assert.deepEqual(readAppearance(undefined),defaultAppearance);
 assert.equal(saveAppearance(undefined,defaultAppearance),false);
});
test('all appearance controls exist, and feedback was removed',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/app.mjs',import.meta.url),'utf8');
 const css=readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 for(const name of paletteNames){assert.ok(html.includes('data-palette-option="'+name+'"'));assert.ok(css.includes('data-palette='+name)||name==='blue');}
 for(const name of patternNames){assert.ok(html.includes('data-pattern-option="'+name+'"'));assert.ok(css.includes('data-pattern='+name)||name==='mountains');}
 assert.ok(!/feedbackDialog|feedbackOpen|feedbackSummary|feedbackForm/.test(html+app));
 assert.ok(app.includes('setupAppearance({document,window,translate:tr})'));
});
