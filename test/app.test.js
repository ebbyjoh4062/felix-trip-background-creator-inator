const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
function setup(txt2img) {
 const elements = {};
 const document = {getElementById(id) { return elements[id] ||= {value:'', hidden:true, disabled:false, textContent:'', listeners:{}, addEventListener(name, fn) {this.listeners[name]=fn}, focus(){}, replaceChildren(){}, append(){}}; }, createElement(){return {}}};
 const U = class extends URL { static createObjectURL() {return 'blob:test';} static revokeObjectURL() {} };
 for (const id of ['destination','dates','status','result','placeholder','open-image','save','photo-summary','thumbs','location-status']) document.getElementById(id);
 vm.runInNewContext(source, {document, puter:{ai:{txt2img}}, fetch:async()=>{}, URL:U, URLSearchParams, Blob, console, setTimeout, clearTimeout, exifr:{parse:async()=>({})}});
 return elements;
}
test('missing destination does not call Puter', async()=>{let calls=0; const e=setup(async()=>calls++); await e.generate.listeners.click(); assert.match(e.status.textContent,/destination/); assert.equal(calls,0);});
test('Puter receives portrait prompt and returned image appears', async()=>{let args; const e=setup(async (...a)=>{args=a;return {src:'https://puter.com/image.png'}}); e.destination.value='Kyoto';e.dates.value='April';await e.generate.listeners.click(); assert.match(args[0],/Kyoto/);assert.match(args[0],/April/);assert.equal(args[1].ratio.w,2);assert.equal(args[1].ratio.h,3);assert.equal(e.result.src,'https://puter.com/image.png');assert.equal(e.result.hidden,false);});
test('photo reference is only passed with explicit consent', async()=>{let args;const e=setup(async (...a)=>{args=a;return {src:'https://puter.com/image.png'}});const photo={type:'image/jpeg',name:'trip.jpg'};e.photos.files=[photo];e.destination.value='Kyoto';await e.generate.listeners.click();assert.equal(args[1].input_images,undefined);e['photo-consent'].checked=true;await e.generate.listeners.click();assert.equal(args[1].input_images[0],photo);assert.match(args[0],/provided photo as the main reference/);assert.match(args[0],/64 by 96/);});
test('error or missing image never presents a fabricated result',async()=>{for(const fn of [async()=>{throw {code:'insufficient_funds'}},async()=>({})]) {const e=setup(fn);e.destination.value='Kyoto';await e.generate.listeners.click();assert.equal(e.result.hidden,true);assert.equal(e.generate.disabled,false);assert.match(e.status.textContent,/allowance|could not/);}});
