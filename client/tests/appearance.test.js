import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const script = readFileSync(new URL('../public/theme-init.js', import.meta.url),'utf8');
function boot({saved=null,dark=false,blocked=false,legacy=false,noMedia=false}={}) {
 const data={value:saved}, handlers={}, mediaHandlers={}, root={dataset:{}}, meta={content:null,setAttribute(_k,v){this.content=v;}};
 const media={matches:dark, [legacy?'addListener':'addEventListener']:(...args)=>{mediaHandlers.change=args.at(-1);}};
 const storage={getItem(){if(blocked)throw Error('denied');return data.value;},setItem(_k,v){if(blocked)throw Error('denied');data.value=v;}};
 const window={matchMedia(){if(noMedia)throw Error('unsupported');return media;},get localStorage(){if(blocked)throw Error('denied');return storage;},addEventListener:(k,v)=>{handlers[k]=v;}};
 vm.runInNewContext(script,{window,document:{documentElement:root,querySelector:()=>meta}});
 return {store:window.SkillSwapTheme,root,meta,data,system(value){media.matches=value;mediaHandlers.change?.();},external(value,key='skillswap:appearance:v1',storageArea=storage){handlers.storage({key,newValue:value,storageArea});}};
}
test('initial explicit theme wins over system and sets browser chrome',()=>{const b=boot({saved:'dark'});assert.equal(b.root.dataset.theme,'dark');assert.equal(b.meta.content,'#111318');});
test('system preference follows OS changes and preserves selection',()=>{const b=boot({dark:true});assert.equal(b.store.getSnapshot().resolved,'dark');b.system(false);assert.equal(b.store.getSnapshot().resolved,'light');assert.equal(b.store.getSnapshot().preference,'system');});
test('manual choice persists and ignores OS changes',()=>{const b=boot();b.store.setPreference('dark');b.system(false);assert.equal(b.data.value,'dark');assert.equal(b.root.dataset.theme,'dark');assert.equal(boot({saved:b.data.value}).root.dataset.theme,'dark');});
test('invalid persisted and incoming values safely resolve to system',()=>{const b=boot({saved:'broken',dark:true});assert.equal(b.root.dataset.theme,'dark');b.store.setPreference('oops');assert.equal(b.data.value,'system');});
test('blocked browser storage does not prevent changing theme',()=>{const b=boot({blocked:true});b.store.setPreference('dark');assert.equal(b.root.dataset.theme,'dark');});
test('cross-tab changes and clear synchronize; unrelated keys ignored',()=>{const b=boot();b.external('dark','unrelated');assert.equal(b.root.dataset.theme,'light');b.external('dark');assert.equal(b.root.dataset.theme,'dark');b.external('light','skillswap:appearance:v1',{});assert.equal(b.root.dataset.theme,'dark');b.external(null,null);assert.equal(b.root.dataset.theme,'light');});
test('subscriptions only fire on change and can be removed',()=>{const b=boot();let calls=0;const original=b.store.getSnapshot();const off=b.store.subscribe(()=>calls++);b.system(false);assert.equal(b.store.getSnapshot(),original);b.store.setPreference('dark');assert.equal(calls,1);off();b.store.setPreference('light');assert.equal(calls,1);});
test('legacy media listeners and missing matchMedia handled',()=>{const b=boot({legacy:true});b.system(true);assert.equal(b.root.dataset.theme,'dark');assert.equal(boot({noMedia:true}).root.dataset.theme,'light');});

test('dark palette text meets 4.5:1 contrast on representative surfaces',()=>{
 const css=readFileSync(new URL('../src/theme.css',import.meta.url),'utf8');
 const dark=css.match(/html\[data-theme="dark"\]\s*\{([^}]+)\}/)[1];
 const get=key=>dark.match(new RegExp(`${key}:(#[0-9a-f]{6})`,'i'))[1];
 function luminance(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);}
 for(const [fg,bg] of [['--ink','--canvas'],['--ink','--surface'],['--muted','--surface'],['--accent','--theme-selected'],['--theme-success','--theme-success-bg'],['--theme-warning','--theme-warning-bg'],['--theme-danger','--theme-danger-bg']]){
  const a=luminance(get(fg)), b=luminance(get(bg));assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,`${fg} on ${bg}`);
 }
 const a=luminance('#ffffff'),b=luminance('#5145cd');assert.ok((a+.05)/(b+.05)>=4.5,'white primary action text');
});
