import {competitionTiers,programSkater} from '../data/competitionTiers.js';
import {seeded,freshSeed} from './random.js';
import {simulate} from './simulate.js';
import {npcSkater} from '../data/skaters.js';
import {element,template,round,clamp} from '../data/elements.js';
import {rulesFor} from '../rules/season.js';
import {ENGINE_VERSION} from './scoring.js';
import {validate} from '../rules/validate.js';
export function npcPrograms(s,regulations={}) {
 if(s.level.includes('Novice'))return {SP:template('SP',s.level),FS:template('FS',s.level)};
 const safe=s.skills['3Lz']<65||s.profile==='Clean technician';
 const sp=template('SP',s.level,safe),fs=template('FS',s.level,safe);
 if(s.level.startsWith('Custom')){
  const result={SP:sp,FS:fs};for(const seg of ['SP','FS']){
   const r=rulesFor(s.level,seg,regulations),source=template(seg,s.level,r.maxRotations<3),desired=[];
   if(r.requiredCombo)desired.push('CCoSp');if(r.requiredFlying)desired.push('FCSp');if(r.requiredChSp)desired.push('ChSp');if(r.requiredPosition)desired.push('LSp');
   if(desired.length>r.maxSpins)throw Error('Custom spin requirements exceed the configured spin slots');
   const selected=source.filter(e=>e.kind==='jump').slice(0,r.maxJumps).map(e=>structuredClone(e));let combos=0,sequences=0,three=0;
   for(const e of selected){e.jumps=e.jumps.map(j=>Number(j[0])>r.maxRotations?r.maxRotations+j.slice(1):j);if(e.jumps.length>1){combos++;if(e.sequence&&++sequences>r.maxSequences){e.sequence=false;e.jumps=[e.jumps[0],r.maxRotations>=2?'2T':'1T'];}if(e.jumps.length>2&&++three>r.maxThree)e.jumps=e.jumps.slice(0,2);if(combos>r.maxCombos){e.jumps=e.jumps.slice(0,1);e.sequence=false;}}}
   if(r.requiredAxel&&!selected.some(e=>e.jumps.some(j=>j.endsWith('A')))&&selected.length)selected[0]=element(r.maxRotations>=2?'2A':'1A');
   for(const code of desired)selected.push({kind:code==='ChSp'?'choreo':'spin',code,level:code==='ChSp'?1:Math.min(3,r.maxLevel)});
   if(r.maxSteps)selected.push({kind:'step',code:'StSq',level:Math.min(3,r.maxLevel)});if(r.maxChoreo)selected.push({kind:'choreo',code:'ChSq',level:1});result[seg]=selected;
  }return result;
 }
 // Senior SP still requires a triple even in low-tier fields.
 if(!safe&&s.skills['3A']>65){sp[4]=element(s.level.startsWith('Junior')?'2A':'3A',true);fs[0]=element('3A');}
 if(s.skills['4T']>50&&s.profile==='Technical risk taker')fs[0]=element('4T');
 return {SP:sp,FS:fs};
}
export const segmentCompare=(seg)=>(a,b)=>b[seg].total-a[seg].total||(seg==='sp'?b.sp.tes-a.sp.tes:b.fs.pcs-a.fs.pcs);
export function rankResults(list,compare,field){list.sort(compare);let place=1;list.forEach((e,i)=>{if(i&&compare(list[i-1],e)!==0)place=i+1;e[field]=place;});return list;}
export function simulateCompetition(player,programs,{tier='International',size=12,seed=freshSeed(),realism='Realistic',qualify=true,qualificationCutoff=24,entries=[],includeCurrent=true,programOnly=false,currentName='My program',regulations={},durations={},withdrawnIds=[],withdrawAfterSPIds=[],priorCompetitions=[]}={}) {
 const config=competitionTiers[tier],r=rulesFor(player.level,'FS',regulations),segments=r.segments;
 if(!config||!Number.isInteger(size)||size<1||size>60||!Number.isInteger(qualificationCutoff)||qualificationCutoff<1||qualificationCutoff>60)throw Error('Invalid competition settings');
 const custom=[...(includeCurrent?[{skater:player,programs,programOnly,name:programOnly?currentName:player.name}]:[]),...entries];
 if(!custom.length)throw Error('Add at least one program entry');if(custom.length>size)throw Error(`Choose a larger field or remove entries (${custom.length} entries, ${size} places)`);
 const field=custom.map((entry,i)=>{
  const level=entry.skater?.level??player.level;if(level!==player.level)throw Error('All entries must use the same division/category');
  const name=String(entry.name||entry.skater?.name||`Program ${i+1}`).slice(0,60);
  const skater=programOnly||entry.programOnly?programSkater(tier,level,name):{...structuredClone(entry.skater),name};
  if(!programOnly&&!entry.programOnly&&(skater.age<r.ageMin||skater.age>=r.ageMaxExclusive))throw Error(`${name}: age on July 1 is outside the division range`);
  for(const seg of segments)if(!entry.withdrawn&&(!Array.isArray(entry.programs?.[seg])||!validate(entry.programs[seg],level,seg,{regulations}).legal))throw Error(`${name}: ${seg} is illegal`);
  return {skater,programs:structuredClone(entry.programs),durations:entry.durations??durations,withdrawn:!!entry.withdrawn,isPlayer:true};
 });
 const pressure=config.pressure,npcCount=size-field.length;
 for(let i=0;i<npcCount;i++){const s=npcSkater(seeded(`roster:${tier}:${player.level}:${i}`),tier,i,player.level);s.persistentId=`npc:${tier}:${player.level}:${i}`;const appearances=priorCompetitions.flatMap(c=>c.fsResults??[]).filter(e=>e.skater?.persistentId===s.persistentId);s.competitionHistory=appearances.map(e=>({total:e.total,place:e.place,engineVersion:e.fs?.engineVersion??'legacy'}));const development=seeded(`development:${s.persistentId}`);let change=0;for(let h=0;h<appearances.length;h++)change+=(development()-.45)*1.2;change=clamp(change,-4,4);for(const k of Object.keys(s.stats))s.stats[k]=clamp(s.stats[k]+change,1,99);for(const k of Object.keys(s.skills))s.skills[k]=clamp(s.skills[k]+change,1,99);const p=npcPrograms(s,regulations);field.push({skater:s,programs:p,isPlayer:false});}
 field.forEach((e,i)=>{e.id=i;e.withdrawn=!!e.withdrawn||withdrawnIds.includes(i);});
 const simulateEntry=(e,seg)=>simulate(e.skater,e.programs[seg],seg,{seed:`${seed}:${seg}:${e.id}`,realism,pressure,regulations,judgeCount:config.judges,duration:e.durations?.[seg]??null});
 const active=field.filter(e=>!e.withdrawn);let spResults=[],finalists;
 if(segments.includes('SP')){
  active.forEach(e=>{e.sp=simulateEntry(e,'SP');});spResults=rankResults([...active],segmentCompare('sp'),'spPlace');
  finalists=qualify?spResults.filter(e=>e.spPlace<=qualificationCutoff):[...spResults];
 }else finalists=[...active];
 const withdrawalsAfterSP=finalists.filter(e=>withdrawAfterSPIds.includes(e.id));finalists=finalists.filter(e=>!withdrawAfterSPIds.includes(e.id));const orderRandom=seeded(`${seed}:FS-order`);const startingOrder=[...finalists].reverse();if(!segments.includes('SP')){for(let i=startingOrder.length-1;i>0;i--){const j=Math.floor(orderRandom()*(i+1));[startingOrder[i],startingOrder[j]]=[startingOrder[j],startingOrder[i]];}}else{for(let start=0;start<startingOrder.length;){let end=start+1;while(end<startingOrder.length&&startingOrder[end].spPlace===startingOrder[start].spPlace)end++;for(let i=end-1;i>start;i--){const j=start+Math.floor(orderRandom()*(i-start+1));[startingOrder[i],startingOrder[j]]=[startingOrder[j],startingOrder[i]];}start=end;}}startingOrder.forEach((e,i)=>{e.fsStart=i+1;e.fs=simulateEntry(e,'FS');e.total=round((e.sp?.total??0)+e.fs.total);});
 const fsResults=rankResults([...finalists],segmentCompare('fs'),'fsPlace');
 const finalCompare=(a,b)=>b.total-a.total||b.fs.total-a.fs.total||a.fsPlace-b.fsPlace||(a.spPlace??0)-(b.spPlace??0);
 const finalResults=rankResults([...finalists],finalCompare,'place');
 return {engineVersion:ENGINE_VERSION,season:r.season,division:player.level,preset:r.official?'Official ISU 2026/27':'Custom gameplay',regulations:structuredClone(r),seed,tier,judgeCount:config.judges,segments,spResults,fsResults,finalResults,qualified:finalists.length,qualificationCutoff,fsStartingOrder:startingOrder.map(e=>e.id),withdrawn:[...field.filter(e=>e.withdrawn),...withdrawalsAfterSP],nonQualifiers:spResults.filter(e=>!e.fs)};
}
