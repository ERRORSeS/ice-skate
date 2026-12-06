import {statNames} from './skaters.js';
import {jumps,other} from './elements.js';
const prefix='ICE1.';
function number(n,min,max){if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)throw Error('Invalid program data');return n;}
export function validateSave(data){
 if(data?.version!==1||!['Junior Women','Senior Women'].includes(data.skater?.level))throw Error('Invalid or unsupported program code');
 const s=data.skater;
 if(typeof s.name!=='string'||s.name.length>60||typeof s.country!=='string'||s.country.length>3)throw Error('Invalid skater profile');
 const skater={name:s.name,age:number(s.age,10,99),country:s.country,level:s.level,stats:Object.fromEntries(statNames.map(k=>[k,number(s.stats?.[k],1,100)])),skills:Object.fromEntries(jumps.map(k=>[k,number(s.skills?.[k],1,100)]))};
 const programs={};
 for(const seg of ['SP','FS']){
  const p=data.programs?.[seg];if(!Array.isArray(p)||p.length>20)throw Error('Invalid program layout');
  programs[seg]=p.map(e=>{
   if(e?.kind==='jump'){
    if(!Array.isArray(e.jumps)||e.jumps.length<1||e.jumps.length>4||!e.jumps.every(j=>jumps.includes(j)||j==='Eu'))throw Error('Invalid jumps');
    return {kind:'jump',jumps:[...e.jumps],secondHalf:!!e.secondHalf,sequence:!!e.sequence};
   }
   if(!other.includes(e?.code)||!Number.isInteger(e.level))throw Error('Invalid element');
   return {kind:e.code.startsWith('Ch')?'choreo':e.code==='StSq'?'step':'spin',code:e.code,level:number(e.level,0,4)};
  });
 }
 return {version:1,skater,programs};
}
export function exportCode(skater,programs){const data=validateSave({version:1,skater,programs});const bytes=new TextEncoder().encode(JSON.stringify(data));return prefix+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');}
export function importCode(text){
 const code=text.trim();if(code.length>30000||!code.startsWith(prefix))throw Error('Paste a valid ICE1 program code');
 try{const encoded=code.slice(prefix.length).replaceAll('-','+').replaceAll('_','/');const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));return validateSave(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));}catch{throw Error('This code is incomplete or invalid. Copy the entire ICE1 code and try again.');}
}
