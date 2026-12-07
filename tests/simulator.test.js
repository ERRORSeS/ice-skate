import test from 'node:test';
import assert from 'node:assert/strict';
import {template,element,value,round} from '../src/data/elements.js';
import {createSkater} from '../src/data/skaters.js';
import {validate,bonusIndices} from '../src/rules/validate.js';
import {fallDeduction} from '../src/rules/season.js';
import {simulate,calledValue} from '../src/simulation/simulate.js';
import {jumpOutcome,errorChance} from '../src/simulation/jumpOutcome.js';
import {seeded} from '../src/simulation/random.js';
import {simulateCompetition,npcPrograms} from '../src/simulation/competitionSimulation.js';
import {npcSkater} from '../src/data/skaters.js';
const copy=x=>structuredClone(x);
test('templates are legal for both levels and segments',()=>{for(const level of ['Senior Women','Junior Women'])for(const seg of ['SP','FS'])for(const safe of [false,true]){const v=validate(template(seg,level,safe),level,seg);assert.equal(v.legal,true,v.errors.join('; '));}});
test('official 2026/27 requirements and missing elements',()=>{
 let p=template('FS');p.push(element('3A'));assert.match(validate(p,'Senior Women','FS').errors.join(),/Extra jump/);
 p=template('FS','Junior Women');p.push({kind:'step',code:'StSq',level:4});assert.match(validate(p,'Junior Women','FS').errors.join(),/no step sequence/);
 p=template('FS');p=p.filter(e=>e.code!=='ChSp');assert.match(validate(p,'Senior Women','FS').errors.join(),/choreographic spin missing/);
 p=template('SP','Junior Women');p[2]=element('3F');assert.equal(validate(p,'Junior Women','SP').legal,false);
 p=template('SP','Junior Women');p[4]=element('3A');assert.equal(validate(p,'Junior Women','SP').legal,false);
 p=template('SP');p[0]=element(['4T','3T']);assert.equal(validate(p,'Senior Women','SP').legal,false);
 p=template('SP');p[3]={kind:'spin',code:'CSp',level:4};assert.match(validate(p,'Senior Women','SP').errors.join(),/position must differ/);
});
test('Axel, repetitions, combinations and Euler restrictions',()=>{
 let p=template('FS');p[3]=element('3T');p[7]=element(['2F','2T']);let v=validate(p,'Senior Women','FS');assert.match(v.errors.join(),/Axel-type jump missing/);assert.equal(v.marks[7].zero,true);
 p=template('FS');p[0]=element('3Lz');p[4]=element('3Lz');p[6]=element('3Lz');assert.match(validate(p,'Senior Women','FS').errors.join(),/repeated too many/);
 p=template('FS');p[0]=element(['3Lz','2T']);assert.match(validate(p,'Senior Women','FS').errors.join(),/Too many combinations/);
 p=template('FS');p[1]=element(['3F','2T','2Lo']);p[7]=element(['3T','2A','2A'],true,true);assert.match(validate(p,'Senior Women','FS').errors.join(),/Only one three-jump/);
 p=template('FS');p[0]=element(['3Lz','Eu','3S']);assert.equal(validate(p,'Senior Women','FS').legal,false);
 p=template('FS');p[7]=element(['3T','2T']);p[1]=element(['3F','Eu','3S']);p[4]=element('2A');assert.equal(validate(p,'Senior Women','FS').legal,true,validate(p,'Senior Women','FS').errors.join());
 p=template('FS');p[1]=element(['3F','3S']);assert.match(validate(p,'Senior Women','FS').errors.join(),/connection/);
 p=template('SP');p[0]=element(['3Lo','2T']);assert.match(validate(p,'Senior Women','SP').errors.join(),/repeats/);
});
test('repeated solo triple receives REP 80%; bonuses only last jump boxes',()=>{
 let p=template('FS');p[4]=element('3Lz',true);const v=validate(p,'Senior Women','FS');assert.equal(v.marks[4].rep,true);assert.equal(v.legal,true,v.errors.join());
 p.forEach(e=>e.secondHalf=true);assert.deepEqual(bonusIndices(p,'FS'),[4,6,7]);assert.deepEqual(bonusIndices(template('SP'),'SP'),[4]);
});
test('SOV exact technical call treatment, choreographic GOE, PCS factors and deductions',()=>{
 assert.equal(value('3Lz'),5.9);assert.equal(calledValue({actual:'3Lz',edge:'',rotation:'q'}),5.9);assert.equal(calledValue({actual:'3Lz',edge:'',rotation:'<'}),4.72);assert.equal(calledValue({actual:'3Lz',edge:'',rotation:'<<'}),2.1);assert.equal(value('ChSp1'),3.5);assert.equal(value('ChSq1'),3.5);assert.equal(fallDeduction(5,false),9);assert.equal(fallDeduction(5,true),5);
 const r=simulate(createSkater(),template(),'SP',{seed:'pcs'});assert.equal(r.pcs,round(Object.values(r.components).reduce((a,b)=>a+round(b*1.33),0)));assert.equal(r.total,round(r.tes+r.pcs-r.deductions));
});
test('seeded whole programs are identical; illegal competition blocked, practice marked',()=>{
 const s=createSkater();assert.deepEqual(simulate(s,template(),'SP',{seed:'same'}),simulate(s,template(),'SP',{seed:'same'}));
 const p=template();p.push(element('4Lz'));assert.throws(()=>simulate(s,p,'SP'),/Illegal program/);const r=simulate(s,p,'SP',{seed:'practice',practice:true});assert.equal(r.rows.at(-1).score,0);assert.match(r.rows.at(-1).call,/\*/);assert.ok(r.practice);
});
test('outcomes cover clean, falls, pops, rotation, landing and edge calls',()=>{
 const s=createSkater(58),random=seeded('outcomes');const seen=new Set();
 for(let i=0;i<15000;i++){const j=jumpOutcome(s,'3Lz',{segment:'FS',position:.8,realism:'Realistic'},random);seen.add(j.rotation);seen.add(j.edge);seen.add(j.outcome);if(j.fall)assert.equal(j.grade,-5);if(j.edge==='e'||j.rotation==='<<')assert.ok(j.grade<1);}
 for(const call of ['q','<','<<','e','!'])assert.ok(seen.has(call),call);assert.ok([...seen].some(s=>s.startsWith('Pop')));assert.ok(seen.has('Fall'));assert.ok(seen.has('Clean'));assert.ok(seen.has('Step-out'));assert.ok(seen.has('Hand down'));
});
test('strong skaters outperform weak; no NaNs and recognizable score distribution',()=>{
 const weak=createSkater(25),strong=createSkater(97);let weakScores=[],strongScores=[],weakFalls=0,strongFalls=0,levels=new Set();
 for(let i=0;i<600;i++)for(const [s,scores] of [[weak,weakScores],[strong,strongScores]]){const r=simulate(s,template('FS'),'FS',{seed:'distribution'+i});scores.push(r.total);if(s===weak)weakFalls+=r.falls;else strongFalls+=r.falls;for(const row of r.rows){assert.ok(Number.isFinite(row.score));assert.ok(Number.isFinite(row.bv));assert.ok(row.score>=0);if(row.call.includes('Sp'))levels.add(row.call);}assert.ok(Number.isFinite(r.total));}
 const mean=x=>x.reduce((a,b)=>a+b)/x.length;const sd=x=>Math.sqrt(mean(x.map(n=>(n-mean(x))**2)));
 assert.ok(mean(strongScores)>mean(weakScores)+50);assert.ok(strongFalls<weakFalls/3);assert.ok(strongFalls>0);assert.ok(levels.size>10);assert.ok(new Set(strongScores).size>100);
 console.log(JSON.stringify({weak:{mean:mean(weakScores),sd:sd(weakScores),falls:weakFalls},strong:{mean:mean(strongScores),sd:sd(strongScores),falls:strongFalls}}));
});
test('specific jump skill, fatigue, mental strength and combo difficulty matter',()=>{
 const s=createSkater(80),low=copy(s);low.skills['3Lz']=15;s.skills['3Lz']=98;assert.ok(errorChance(low,'3Lz')>errorChance(s,'3Lz')+.4);
 const tired=copy(s);tired.stats.Stamina=10;assert.ok(errorChance(tired,'3Lz',{segment:'FS',position:1})>errorChance(s,'3Lz',{segment:'FS',position:1}));assert.ok(errorChance(s,'3Lz',{comboIndex:2})>errorChance(s,'3Lz',{comboIndex:0}));
 const nervous=copy(s);nervous.stats['Competition Nerves']=1;nervous.stats['Mental Strength']=1;assert.ok(errorChance(nervous,'3Lz',{pressure:1})>errorChance(s,'3Lz',{pressure:1}));
});
test('NPCs have legal generated layouts for all tiers, profiles and categories',()=>{for(const tier of ['Club','Regional','National','International','Grand Prix','Championship'])for(const level of ['Junior Women','Senior Women'])for(let i=0;i<24;i++){const s=npcSkater(seeded(tier+level+i),tier,i,level),p=npcPrograms(s);for(const seg of ['SP','FS'])assert.equal(validate(p[seg],level,seg).legal,true,`${tier} ${s.profile} ${level} ${seg} ${validate(p[seg],level,seg).errors}`);}});
test('competition ranks actual segment protocols and seeds reproduce',()=>{
 const s=createSkater(),p={SP:template(),FS:template('FS')};const a=simulateCompetition(s,p,{size:24,tier:'Championship',seed:'field'}),b=simulateCompetition(s,p,{size:24,tier:'Championship',seed:'field'});assert.deepEqual(a,b);assert.equal(a.finalResults.length,24);
 a.finalResults.forEach((e,i)=>{assert.equal(e.total,round(e.sp.total+e.fs.total));assert.equal(e.place,i+1);assert.equal(e.sp.rows.length,7);assert.equal(e.fs.rows.length,11);if(i)assert.ok(a.finalResults[i-1].total>=e.total);});
 const illegal=copy(p);illegal.FS.push(element('3A'));assert.throws(()=>simulateCompetition(s,illegal),/illegal/);
});
test('changing only jump-specific skill changes long-run execution outcomes',()=>{
 const high=createSkater(90),low=copy(high);high.skills['3Lz']=98;low.skills['3Lz']=20;let a=0,b=0;
 for(let i=0;i<2500;i++){const ctx={segment:'FS',position:.5,realism:'Realistic'};const x=jumpOutcome(high,'3Lz',ctx,seeded('skill'+i)),y=jumpOutcome(low,'3Lz',ctx,seeded('skill'+i));a+=Number(x.outcome==='Clean'||x.outcome==='Excellent');b+=Number(y.outcome==='Clean'||y.outcome==='Excellent');}
 assert.ok(a>b*2,`clean counts high=${a}, low=${b}`);
});
