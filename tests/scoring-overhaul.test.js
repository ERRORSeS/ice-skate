import test from 'node:test';import assert from 'node:assert/strict';
import {value,goeValue,element,template,round} from '../src/data/elements.js';import {scoreElement,noviceJumpBonuses} from '../src/simulation/scoring.js';import {rulesFor,deductionItems} from '../src/rules/season.js';import {validate} from '../src/rules/validate.js';import {createSkater} from '../src/data/skaters.js';import {simulate} from '../src/simulation/simulate.js';import {spinOutcome} from '../src/simulation/spinOutcome.js';import {seeded} from '../src/simulation/random.js';import {simulateCompetition,rankResults,segmentCompare} from '../src/simulation/competitionSimulation.js';import {programSkater} from '../src/data/competitionTiers.js';import {exportCode,importCode} from '../src/data/programCode.js';
const score=(calls,grade=0,rest={})=>scoreElement({calls:calls.map(call=>({call})),grade,...rest});
test('exact GOE regression fixtures and dedicated choreographic tables',()=>{
 assert.equal(score(['3Lz'],0).score,5.9);assert.equal(score(['3Lz'],5).score,8.85);assert.equal(score(['2A'],1).score,3.63);assert.equal(score(['2T','2T'],2).score,2.86);
 for(const code of ['3Lz','2A','ChSp1','ChSq1','FCSp2','3Lz<','3Lze']){assert.equal(goeValue(code,0),0);assert.equal(score([code],0).score,value(code));}
 assert.equal(score(['ChSp1'],2).goePoints,1);assert.equal(score(['2T','2T'],0,{baseFactor:1.1}).score,2.86);assert.equal(score(['3Lz'],2,{baseFactor:1.1}).goePoints,score(['3Lz'],2).goePoints);
 assert.equal(score(['3Lz'],5,{invalid:true,bonuses:10}).score,0);assert.equal(score(['3Lz<<']).score,2.1);assert.equal(score(['3Lz<']).score,4.72);assert.equal(score(['3Lz!']).score,5.9);
});
test('novice templates, factors, bonus restrictions and deductions',()=>{
 for(const level of ['Basic Novice Women','Intermediate Novice Women','Advanced Novice Women'])for(const seg of rulesFor(level,'FS').segments){const p=template(seg,level),r=rulesFor(level,seg);assert.equal(validate(p,level,seg).legal,true);assert.deepEqual(validate(p.map(e=>({...e,secondHalf:true})),level,seg).bonuses,[]);const skater={...createSkater(),level,age:12},out=simulate(skater,p,seg,{seed:'novice'});assert.equal(out.factor,r.pcsFactor);assert.equal(out.total,round(out.tes+out.pcs-out.deductions));assert.equal(out.tes,round(out.rows.reduce((s,r)=>s+r.score,0)+out.programBonus));}
 assert.equal(rulesFor('Basic Novice Women','FS').pcsFactor,1.67);assert.equal(rulesFor('Intermediate Novice Women','FS').pcsFactor,1.7);assert.equal(rulesFor('Advanced Novice Women','SP').pcsFactor,1.07);assert.equal(rulesFor('Advanced Novice Women','FS').pcsFactor,2.13);
 const d=deductionItems(rulesFor('Basic Novice Women','FS'),{inside:3,outside:2});assert.equal(d.reduce((s,i)=>s+i.points,0),1);
 const p=template('FS','Basic Novice Women');p[0]=element('3A');assert.equal(validate(p,'Basic Novice Women','FS').legal,false);const triple=template('SP','Advanced Novice Women');triple[2]=element(['2F','2Lo']);assert.equal(validate(triple,'Advanced Novice Women','SP').legal,false);
});
test('spin levels exactly follow credited features, with explicit rejection reasons',()=>{
 const s=createSkater(90);for(let i=0;i<300;i++){const r=spinOutcome(s,{code:'CCoSp',level:3},{rules:rulesFor(s.level,'FS'),segment:'FS',usedFeatures:new Set()},seeded(i));assert.equal(r.level,Math.min(3,r.featureResults.filter(f=>f.credited).length));for(const f of r.featureResults.filter(f=>!f.credited))assert.ok(f.reason);}
 const r=spinOutcome(s,{code:'CCoSp',level:3,features:[{id:'sit',foot:1},{id:'sit',foot:1},{id:'upright',foot:1}]},{rules:rulesFor(s.level,'FS'),segment:'FS',usedFeatures:new Set()},()=>0);assert.match(r.featureResults[1].reason,/Duplicate/);
});
test('novice jump bonuses use calls and cap repeated types',()=>{
 const row=parts=>({parts,adjustedBaseValue:10,goePoints:0,score:10,call:'test'}),j=(actual,extra={})=>({actual,bv:3,invalid:false,rotation:'',edge:'',fall:false,...extra});
 const rows=[row([j('2A'),j('3T',{rotation:'q'})]),row([j('3S',{edge:'!'})]),row([j('3F',{rotation:'<'})]),row([j('2A')])];noviceJumpBonuses(rows,rulesFor('Advanced Novice Women','FS'),'FS');assert.deepEqual(rows.map(r=>r.additionalBonuses),[2,1,0,0]);
});
test('qualification, exact ties, starting order, stable NPCs and divisions',()=>{
 const s=createSkater(),p={SP:template(),FS:template('FS')},r=simulateCompetition(s,p,{size:30,qualificationCutoff:20,seed:'cutoff'});assert.equal(r.spResults.length,30);assert.equal(r.fsResults.length,20);assert.equal(r.nonQualifiers.length,10);assert.equal(r.finalResults.length,20);assert.deepEqual(r.fsStartingOrder,r.spResults.slice(0,20).reverse().map(e=>e.id));
 const again=simulateCompetition(s,p,{size:30,qualificationCutoff:20,seed:'other'});assert.deepEqual(r.spResults.filter(e=>!e.isPlayer).map(e=>e.skater).sort((a,b)=>a.persistentId.localeCompare(b.persistentId)),again.spResults.filter(e=>!e.isPlayer).map(e=>e.skater).sort((a,b)=>a.persistentId.localeCompare(b.persistentId)));
 const tied=[{sp:{total:50,tes:30}},{sp:{total:50,tes:30}},{sp:{total:49,tes:31}}];rankResults(tied,segmentCompare('sp'),'spPlace');assert.deepEqual(tied.map(e=>e.spPlace),[1,1,3]);
 const n={...s,level:'Basic Novice Women',age:12},nr=simulateCompetition(n,{SP:[],FS:template('FS',n.level)},{size:6,seed:'novice-comp'});assert.equal(nr.spResults.length,0);assert.equal(nr.fsResults.length,6);assert.ok(nr.finalResults.every(e=>e.total===e.fs.total));
 assert.deepEqual(programSkater('Club',s.level).stats,programSkater('Championship',s.level).stats);
});
test('custom presets and ICE3 saves do not alter legacy code support',()=>{
 const s={...createSkater(),level:'Custom Women'},p={SP:template(),FS:template('FS')},regulations={FS:{pcsFactor:1.5,bonusLast:0,maxRotations:3}},code=exportCode(s,p,{regulations});assert.ok(code.startsWith('ICE3.'));assert.equal(importCode(code).regulations.FS.pcsFactor,1.5);const r=simulate(s,p.FS,'FS',{seed:'custom',regulations});assert.equal(r.factor,1.5);assert.ok(r.rows.every(e=>!e.bonus));
});
test('junior duration, withdrawal without replacement, PCS quarter marks and feature save roundtrip',()=>{
 assert.equal(rulesFor('Junior Women','FS').duration,210);
 const s=createSkater(),p={SP:template(),FS:template('FS')};const first=simulateCompetition(s,p,{seed:'withdraw',size:30,qualificationCutoff:20});const id=first.spResults[0].id;const second=simulateCompetition(s,p,{seed:'withdraw',size:30,qualificationCutoff:20,withdrawAfterSPIds:[id]});assert.equal(second.fsResults.length,19);assert.equal(second.withdrawn.length,1);assert.equal(second.fsResults.some(e=>e.id===first.spResults[20].id),false);
 const out=simulate(s,p.SP,'SP',{seed:'panel'});assert.equal(out.rows.length,7);for(const marks of Object.values(out.panelMarks))assert.ok(marks.every(n=>Number.isInteger(n*4)));assert.equal(out.pcs,round(Object.values(out.components).reduce((sum,n)=>sum+round(n*out.factor),0)));
 p.SP[1].features=[{id:'fly',foot:1},{id:'camel',foot:1}];s.featureMastery={fly:75,camel:85};const data=importCode(exportCode(s,p));assert.deepEqual(data.programs.SP[1].features,p.SP[1].features);assert.deepEqual(data.skater.featureMastery,s.featureMastery);
});
test('realism presets change call rates, spin targets work, and high mastery improves levels',async()=>{
 const {jumpOutcome}=await import('../src/simulation/jumpOutcome.js');const s=createSkater(64);const rates={};for(const realism of ['Casual','Realistic','Strict ISU']){let calls=0,errors=0;for(let i=0;i<12000;i++){const j=jumpOutcome(s,'3Lz',{realism,segment:'FS',position:.8},seeded('difficulty'+i));calls+=Number(!!j.rotation||!!j.edge);errors+=Number(!['Clean','Excellent'].includes(j.outcome));}rates[realism]={calls,errors};}assert.ok(rates.Casual.errors<rates.Realistic.errors);assert.ok(rates['Strict ISU'].calls>rates.Realistic.calls);assert.ok(rates.Realistic.calls>rates.Casual.calls);
 let weak=0,strong=0;for(let i=0;i<500;i++){for(const ability of [25,95]){const r=spinOutcome(createSkater(ability),{code:'CCoSp',level:4},{segment:'FS',rules:rulesFor('Senior Women','FS')},seeded(i));if(ability===25)weak+=r.level;else strong+=r.level;}const two=spinOutcome(createSkater(95),{code:'CCoSp',level:2},{segment:'FS',rules:rulesFor('Senior Women','FS')},seeded(i));assert.ok(two.level<=2);}assert.ok(strong>weak*1.8);console.log('Difficulty call counts',rates);
});
test('Rule 502 no-marks treatment does not award PCS to an excessively short skate',()=>{const s=createSkater(),r=simulate(s,template(),'SP',{seed:'too-short',duration:120,practice:true});assert.equal(r.noMarks,true);assert.equal(r.total,0);assert.ok(r.rows.every(row=>row.score===0));});
