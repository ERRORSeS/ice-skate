import {trimmed} from './judgingPanel.js';
import {clamp,round} from '../data/elements.js';
import {season,rulesFor} from '../rules/season.js';
export function pcsCalculation(skater,segment,serious,random,context={}) {
 const r=context.rules??rulesFor(skater.level,segment),s=skater.stats,day=(random()-.5)*.25+(context.form??0)*.015,cap=serious>=2?season.pcsCaps.multipleSerious:serious?season.pcsCaps.oneSerious:10;
 const panelMarks={};const mark=(v,impact,key)=>{const center=clamp(v/10+day-Math.min(serious,4)*impact,.25,cap);const judges=Array.from({length:context.judgeCount??9},()=>clamp(Math.round((center+(random()-.5)*.5)*4)/4,.25,cap));panelMarks[key]=judges;return trimmed(judges);};
 const cs=skater.componentSkills??{};const avg=(keys,fallback)=>keys.reduce((sum,k)=>sum+(cs[k]??fallback),0)/keys.length;const components={Composition:mark(avg(['structure','space','transitions','musicalStructure','choreography'],s.Composition),.08,'Composition'),Presentation:mark(avg(['expression','musicality','projection','confidence'],s.Performance),.15,'Presentation'),'Skating Skills':mark(avg(['edges','balance','flow','speed','control'],s['Skating Skills']),.04,'Skating Skills')};
 const factor=r.pcsFactor;
 return {components,panelMarks,factor,factoredComponents:Object.fromEntries(Object.entries(components).map(([k,v])=>[k,round(v*factor)])),pcs:round(Object.values(components).reduce((a,b)=>a+round(b*factor),0))};
}
