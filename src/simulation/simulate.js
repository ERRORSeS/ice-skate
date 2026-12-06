import {value,goeValue,round,clamp} from '../data/elements.js';
import {model} from '../data/probabilities.js';
import {validate} from '../rules/validate.js';
import {fallDeduction,season} from '../rules/season.js';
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
 const planned=validate(program,skater.level,segment);
 if(!planned.legal&&!options.practice)throw new Error('Illegal program: '+planned.errors.join('; '));
 const form=(random()+random()-1)*model.dayVariation;let momentum=0,falls=0;
 const executed=program.map((e,i)=>{
  const ctx={segment,position:i/Math.max(1,program.length-1),realism,pressure:options.pressure??.5,form,momentum};
  if(e.kind!=='jump') {const result=spinOutcome(skater,e,ctx,random);falls+=Number(result.fall);if(result.fall)momentum=clamp(momentum-2,-3,3);return {e,result};}
  const results=e.jumps.map((j,k)=>j==='Eu'?{actual:'Eu',call:'Eu',outcome:'Euler connection',grade:5,fall:false,breaks:false}:jumpOutcome(skater,j,{...ctx,comboIndex:k},random));
  const elementFalls=results.filter(j=>j.fall).length;falls+=elementFalls;
  momentum=clamp(momentum*.6+(elementFalls?-2:results.every(j=>j.grade>=1)?.65:-.5),-3,3);
  return {e:{...e,role:planned.roles[i],jumps:results.map(j=>j.actual)},results};
 });
 const actual=validate(executed.map(x=>x.e),skater.level,segment,{performed:true});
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
   const starting=Math.min(...x.results.filter(j=>j.actual!=='Eu').map(j=>j.starting??0));
   const reduction=x.results.reduce((s,j)=>s+(j.reduction??0),0);
   grade=clamp(Math.min(starting,reduction>0?4:5)-reduction,-5,5);
   if(x.results.some(j=>j.fall))grade=-5;
   if(x.results.some(j=>j.rotation==='<<'||j.edge==='e'||j.breaks||j.outcome==='Two-foot landing'))grade=Math.min(grade,-1);
   if(x.results.some(j=>j.rotation==='q'||j.rotation==='<'))grade=Math.min(grade,0);
   if(segment==='SP'&&parts.some(j=>j.invalid))grade=-5;
   if(segment==='FS'&&parts.some(j=>j.invalid))grade=Math.min(grade,-1);
   const highest=valid.reduce((best,j)=>j.bv> (best?.bv??-1)?j:best,null);
   if(highest)goe=goeValue(highest.call,grade);
   if(rep)bv*=season.repeatSoloFactor;
   if(bonus)bv*=season.bonus;
   call=parts.map(j=>j.call+(j.invalid?'*':'')).join('+')+(x.e.sequence?'+SEQ':'')+(rep?'+REP':'')+(bonus?' x':'');
   outcome=parts.map(j=>`${j.actual}: ${j.outcome}${j.invalid?' (no value)':''}`).join(' · ');
  }else{
   const result=x.result;call=result.call;grade=result.grade;bv=value(call);goe=goeValue(call,grade);outcome=result.outcome;
   if(mark.zero||result.zero){bv=0;goe=0;call+='*';outcome+=' · No value';}
  }
  bv=round(bv);goe=round(goe);return {planned:program[i],call,outcome,bv,goe,grade,score:round(bv+goe),parts,bonus,rep,reasons:mark.reasons};
 });
 const tes=round(rows.reduce((s,r)=>s+r.score,0));const serious=executed.reduce((s,x)=>s+(x.results?x.results.filter(j=>j.fall||j.breaks).length:Number(x.result.fall)),0);
 const pcs=pcsCalculation(skater,segment,serious,random),deductions=fallDeduction(falls,skater.level.startsWith('Junior'));
 return {seed,realism,segment,skater:structuredClone(skater),rows,tes,...pcs,falls,deductions,total:round(tes+pcs.pcs-deductions),practice:!!options.practice,plannedLegal:planned.legal,validation:actual.errors};
}
export function estimate(skater,e,index,length,segment,realism='Realistic') {
 if(e.kind!=='jump')return {success:null,difficulty:e.level===4?'Advanced':'Moderate'};
 const success=e.jumps.filter(j=>j!=='Eu').reduce((p,j,k)=>p*(1-errorChance(skater,j,{position:index/Math.max(1,length-1),segment,comboIndex:k,realism})),1);
 return {success:Math.round(success*100),difficulty:success>.8?'Comfortable':success>.55?'Challenging':'High risk'};
}
