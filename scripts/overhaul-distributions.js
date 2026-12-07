import {createSkater} from '../src/data/skaters.js';import {template,round} from '../src/data/elements.js';import {simulate} from '../src/simulation/simulate.js';import {simulateCompetition} from '../src/simulation/competitionSimulation.js';
const summary=x=>{const mean=x.reduce((a,b)=>a+b,0)/x.length;return {mean:round(mean),sd:round(Math.sqrt(x.reduce((s,v)=>s+(v-mean)**2,0)/x.length)),min:Math.min(...x),max:Math.max(...x)};};
const report={engine:'2.0.0',sampleSizePerProfile:1000,profiles:[],competitions:[]};
for(const ability of [25,55,78,97])for(const level of ['Basic Novice Women','Advanced Novice Women','Junior Women','Senior Women']){
 const skater={...createSkater(ability),level,age:level.includes('Novice')?12:level.startsWith('Junior')?15:18},program=template('FS',level),results=Array.from({length:1000},(_,i)=>simulate(skater,program,'FS',{seed:`audit:${i}`}));let jumps=0,clean=0,falls=0;const levels={};
 for(const r of results){if(!Number.isFinite(r.total))throw Error('Nonfinite score');falls+=r.falls;for(const row of r.rows){for(const j of row.parts){if(j.actual==='Eu')continue;jumps++;if(['Clean','Excellent'].includes(j.outcome))clean++;}if(row.features.length)levels[row.call]=(levels[row.call]??0)+1;}}
 report.profiles.push({ability,division:level,total:summary(results.map(r=>r.total)),pcs:summary(results.map(r=>r.pcs)),cleanJumpRate:round(clean/jumps),fallsPerProgram:round(falls/1000),spinStepCalls:levels});
}
for(const tier of ['Club','National','Championship']){const winners={},scores=[];for(let i=0;i<100;i++){const p={SP:template(),FS:template('FS')},r=simulateCompetition(createSkater(),p,{tier,size:30,qualificationCutoff:20,seed:`rank:${i}`});const winner=r.finalResults[0];winners[winner.skater.name]=(winners[winner.skater.name]??0)+1;scores.push(winner.total);if(r.fsResults.length!==20)throw Error('Qualification mismatch');}report.competitions.push({tier,winners,winningScores:summary(scores)});}
console.log(JSON.stringify(report,null,2));
