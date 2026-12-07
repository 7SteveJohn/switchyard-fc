// Exercise the actual import-free page with a recording Canvas/DOM harness.
// This checks startup and input wiring without requiring a browser process.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../game/index.html',import.meta.url),'utf8');
const source=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
function load(query=''){
  let callback,time=0;const texts=[],listeners={};
  const context=new Proxy({
    measureText:t=>({width:String(t).length*7}),
    createRadialGradient:()=>({addColorStop(){}}),
    fillText(t,x,y){assert.ok(Number.isFinite(x)&&Number.isFinite(y));texts.push(String(t));},
  },{get(target,key){return key in target?target[key]:(...args)=>{for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v));};}});
  const canvas={getContext:()=>context,addEventListener:(n,fn)=>listeners[`canvas:${n}`]=fn,getBoundingClientRect:()=>({left:0,top:0,width:1600,height:1000})};
  const action={style:{},addEventListener:(n,fn)=>listeners[`action:${n}`]=fn},score={};
  class AudioContext{state='running';currentTime=0;sampleRate=8000;destination={};createOscillator(){return {frequency:{setValueAtTime(){}},connect(){return {connect(){}};},start(){},stop(){}};}createGain(){return {gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){return this;}};} }
  const window={AudioContext,addEventListener:(n,fn)=>listeners[`window:${n}`]=fn};
  const sandbox={console,URLSearchParams,structuredClone,Math,window,location:{search:query},performance:{now:()=>time},requestAnimationFrame:fn=>callback=fn,
    document:{createElement:()=>canvas,querySelector:q=>q==='canvas'?canvas:q==='#action'?action:score}};
  vm.runInNewContext(source,sandbox,{timeout:3000});
  return {texts,action,snapshot:()=>window.switchyard.snapshot(),
    tick(ms=17){time+=ms;const fn=callback;callback=null;assert.ok(fn);fn(time);},
    key(code){listeners['window:keydown']({code,preventDefault(){},repeat:false});listeners['window:keyup']({code});},
    clickButton(){listeners['action:click']();}
  };
}
test('the offline module renders every deterministic scene and full-time stats',()=>{
  for(const [scene,clock,score]of [['cover','02:43',[1,1]],['open','00:38',[0,0]],['goal','02:44',[2,1]],['fulltime','03:00',[2,1]]]){
    const page=load(`?shot=${scene}&seed=7`);page.tick();
    assert.ok(page.texts.includes(clock));assert.equal(JSON.stringify(page.snapshot().score),JSON.stringify(score));
    if(scene==='goal')assert.ok(page.texts.includes('GOAL — THREE-PASS MOVE'));
    if(scene==='fulltime'){assert.ok(page.texts.includes('DEPOT WINS 2–1'));assert.ok(page.texts.includes('SUCCESSFUL PASSES'));assert.ok(page.texts.includes('Play Again  →'));}
  }
});
test('title, kickoff, pause, resume and Play Again use the real input handlers',()=>{
  const page=load('?seed=7');page.tick();assert.equal(page.snapshot().phase,'title');
  page.key('Enter');assert.equal(page.snapshot().phase,'kickoff');
  for(let i=0;i<25;i++)page.tick(80);
  assert.equal(page.snapshot().phase,'play');page.key('KeyP');const clock=page.snapshot().time;
  page.tick(80);assert.equal(page.snapshot().phase,'paused');assert.equal(page.snapshot().time,clock);
  page.key('KeyP');page.tick(80);assert.equal(page.snapshot().phase,'play');assert.ok(page.snapshot().time>clock);
  const full=load('?shot=fulltime&seed=7');full.tick();full.clickButton();assert.equal(full.snapshot().phase,'kickoff');assert.equal(full.snapshot().time,0);assert.equal(JSON.stringify(full.snapshot().score),'[0,0]');
});
