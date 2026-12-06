import {clamp} from '../data/elements.js';
import {model} from '../data/probabilities.js';
export function spinOutcome(skater,e,ctx,random) {
 const skill=e.code==='StSq'?skater.stats['Step Sequences']:e.code==='ChSq'?(skater.stats.Performance+skater.stats['Skating Skills'])/2:skater.stats.Spins;
 const fatigue=(ctx.position??0)*(100-skater.stats.Stamina)/18;
 let features=0;const target=e.level??4;
 for(let i=0;i<target;i++)if(random()<clamp(model.spinBaseFeature+skill*model.spinSkillFeature-fatigue*.01-i*.018,.10,.95))features++;
 const choreo=e.code.startsWith('Ch');let level=choreo?1:features;
 let outcome=choreo?'Choreographic movements confirmed':`Level ${level||'B'} · ${features}/${target} features achieved`;
 let grade=clamp(Math.round((skill-55)/12+(random()-.5)*2),-2,5),fall=false,zero=false,reduced=false;
 const error=random();
 if(error<model.spinFallBase+(100-skill)*model.spinFallSkill){fall=true;grade=-5;outcome+=' · Fall';if(features===0)zero=true;}
 else if(error<.10+(100-skill)*.0025){const issues=['Travelling','Weak position','Slow rotation','Lost feature'];const issue=issues[Math.floor(random()*issues.length)];outcome+=` · ${issue}`;grade=clamp(grade-2,-5,1);if(issue==='Lost feature'&&!choreo)level=Math.max(0,level-1);if(e.code.includes('CoSp')&&issue==='Weak position')reduced=true;}
 if(choreo&&skill<40&&random()<.08){zero=true;outcome='Required movements/revolutions not confirmed';}
 const call=e.code+(choreo?'1':level||'B')+(reduced?'V':'');
 return {call,level,grade,fall,zero,outcome,reduced};
}
