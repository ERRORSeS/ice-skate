import {clamp} from '../data/elements.js';
import {featureNames,plannedFeatures,requiredRevolutions} from '../data/spinFeatures.js';
export function spinOutcome(skater,e,ctx,random) {
 const r=ctx.rules??{},step=e.code==='StSq',choreo=e.code.startsWith('Ch');
 const skill=step?skater.stats['Step Sequences']:e.code==='ChSq'?(skater.stats.Performance+skater.stats['Skating Skills'])/2:skater.stats.Spins;
 const fatigue=(ctx.position??0)*(100-skater.stats.Stamina)/18;
 const metrics={positionStability:clamp(skill+(random()-.5)*20-fatigue,1,100),rotationSpeed:clamp(skill+(random()-.5)*18-fatigue,1,100),centring:clamp(skill+(random()-.5)*20,1,100),entryQuality:clamp(skill+(random()-.5)*20,1,100),exitQuality:clamp(skill+(random()-.5)*20-fatigue,1,100)};
 const used=ctx.usedFeatures??new Set();let attempted=choreo?[]:plannedFeatures(e);if(r.novice&&!r.advanced&&!e.features&&e.code.startsWith('C'))attempted=attempted.map((f,i)=>({...f,foot:i%2+1}));const featureResults=[],footCredits={1:0,2:0};let variations=0;
 for(const [i,f] of attempted.entries()){
  const id=typeof f==='string'?f:f.id,foot=f.foot??1;let reason='';
  if(!Object.hasOwn(featureNames,id))reason='Unknown feature';
  else if(step&&!['variety','rotation','body','turnCombos'].includes(id))reason='Not a step-sequence feature';
  else if(!step&&['variety','rotation','body','turnCombos'].includes(id))reason='Not a spin feature';
  else if(id==='fly'&&!e.code.startsWith('F'))reason='Requires flying entry';
  else if(id==='footJump'&&!e.code.startsWith('C')&&!e.code.startsWith('FC'))reason='Requires change of foot';
  else if(['layback','biellmann','laybackVariation'].includes(id)&&e.code!=='LSp'&&!e.code.includes('CoSp'))reason='Requires layback position';
  else if(id==='camel'&&!e.code.includes('CSp')&&!e.code.includes('CoSp'))reason='Requires camel position';
  else if(id==='sit'&&!e.code.includes('SSp')&&!e.code.includes('CoSp'))reason='Requires sit position';
  else if(id==='upright'&&!e.code.includes('USp')&&!e.code.includes('CoSp'))reason='Requires upright position';
  else if(featureResults.some(x=>x.id===id))reason='Duplicate within element';
  else if(!step&&used.has(id))reason='Feature already attempted earlier in program';
  else if(r.basic&&['SSp','LSp','CSp','USp'].includes(e.code))reason='Basic novice position spin permits no level features';
  else if(r.novice&&!r.advanced&&step&&!['variety','rotation'].includes(id))reason='Feature not credited in this novice division';
  else if(featureResults.filter(f=>f.credited).length>=Math.min(e.level??4,r.maxLevel??4))reason='Planned/division level cap reached';
  else if(!step&&e.code.startsWith('C')&&footCredits[foot]>=(r.novice&&!r.advanced?1:2))reason='Feature limit on this foot reached';
  else if(['camel','sit','upright','laybackVariation'].includes(id)&&variations>=2)reason='Maximum two difficult variations per spin';
  else if(random()>clamp(.15+(skater.featureMastery?.[id]??skill)*.008+((ctx.form??0)-fatigue)*.008-i*.015,.05,.97))reason='Execution did not satisfy feature';
  if(!step)used.add(id);
  const credited=!reason;if(credited){footCredits[foot]++;if(['camel','sit','upright','laybackVariation'].includes(id))variations++;}
  featureResults.push({id,name:featureNames[id]??id,foot,mastery:skater.featureMastery?.[id]??skill,credited,reason:reason||'Achieved'});
 }
 if(step&&!featureResults.some(f=>f.id==='variety'&&f.credited)){for(const f of featureResults)if(f.credited){f.credited=false;f.reason='Compulsory difficult-turn variety not achieved';}}
 const required=requiredRevolutions(e,ctx);let revolutions=Math.max(required,attempted.some(f=>f.id==='eight')?8:0),fall=false,zero=false,reduced=false,issues=[];
 const error=random();if(error<.008+(100-skill)*.00024){fall=true;issues.push('Fall');revolutions=Math.max(0,required-3-Math.floor(random()*4));}
 else if(error<.10+(100-skill)*.0025){const issue=['Travelling','Weak position','Slow rotation','Insufficient revolutions'][Math.floor(random()*4)];issues.push(issue);if(issue==='Insufficient revolutions')revolutions=Math.max(0,required-1-Math.floor(random()*3));if(issue==='Weak position'&&e.code.includes('CoSp'))reduced=true;}
 if(issues.includes('Weak position')){const target=featureResults.find(f=>f.credited&&['camel','sit','upright','laybackVariation'].includes(f.id));if(target){target.credited=false;target.reason='Basic position not maintained';}}
 const limit=Math.min(e.level??4,r.maxLevel??4);let level=choreo?1:Math.min(limit,featureResults.filter(f=>f.credited).length);
 if(!choreo&&r.basic&&['SSp','LSp','CSp','USp'].includes(e.code)&&attempted.length)zero=true;
 if(step&&random()>clamp(.45+skill*.005,.4,.96)){zero=true;issues.push('Fewer than two clean difficult turns');}
 if(choreo&&skill<40&&random()<.08){zero=true;issues.push('Required choreographic movements not confirmed');}
 if(!step&&!choreo&&metrics.positionStability<20){zero=true;issues.push('No valid basic position sustained');}
 if(!step&&revolutions<3){zero=true;issues.push('Fewer than three revolutions');}
 // Rotation/position requirements are execution checks, never an unexplained level drop.
 if(revolutions<required&&revolutions>=3){const rejected=featureResults.filter(f=>f.credited).at(-1);if(rejected){rejected.credited=false;rejected.reason='Required feature revolutions not sustained';level=Math.min(limit,featureResults.filter(f=>f.credited).length);}}
 if(choreo)level=1;
 let grade=clamp(Math.round((Object.values(metrics).reduce((a,b)=>a+b,0)/5-55)/12+(random()-.5)), -3,5);
 if(issues.length)grade=clamp(Math.min(grade,4)-2,-5,1);if(fall)grade=-5;if(revolutions<required)grade=clamp(grade-(required-revolutions>=3?3:1),-5,5);
 const outcome=(choreo?'Choreographic element':`Level ${level||'B'} · ${featureResults.filter(f=>f.credited).length}/${attempted.length} credited features`)+(issues.length?' · '+issues.join(' · '):'');
 return {call:e.code+(choreo?'1':level||'B')+(reduced?'V':''),level,grade,fall,zero,outcome,reduced,featureResults,requiredRevolutions:required,revolutions,metrics};
}
