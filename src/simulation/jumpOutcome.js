import {model} from '../data/probabilities.js';
import {clamp,family,value} from '../data/elements.js';
export function effectiveAbility(skater,jump,ctx={}) {
 const s=skater.stats;const position=ctx.position??0, stamina=s.Stamina/100;
 const fatigue=position*(model.fatigueBase+(1-stamina)*model.fatigueStaminaScale)*(ctx.segment==='FS'?1:.5);
 const pressure=ctx.pressure??.5;
 const mental=((s['Mental Strength']-70)*model.pressureMental+(s['Competition Nerves']-70)*model.pressureNerves)*pressure;
 const readiness=((skater.confidence??70)-70)*.025+((skater.experience??70)-70)*.02+((skater.programFamiliarity??70)-70)*.025+((skater.health??100)-100)*.10+((skater.recovery??100)-100)*.04;
 const difficulty=Math.max(0,value(jump)-5.3)*1.05;
 const ability=readiness+(skater.skills[jump]??s['Jump Technique'])*model.specificWeight+s['Jump Technique']*model.techniqueWeight+s['Jump Consistency']*model.consistencyWeight+s['Mental Strength']*model.mentalWeight+mental+(ctx.form??0)+(ctx.momentum??0)-fatigue-difficulty-(ctx.comboIndex??0)*model.combinationPenalty-((ctx.comboIndex??0)>1?model.thirdPenalty:0);
 return {ability,fatigue};
}
export function errorChance(skater,jump,ctx={}) {const {ability}=effectiveAbility(skater,jump,ctx);return clamp((model.minimumError+.77/(1+Math.exp((ability-model.logisticCenter)/model.logisticScale)))*model.presets[ctx.realism??'Realistic'].error,model.minimumError,model.maxError);}
export function jumpOutcome(skater,jump,ctx,random) {
 const s=skater.stats,{ability,fatigue}=effectiveAbility(skater,jump,ctx),preset=model.presets[ctx.realism??'Realistic'];
 const risk=errorChance(skater,jump,ctx);let actual=jump,rotation='',edge='',outcome='Clean',fall=false,breaks=false,reduction=0;
 const starting=clamp(Math.round((ability-55)/11+(random()-.5)*2),0,5);
 if(random()<risk){
  const weights=[model.errors.pop*(1+(100-s['Jump Consistency'])/100),model.errors.fall*(1+(100-s['Landing Quality'])/120),model.errors.rotation*preset.calls*(1+(100-s.Rotation)/65+fatigue/30),model.errors.landing*(1+(100-s['Landing Quality'])/100)];
  const pick=random()*weights.reduce((a,b)=>a+b,0);let k=0,acc=weights[0];while(pick>acc&&k<3)acc+=weights[++k];
  if(k===0&&Number(jump[0])>1){const n=random()<.7?1:Number(jump[0])-1;actual=n+family(jump);outcome=`Pop to ${actual}`;reduction=2;}
  else if(k===1){fall=true;breaks=true;outcome='Fall';reduction=5;}
  else if(k===2){const severity=clamp((100-s.Rotation)/150+random()*.8+fatigue/120,0,1);rotation=severity>.86?'<<':severity>.48?'<':'q';reduction=model.reductions[rotation];outcome=rotation==='q'?'Landed on the quarter':rotation==='<'?'Underrotated':'Downgraded';
   if(random()<.32){outcome+=' with step-out';reduction+=3;breaks=true;}
   else if(random()<.12){outcome+=' with fall';fall=true;breaks=true;reduction+=5;}
  }else{const severity=clamp(Math.floor(random()*model.landing.length+(70-s['Landing Quality'])/35),0,model.landing.length-1);[outcome,reduction]=model.landing[severity];breaks=outcome==='Step-out';}
 }
 // Technical calls may coexist with landing errors; edge errors only apply to F/Lz.
 if(['F','Lz'].includes(family(actual))&&random()<clamp((100-s['Takeoff Quality'])*.0022*preset.calls,.005,.23)){
  edge=random()<(100-s['Takeoff Quality'])/140?'e':'!';reduction+=model.reductions[edge];outcome+=edge==='e'?', wrong takeoff edge':', unclear edge';
 }
 if(!rotation&&Number(actual[0])>=2&&random()<clamp((100-s.Rotation)*.0008*preset.calls+fatigue*.0005,.003,.12)){rotation='q';reduction+=2;outcome+=', landed on the quarter';}
 if(outcome==='Clean'&&starting>=3)outcome='Excellent';
 const mistake=reduction>0;let grade=clamp((mistake?Math.min(starting,4):starting)-reduction,-5,5);
 if(fall)grade=-5;
 if(rotation==='<<'||edge==='e'||breaks||outcome==='Two-foot landing')grade=Math.min(grade,-1);
 if(rotation==='<'||rotation==='q')grade=Math.min(grade,0);
 return {planned:jump,actual,rotation,edge,call:actual+edge+rotation,outcome,fall,breaks,grade,starting,reduction,risk};
}
