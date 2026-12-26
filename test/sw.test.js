'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
function setup() {
 const handlers = {}, entries = new Map(), fetches = [];
 const cache = {put: async (k,v) => entries.set(k,v), match: async k => entries.get(k)};
 const caches = {open: async () => cache, keys: async () => ['pixel-passport-shell-old','unrelated'], delete: async n => { caches.deleted.push(n); }, deleted: []};
 const self = {location:{href:'https://example.test/app/sw.js'}, addEventListener:(name,fn) => handlers[name]=fn, clients:{claim:async()=>{}}, skipWaiting:()=>{self.skipped=true;}};
 const fetch = async (url,options) => {fetches.push({url,options}); return {ok:true,type:'basic',url};};
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'), {self,caches,fetch,URL,Promise,Error});
 return {handlers,entries,fetches,caches,self};
}
function request(url, opts={}) {return {url,method:opts.method||'GET',mode:opts.mode||'cors',headers:{has:n => n === 'authorization' && !!opts.auth}};}
async function dispatchFetch(handlers, req) {let response; handlers.fetch({request:req,respondWith:p=>{response=p;}}); return response === undefined ? undefined : await response;}
test('precache only fixed shell without credentials; activate removes only old app caches', async () => {
 const t=setup(); let job; t.handlers.install({waitUntil:p=>job=p}); await job;
 assert.equal(t.entries.size,10); assert.ok(t.fetches.every(x=>x.options.credentials==='omit'));
 assert.ok([...t.entries.keys()].every(x=>x.startsWith('https://example.test/app/')));
 t.handlers.activate({waitUntil:p=>job=p}); await job; assert.deepEqual(t.caches.deleted,['pixel-passport-shell-old']);
});
test('serve shell offline; do not intercept third-party, API, credentials or dynamic URLs', async () => {
 const t=setup(); let job; t.handlers.install({waitUntil:p=>job=p}); await job;
 assert.equal((await dispatchFetch(t.handlers,request('https://example.test/app/',{mode:'navigate'}))).url,'https://example.test/app/index.html');
 assert.equal((await dispatchFetch(t.handlers,request('https://example.test/app/app.js'))).url,'https://example.test/app/app.js');
 for (const r of [request('https://api.openai.com/v1/images/generations',{method:'POST'}),request('https://nominatim.openstreetmap.org/reverse'),request('https://example.test/app/api/data'),request('https://example.test/app/app.js?key=secret'),request('https://example.test/app/app.js',{auth:true}),request('https://example.test/app/app.js',{method:'POST'})]) assert.equal(await dispatchFetch(t.handlers,r),undefined);
 assert.equal(t.entries.size,10); t.handlers.message({data:'SKIP_WAITING'}); assert.equal(t.self.skipped,true);
});
