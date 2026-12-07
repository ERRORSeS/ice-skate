import {judgeGOE} from './judgingPanel.js';
import {value,goeValue,round} from '../data/elements.js';
export const ENGINE_VERSION='2.0.0';
export function scoreElement({calls,grade=0,invalid=false,baseFactor=1,bonuses=0,plannedBaseValue=0,judgeCount=1,random=()=>.5}){
 const valid=invalid?[]:calls.filter(c=>!c.invalid&&value(c.call)>0);
 const executedBaseValue=round(valid.reduce((s,c)=>s+value(c.call),0));
 const reference=valid.reduce((best,c)=>value(c.call)>(best?value(best.call):0)?c:best,null);
 const adjustedBaseValue=round(executedBaseValue*baseFactor);
 const panel=judgeGOE(reference?.call??null,grade,judgeCount,random);const goePoints=executedBaseValue>0?panel.points:0;
 const additionalBonuses=executedBaseValue>0?round(bonuses):0;
 return {plannedBaseValue,executedBaseValue,adjustedBaseValue,goeGrade:panel.grade,judgeGrades:panel.grades,goePoints,additionalBonuses,goeReference:reference?.call??null,score:round(adjustedBaseValue+goePoints+additionalBonuses)};
}
export function noviceJumpBonuses(rows,r,segment){
 let axel=false;const triples=new Set(),families=new Set();
 for(const row of rows){let bonus=0;for(const j of row.parts??[]){if(j.invalid||!j.bv||j.actual==='Eu')continue;families.add(j.actual.slice(1));if(!r.technicalBonus||j.fall||j.edge==='e'||['<','<<'].includes(j.rotation))continue;
 if(j.actual==='2A'&&!axel){axel=true;bonus+=r.technicalBonus;}else if(j.actual.startsWith('3')&&!triples.has(j.actual)&&triples.size<(segment==='SP'?1:2)){triples.add(j.actual);bonus+=r.technicalBonus;}}
 if(bonus)row.call+=' b';row.additionalBonuses=bonus;row.score=round(row.adjustedBaseValue+row.goePoints+bonus);}
 return r.novice&&segment==='FS'&&families.size===6?r.varietyBonus:0;
}
