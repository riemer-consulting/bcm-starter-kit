// Reproduzierbare zusätzliche Abnahme der Haushaltslogik und Setup-Auswahl.
// Aufruf: CHROMIUM_PATH=... node tools/qa/verwaltung.js docs/verwaltung/testberichte
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {execFileSync}=require('node:child_process'), {chromium}=require('playwright');
const {umgebung}=require('./umgebung'), engine=require('../../server/runEngine'), current=require('../../server/finale');
const out=process.argv[2]||'/tmp/verwaltung-qa';fs.mkdirSync(out,{recursive:true});
const s=require('../../data/scenario.verwaltung.json');
function choices(s){return s.weichen.reduce((sets,w)=>sets.flatMap(a=>w.optionen.map(o=>[...a,o])),[[]])}
const basis=process.env.BASELINE||'7cfb588f67433c174a06f78a1d5dc99290c9086f';
const baselineSrc=execFileSync('git',['show',basis+':tabletop-regie/server/finale.js'],{encoding:'utf8'});
const Module=require('node:module'), mod=new Module('baseline');mod._compile(baselineSrc,'baseline.js');const old=mod.exports;
const result={baseline:basis,delta:{},haushalt:[],varianten:[]};
for(const name of ['nordtech','waterkant']){
 const f='data/scenario.'+name+'.json',scenario=require('../../'+f);
 const bytes=execFileSync('git',['show',basis+':tabletop-regie/'+f]);
 assert.deepEqual(fs.readFileSync(path.join(__dirname,'../..',f)),bytes);
 for(const opts of choices(scenario)){
  const optionen=Object.fromEntries(opts.flatMap(o=>o.posten||[]).map(id=>[id,true]));
  assert.deepEqual(current.bill(scenario.nachspiel,optionen),old.bill(scenario.nachspiel,optionen));
  assert.deepEqual(current.steps(scenario.nachspiel,optionen),old.steps(scenario.nachspiel,optionen));
  for(let step=1;step<=current.steps(scenario.nachspiel,optionen).length;step++){
   assert.deepEqual(current.view(scenario.nachspiel,{optionen,step}),old.view(scenario.nachspiel,{optionen,step}));
   assert.equal(current.stepLabel(scenario.nachspiel,{optionen,step},1),old.stepLabel(scenario.nachspiel,{optionen,step},1));
  }
 }
 result.delta[name]={kombinationen:choices(scenario).length,drehbuchIdentisch:true,abschlusssichtenIdentisch:true};
}
for(const opts of choices(s)){
 const optionen=Object.fromEntries(opts.flatMap(o=>o.posten||[]).map(id=>[id,true]));
 const expected=s.nachspiel.rechnung.reduce((a,p)=>a+p.betrag,0)+s.nachspiel.optionalePosten.filter(p=>optionen[p.id]).reduce((a,p)=>a+p.betrag,0);
 const b=current.bill(s.nachspiel,optionen);assert.equal(b.eigenanteil,expected);
 const step=current.steps(s.nachspiel,optionen).findIndex(p=>p.phase==='aha')+1;
 const a=current.view(s.nachspiel,{optionen,step}).aha;
 assert.equal(a.jahreshaushalt,310000000);assert.equal(a.anteilJahreshaushalt,expected/310000000);assert.equal(a.jahresgewinn,undefined);
 result.haushalt.push({optionen:opts.map(o=>o.id),erwartet:expected,ist:b.eigenanteil});
}
for(const m of [45,60,90,120,180])for(const sp of [null,...s.schwerpunkte.map(x=>x.key)]){
 const rec=engine.recommendRoles(s,{targetMinutes:m});
 const p=engine.buildAdaptiveSchedule(s,{targetMinutes:m,difficulty:'mittel',roleCount:rec.groups.length,activeRoleIds:rec.roleIds,schwerpunkt:sp});
 const ids=p.schedule.filter(x=>x.type==='sonderlagekarte').map(x=>s.sonderlagekarten.find(k=>k.id===x.id).empfaenger);
 assert(rec.roleIds.every(id=>ids.includes(id)), 'Originäre Rolle fehlt '+m+'/'+sp);
 result.varianten.push({m,sp,rollen:rec.roleIds.length,originär:true});
}
(async()=>{
 const u=await umgebung({port:4293,smtpPort:2693,name:'setup-verwaltung',countdown:0,logDir:out});
 let browser;
 try{
  browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  const page=await browser.newPage({viewport:{width:1600,height:900}});
  await page.goto('http://127.0.0.1:4293/setup.html');
  await page.waitForFunction(()=>document.querySelectorAll('#scenario-select option').length===3);
  const files=await page.locator('#scenario-select option').evaluateAll(a=>a.map(x=>x.value));
  assert.deepEqual(files,['scenario.nordtech.json','scenario.waterkant.json','scenario.verwaltung.json']);
  await page.selectOption('#scenario-select','scenario.verwaltung.json');
  await page.screenshot({path:path.join(out,'setup-drittes-szenario.png')});
  result.setup={optionen:files,ausgewaehlt:await page.locator('#scenario-select').inputValue()};
 }finally{if(browser)await browser.close();await u.ende();}
 fs.writeFileSync(path.join(out,'verwaltung-zusatzqa.json'),JSON.stringify(result,null,2));console.log('OK: 48 Alt-Kombinationen, 32 Haushaltskombinationen, 25 originäre Rollentests, Browser-Setup');
})().catch(err=>{console.error(err);process.exitCode=1;});
