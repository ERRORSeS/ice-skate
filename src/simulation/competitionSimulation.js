import {competitionTiers,programSkater} from '../data/competitionTiers.js';
import {seeded,freshSeed} from './random.js';
import {simulate} from './simulate.js';
import {npcSkater} from '../data/skaters.js';
import {element,template,round} from '../data/elements.js';
import {validate} from '../rules/validate.js';
export function npcPrograms(s) {
 const safe=s.skills['3Lz']<65||s.profile==='Clean technician';
 const sp=template('SP',s.level,safe),fs=template('FS',s.level,safe);
 // Senior SP still requires a triple even in low-tier fields.
 if(!safe&&s.skills['3A']>65){sp[4]=element(s.level.startsWith('Junior')?'2A':'3A',true);fs[0]=element('3A');}
 if(s.skills['4T']>50&&s.profile==='Technical risk taker')fs[0]=element('4T');
 return {SP:sp,FS:fs};
}
export function simulateCompetition(player,programs,{tier='International',size=12,seed=freshSeed(),realism='Realistic',qualify=true,entries=[],includeCurrent=true,programOnly=false,currentName='My program'}={}) {
 const config=competitionTiers[tier];if(!config||![6,12,18,24].includes(size))throw Error('Invalid competition settings');
 const custom=[...(includeCurrent?[{skater:player,programs,programOnly,name:programOnly?currentName:player.name}]:[]),...entries];
 if(!custom.length)throw Error('Add at least one program entry');
 if(custom.length>size)throw Error(`Choose a larger field or remove entries (${custom.length} entries, ${size} places)`);
 const field=custom.map((entry,i)=>{
  const level=entry.skater?.level??player.level;if(level!==player.level)throw Error('All entries must use the same Junior/Senior category');
  const name=String(entry.name||entry.skater?.name||`Program ${i+1}`).slice(0,60);
  const skater=programOnly||entry.programOnly?programSkater(tier,level,name):{...structuredClone(entry.skater),name};
  for(const seg of ['SP','FS'])if(!Array.isArray(entry.programs?.[seg])||!validate(entry.programs[seg],level,seg).legal)throw Error(`${name}: ${seg} is illegal`);
  return {skater,programs:structuredClone(entry.programs),isPlayer:true};
 });
 const random=seeded(seed),pressure=config.pressure;
 const npcCount=size-field.length;
 for(let i=0;i<npcCount;i++){const s=npcSkater(random,tier,i,player.level);field.push({skater:s,programs:npcPrograms(s),isPlayer:false});}
 field.forEach((entry,i)=>{entry.id=i;entry.sp=simulate(entry.skater,entry.programs.SP,'SP',{seed:`${seed}:SP:${i}`,realism,pressure});});
 const spResults=[...field].sort((a,b)=>b.sp.total-a.sp.total||b.sp.tes-a.sp.tes);spResults.forEach((e,i)=>e.spPlace=i+1);
 const finalists=qualify?spResults.slice(0,24):spResults;
 finalists.forEach(entry=>{entry.fs=simulate(entry.skater,entry.programs.FS,'FS',{seed:`${seed}:FS:${entry.id}`,realism,pressure});entry.total=round(entry.sp.total+entry.fs.total);});
 const fsResults=[...finalists].sort((a,b)=>b.fs.total-a.fs.total||b.fs.pcs-a.fs.pcs);fsResults.forEach((e,i)=>e.fsPlace=i+1);
 const finalResults=[...finalists].sort((a,b)=>b.total-a.total||b.fs.total-a.fs.total);finalResults.forEach((e,i)=>e.place=i+1);
 return {seed,tier,spResults,fsResults,finalResults,qualified:finalists.length};
}
