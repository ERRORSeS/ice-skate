import {scoreElement,noviceJumpBonuses,ENGINE_VERSION} from './scoring.js';
import {value,goeValue,round,clamp,base} from '../data/elements.js';
import {model} from '../data/probabilities.js';
import {validate} from '../rules/validate.js';
import {rulesFor,deductionItems,season} from '../rules/season.js';
import {seeded,freshSeed} from './random.js';
import {jumpOutcome,errorChance} from './jumpOutcome.js';
import {spinOutcome} from './spinOutcome.js';
import {pcsCalculation} from './pcsCalculation.js';
export function calledValue(j) {
 const code=j.actual+j.edge+j.rotation;
 // The SOV includes combined edge/rotation calls; no compounded approximation.
 return value(code);
}
export function simulate(skater,program,segment,options={}) {
 const seed=options.seed??freshSeed(),random=seeded(seed),realism=options.realism??'Realistic';
 const rules=rulesFor(skater.level,segment,options.regulations);const validationOptions={regulations:options.regulations};const planned=validate(program,skater.level,segment,validationOptions);
 if(!planned.legal&&!options.practice)throw new Error('Illegal program: '+planned.errors.join('; '));
 const form=(random()+random()-1)*model.dayVariation,usedFeatures=new Set();let momentum=0,falls=0;
 const executed=program.map((e,i)=>{
  const ctx={rules,usedFeatures,segment,position:i/Math.max(1,program.length-1),realism,pressure:options.pressure??.5,form,momentum};
  if(e.kind!=='jump') {const result=spinOutcome(skater,e,ctx,random);falls+=Number(result.fall);if(result.fall)momentum=clamp(momentum-2,-3,3);return {e:{...e,level:result.level},result};}
  const results=e.jumps.map((j,k)=>j==='Eu'?{actual:'Eu',call:'Eu',outcome:'Euler connection',grade:5,fall:false,breaks:false}:jumpOutcome(skater,j,{...ctx,comboIndex:k},random));
  const elementFalls=results.filter(j=>j.fall).length;falls+=elementFalls;
  momentum=clamp(momentum*.6+(elementFalls?-2:results.every(j=>j.grade>=1)?.65:-.5),-3,3);
  return {e:{...e,role:planned.roles[i],jumps:results.map(j=>j.actual)},results};
 });
 const actual=validate(executed.map(x=>x.e),skater.level,segment,{performed:true,regulations:options.regulations});
 const rows=executed.map((x,i)=>{
  const mark=actual.marks[i];let bv=0,goe=0,grade=0,call='',outcome='',parts=[],rep=mark.rep,bonus=actual.bonuses.includes(i);
  if(x.results){
   let broken=false;
   parts=x.results.map((j,k)=>{
    const invalid=mark.zero||mark.jumps[k]||broken;
    const part={...j,invalid,bv:invalid?0:calledValue(j)};
    if(j.breaks)broken=true;
    return part;
   });
   const valid=parts.filter(j=>!j.invalid&&j.actual!=='Eu');
   bv=valid.reduce((s,j)=>s+j.bv,0);
   const starts=x.results.filter(j=>j.actual!=='Eu').map(j=>j.starting??0);const starting=starts.length?Math.min(...starts):0;
   const reduction=x.results.reduce((s,j)=>s+(j.reduction??0),0);
   grade=clamp(Math.min(starting,reduction>0?4:5)-reduction,-5,5);
   if(x.results.some(j=>j.fall))grade=-5;
   if(x.results.some(j=>j.rotation==='<<'||j.edge==='e'||j.breaks||j.outcome==='Two-foot landing'))grade=Math.min(grade,-1);
   if(x.results.some(j=>j.rotation==='q'||j.rotation==='<'))grade=Math.min(grade,0);
   if(segment==='SP'&&parts.some(j=>j.invalid))grade=-5;
   if(segment==='FS'&&parts.some(j=>j.invalid))grade=Math.min(grade,-1);
   const highest=valid.reduce((best,j)=>j.bv> (best?.bv??-1)?j:best,null);
   if(highest)goe=goeValue(highest.call,grade);
   if(rep)bv*=rules.repeatSoloFactor;
   if(bonus)bv*=rules.bonusFactor;
   call=parts.map(j=>j.call+(j.invalid?'*':'')).join('+')+(x.e.sequence?'+SEQ':'')+(rep?'+REP':'')+(bonus?' x':'');
   outcome=parts.map(j=>`${j.actual}: ${j.outcome}${j.invalid?' (no value)':''}`).join(' · ');
  }else{
   const result=x.result;call=result.call;grade=result.grade;bv=value(call);goe=goeValue(call,grade);outcome=result.outcome;
   if(mark.zero||result.zero){bv=0;goe=0;call+='*';outcome+=' · No value';}
  }
  const scored=scoreElement({calls:x.results?parts.map(j=>({call:j.call,invalid:j.invalid})): [{call:x.result.call,invalid:mark.zero||x.result.zero}],grade,baseFactor:(rep?rules.repeatSoloFactor:1)*(bonus?rules.bonusFactor:1),plannedBaseValue:base(program[i]),judgeCount:options.judgeCount??9,random});
  return {planned:program[i],call,outcome,...scored,bv:scored.adjustedBaseValue,goe:scored.goePoints,grade:scored.goeGrade,parts,bonus,rep,reasons:mark.reasons,features:x.result?.featureResults??[],spinMetrics:x.result?.metrics,revolutions:x.result?.revolutions,requiredRevolutions:x.result?.requiredRevolutions};
 });
 const outsideEvents=[];for(let i=0;i<program.length-1;i++)if(random()<.0005+(100-skater.stats['Skating Skills'])*.00008)outsideEvents.push({afterElement:i+1,description:'Fall during connecting skating, outside an element'});
 const programBonus=noviceJumpBonuses(rows,rules,segment);
 const tes=round(rows.reduce((s,r)=>s+r.score,0)+programBonus),outsideFalls=Math.max(0,Math.floor(options.outsideFalls??outsideEvents.length));const serious=executed.reduce((s,x)=>s+(x.results?x.results.filter(j=>j.fall||j.breaks).length:Number(x.result.fall)),0)+outsideFalls;
 const pcs=pcsCalculation(skater,segment,serious,random,{rules,form,program,judgeCount:options.judgeCount??9});
 const deductionsList=deductionItems(rules,{inside:falls,outside:outsideFalls,duration:options.duration??null}),deductions=round(deductionsList.reduce((s,d)=>s+d.points,0));
 const result={engineVersion:ENGINE_VERSION,season:season.id,division:skater.level,preset:rules.official?'Official ISU 2026/27':'Custom gameplay',regulations:structuredClone(rules),seed,realism,segment,skater:structuredClone(skater),rows,tes,...pcs,falls:falls+outsideFalls,insideFalls:falls,outsideFalls,outsideEvents,deductions,deductionsList,programBonus,total:round(tes+pcs.pcs-deductions),practice:!!options.practice,plannedLegal:planned.legal,validation:actual.errors};
 if(rules.official&&options.duration!==undefined&&options.duration!==null&&options.duration<=rules.duration-rules.tolerance-30){for(const row of rows){row.adjustedBaseValue=0;row.bv=0;row.goePoints=0;row.goe=0;row.additionalBonuses=0;row.score=0;row.call+='*';row.reasons.push('Program too short: no marks awarded under Rule 502');}return {...result,noMarks:true,tes:0,pcs:0,components:Object.fromEntries(Object.keys(result.components).map(k=>[k,0])),factoredComponents:Object.fromEntries(Object.keys(result.components).map(k=>[k,0])),programBonus:0,deductions:0,deductionsList:[{reason:'Program too short: no marks awarded (Rule 502)',points:0}],total:0};}
 return result;
}
export function estimate(skater,e,index,length,segment,realism='Realistic') {
 if(e.kind!=='jump')return {success:null,difficulty:e.level===4?'Advanced':'Moderate'};
 const success=e.jumps.filter(j=>j!=='Eu').reduce((p,j,k)=>p*(1-errorChance(skater,j,{position:index/Math.max(1,length-1),segment,comboIndex:k,realism})),1);
 return {success:Math.round(success*100),difficulty:success>.8?'Comfortable':success>.55?'Challenging':'High risk'};
}
