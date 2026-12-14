const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const listeners={},elements={};let blocked=false;
const storage=new Map();
function element(){return {innerHTML:'',textContent:'',className:'',classList:{add(){},remove(){},toggle(){}},focus(){},querySelector(){return null},querySelectorAll(){return []},addEventListener(){},setAttribute(){},removeAttribute(){}}}
const document={querySelector(s){return elements[s]||=element()},getElementById(s){return elements['#'+s]||=element()},addEventListener(k,fn){listeners[k]=fn},body:{classList:{toggle(){}}}};
const ctx=vm.createContext({console,document,location:{hash:'',search:''},window:{addEventListener(){},scrollTo(){}},localStorage:{getItem(k){return storage.get(k)||null},setItem(k,v){if(blocked)throw Error('quota');storage.set(k,v)}},crypto:webcrypto,TextEncoder,URLSearchParams,structuredClone,setTimeout(){return 0},clearTimeout(){},FormData:class{constructor(f){this.f=f}get(k){return this.f.data[k]??null}}});
vm.runInContext(fs.readFileSync(__dirname+'/../src/movicampus.js','utf8'),ctx);
vm.runInContext(fs.readFileSync(__dirname+'/../credentials.js','utf8'),ctx);
vm.runInContext(fs.readFileSync(__dirname+'/../app.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
function form(kind,data){const f={id:'auth-form',dataset:{kind},data,querySelectorAll(){return []},elements:{},querySelector(){return {disabled:false,textContent:'',isConnected:true}}};for(const k of Object.keys(data))f.elements[k]=element();return f}
const checks=[];
async function check(name,fn){await fn();checks.push({name,status:'PASS'})}
(async()=>{
 await check('Búsqueda por origen y destino devuelve 3 rutas activas',()=>assert.equal(run('matchingRoutes().length'),3));
 await check('Filtro 18:25 devuelve MC-03 con salida 18:30',()=>{run("state.filters.time='18:25'");assert.equal(run("matchingRoutes()[0].id"),'MC-03');assert.equal(run('displayedTime(matchingRoutes()[0])'),'18:30');assert.equal(run('matchingRoutes().length'),1)});
 await check('Filtro 23:59 no devuelve rutas',()=>{run("state.filters.time='23:59'");assert.equal(run('matchingRoutes().length'),0)});
 await check('Error de cuota revierte la escritura y muestra un mensaje',()=>{run("state.filters.time='';persist()");const n=run('state.routes.length');blocked=true;run("state.routes.push({...seedRoutes[0],id:'MC-99'})");assert.equal(run('persist()'),false);assert.equal(run('state.routes.length'),n);assert.match(elements['#toast'].textContent,/No se pudo guardar/);blocked=false});
 await check('Registro guarda una cuenta con sal y huella y sin contraseña en texto',async()=>{await listeners.submit({preventDefault(){},target:form('registro',{name:'Prueba Uno',email:'uno@campus.test',password:'Prueba123!',consent:'on'})});assert.equal(run('state.accounts.length'),1);assert.equal(run('state.user.id===state.accounts[0].id'),true);assert.equal(run('state.accounts[0].hash.length'),64);assert.equal([...storage.values()].join('').includes('Prueba123!'),false)});
 await check('No se admiten correos de prueba duplicados',async()=>{await listeners.submit({preventDefault(){},target:form('registro',{name:'Otra',email:'uno@campus.test',password:'OtraClave123!',consent:'on'})});assert.equal(run('state.accounts.length'),1);assert.match(elements['#auth-error'].textContent,/ya tiene una cuenta/)});
 await check('Contraseña incorrecta no abre una sesión',async()=>{run('state.user=null;persist()');await listeners.submit({preventDefault(){},target:form('login',{email:'uno@campus.test',password:'Incorrecta123!'})});assert.equal(run('state.user'),null)});
 await check('Contraseña correcta recupera el mismo perfil local',async()=>{await listeners.submit({preventDefault(){},target:form('login',{email:'uno@campus.test',password:'Prueba123!'})});assert.equal(run('state.user.id===state.accounts[0].id'),true)});
 await check('Dos perfiles conservan favoritos independientes',async()=>{run("setFavorites(['MC-03']);persist();state.user=null;persist()");await listeners.submit({preventDefault(){},target:form('registro',{name:'Prueba Dos',email:'dos@campus.test',password:'Prueba456!',consent:'on'})});assert.equal(run('favoriteIds().length'),0);run('state.user={id:state.accounts[0].id,role:"student"}');assert.equal(run('favoriteIds()[0]'),'MC-03')});
 await check('Misma clave usa sales y huellas diferentes',async()=>{const a=await run("MoviCredentials.create('SoloPrueba123!')"),b=await run("MoviCredentials.create('SoloPrueba123!')");assert.notEqual(a.salt,b.salt);assert.notEqual(a.hash,b.hash)});
 await check('Ruta inactiva se conserva pero no aparece en la búsqueda',()=>{run("state.routes.find(r=>r.id==='MC-01').active=false");assert.equal(run("matchingRoutes().some(r=>r.id==='MC-01')"),false);assert.equal(run("state.routes.some(r=>r.id==='MC-01')"),true)});
 console.log(JSON.stringify({environment:'Node VM con adaptadores de DOM y almacenamiento; no es prueba humana ni navegador',executedAt:new Date().toISOString(),checks},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
