import {divisionNames,cleanOverrides} from '../rules/divisions.js';
import LZString from 'lz-string';
import {statNames} from './skaters.js';
import {jumps,other} from './elements.js';
const prefix='ICE1.';
function number(n,min,max){if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)throw Error('Invalid program data');return n;}
export function validateSave(data){
 if(data?.version!==1||!divisionNames.includes(data.skater?.level))throw Error('Invalid or unsupported program code');
 const s=data.skater;
 if(typeof s.name!=='string'||s.name.length>60||typeof s.country!=='string'||s.country.length>3)throw Error('Invalid skater profile');
 const skater={name:s.name,age:number(s.age,1,99),country:s.country,level:s.level,stats:Object.fromEntries(statNames.map(k=>[k,number(s.stats?.[k],1,100)])),skills:Object.fromEntries(jumps.map(k=>[k,number(s.skills?.[k],1,100)]))};
 for(const key of ['confidence','experience','programFamiliarity','health','recovery'])if(s[key]!==undefined)skater[key]=number(s[key],0,100);for(const key of ['featureMastery','componentSkills'])if(s[key]){if(typeof s[key]!=='object'||Array.isArray(s[key])||Object.keys(s[key]).length>50)throw Error('Invalid skill data');skater[key]=Object.fromEntries(Object.entries(s[key]).map(([id,v])=>[id,number(v,0,100)]));}
 const programs={};
 for(const seg of ['SP','FS']){
  const p=data.programs?.[seg];if(!Array.isArray(p)||p.length>20)throw Error('Invalid program layout');
  programs[seg]=p.map(e=>{
   if(e?.kind==='jump'){
    if(!Array.isArray(e.jumps)||e.jumps.length<1||e.jumps.length>4||!e.jumps.every(j=>jumps.includes(j)||j==='Eu'))throw Error('Invalid jumps');
    return {kind:'jump',jumps:[...e.jumps],secondHalf:!!e.secondHalf,sequence:!!e.sequence};
   }
   if(!other.includes(e?.code)||!Number.isInteger(e.level))throw Error('Invalid element');
   const features=e.features;if(features!==undefined&&(!Array.isArray(features)||features.length>6||features.some(f=>typeof f?.id!=='string'||![1,2].includes(f.foot))))throw Error('Invalid feature plan');return {kind:e.code.startsWith('Ch')?'choreo':e.code==='StSq'?'step':'spin',code:e.code,level:number(e.level,0,4),...(features?{features:features.map(f=>({id:f.id,foot:f.foot}))}:{})};
  });
 }
 const metadata={};if(data.regulations)metadata.regulations={SP:cleanOverrides(data.regulations.SP??{}),FS:cleanOverrides(data.regulations.FS??{})};if(data.durations)metadata.durations={SP:number(data.durations.SP,0,600),FS:number(data.durations.FS,0,600)};return {version:1,skater,programs,...metadata,...(data.programOnly===true?{programOnly:true}:{})};
}
// ICE2 uses stable positional fields and LZ compression; ICE1 remains readable.
// Keep these dictionaries/order stable when adding future element types.
const jumpCodes=[...jumps,'Eu'];
function packProgram(program){return program.map(e=>e.kind==='jump'?[0,e.jumps.map(j=>jumpCodes.indexOf(j)),Number(e.secondHalf)+2*Number(e.sequence)]:[1,other.indexOf(e.code),e.level]);}
function unpackProgram(program){if(!Array.isArray(program)||program.length>20)throw Error();return program.map(e=>{
 if(!Array.isArray(e)||e.length!==3)throw Error();
 if(e[0]===0){if(!Array.isArray(e[1])||!Number.isInteger(e[2])||e[2]<0||e[2]>3)throw Error();return {kind:'jump',jumps:e[1].map(i=>Number.isInteger(i)?jumpCodes[i]:undefined),secondHalf:!!(e[2]&1),sequence:!!(e[2]&2)};}
 if(e[0]!==1||!Number.isInteger(e[1]))throw Error();return {code:other[e[1]],level:e[2]};
});}
export function exportCode(skater,programs,{programOnly=false,regulations=null,durations=null}={}){
 const data=validateSave({version:1,skater,programs,programOnly,...(regulations?{regulations}:{}),...(durations?{durations}:{})});const {skater:s,programs:p}=data;
 if(!['Junior Women','Senior Women'].includes(s.level)||regulations||durations||s.featureMastery||s.componentSkills||['confidence','experience','programFamiliarity','health','recovery'].some(k=>s[k]!==undefined)||Object.values(p).flat().some(e=>e.features))return 'ICE3.'+LZString.compressToEncodedURIComponent(JSON.stringify(data));
 const compact=[s.name,s.age,s.country,s.level==='Junior Women'?0:1,statNames.map(k=>s.stats[k]),jumps.map(k=>s.skills[k]),packProgram(p.SP),packProgram(p.FS)];
 if(programOnly)compact.push(true);
 return 'ICE2.'+LZString.compressToEncodedURIComponent(JSON.stringify(compact));
}
export function importCode(text){
 const code=text.trim();if(code.length>30000||!/^ICE[123]\./.test(code))throw Error('Paste a valid ICE program code');
 try{
  if(code.startsWith('ICE3.')){if(code.length>10000)throw Error();const raw=LZString.decompressFromEncodedURIComponent(code.slice(5));if(!raw||raw.length>20000)throw Error();return validateSave(JSON.parse(raw));}
  if(code.startsWith('ICE2.')){
   if(code.length>4000||!/^[A-Za-z0-9+$-]+$/.test(code.slice(5)))throw Error();
   const raw=LZString.decompressFromEncodedURIComponent(code.slice(5));if(!raw||raw.length>20000)throw Error();
   const c=JSON.parse(raw);if(!Array.isArray(c)||![8,9].includes(c.length)||![0,1].includes(c[3])||c[4]?.length!==statNames.length||c[5]?.length!==jumps.length)throw Error();
   return validateSave({version:1,skater:{name:c[0],age:c[1],country:c[2],level:c[3]===0?'Junior Women':'Senior Women',stats:Object.fromEntries(statNames.map((k,i)=>[k,c[4][i]])),skills:Object.fromEntries(jumps.map((k,i)=>[k,c[5][i]]))},programs:{SP:unpackProgram(c[6]),FS:unpackProgram(c[7])},programOnly:c[8]===true});
  }
  const encoded=code.slice(prefix.length).replaceAll('-','+').replaceAll('_','/');const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));return validateSave(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
 }catch{throw Error('This code is incomplete or invalid. Copy the entire ICE code and try again.');}
}
