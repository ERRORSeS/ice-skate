import {clamp,round} from '../data/elements.js';
import {season,rulesFor} from '../rules/season.js';
export function pcsCalculation(skater,segment,serious,random) {
 const s=skater.stats,day=(random()-.5)*.5,cap=serious>=2?season.pcsCaps.multipleSerious:serious?season.pcsCaps.oneSerious:10;
 const mark=(v,impact)=>round(clamp(v/10+day+(random()-.5)*.28-Math.min(serious,4)*impact,.25,cap));
 const components={Composition:mark(s.Composition,.08),Presentation:mark(s.Performance,.15),'Skating Skills':mark(s['Skating Skills'],.04)};
 const factor=rulesFor(skater.level,segment).pcsFactor;
 return {components,factor,pcs:round(Object.values(components).reduce((a,b)=>a+b,0)*factor)};
}
