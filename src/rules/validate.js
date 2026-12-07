import {validateNovice} from './noviceValidate.js';
import {rulesFor,season} from './season.js';
import {jumps,other,family,value} from '../data/elements.js';
export function bonusIndices(program,segment,level='Senior Women',regulations={}) {const r=rulesFor(level,segment,regulations);if(!r.bonusLast)return [];return program.map((e,i)=>e.kind==='jump'?i:-1).filter(i=>i>=0).slice(-r.bonusLast).filter(i=>Number.isFinite(program[i].startTime)?program[i].startTime>=r.duration/2:program[i].secondHalf);}
export function validate(program,level,segment,{performed=false,regulations={},duration=null}={}) {
 const r=rulesFor(level,segment,regulations);if(r.novice)return validateNovice(program,level,segment,{performed,duration},r);const short=segment==='SP'&&r.official;const errors=[],marks=program.map(e=>({zero:false,jumps:(e.jumps??[]).map(()=>false),rep:false,reasons:[]}));
 const fail=(i,msg,j=null)=>{errors.push(`Element ${i+1}: ${msg}`);marks[i].reasons.push(msg);if(j!==null)marks[i].jumps[j]=true;else marks[i].zero=true;};
 const missing=msg=>errors.push(msg);if(!r.segments.includes(segment))missing('Segment not allowed');if(duration!==null&&Math.abs(duration-r.duration)>r.tolerance)missing('Program duration outside allowed tolerance');
 let jumpCount=0,spinCount=0,steps=0,choreo=0,combos=0,sequences=0,three=0,eulers=0,sequenceUsed=false,eulerUsed=false;
 const seen={},families={},highRepeats=new Set(),quadRepeats=new Set(),spinSeen=new Set(),soloSeen=new Set();
 let axel=false;const roles=[];let axelSlot=false,soloSlot=false,comboSlot=false;
 // SP roles are retained for attempted elements after a pop; planned programs fill boxes in order.
 program.forEach((e,i)=>{
  if(e.kind!=='jump')return;
  let role=e.role;
  if(!role){if(e.jumps.length>1)role='combo';else if(!axelSlot&&r.axelSP.includes(e.jumps[0]))role='axel';else role='solo';}
  roles[i]=role;if(role==='axel')axelSlot=true;
 });
 let flyingPosition=null,position=null,positionIndex=-1,flyingIndex=-1;
 program.forEach((e,i)=>{
  if(e.kind==='jump') {
   jumpCount++;if(jumpCount>r.maxJumps)fail(i,'Extra jump element');
   const listed=e.jumps.filter(j=>j!=='Eu');const combo=listed.length>1||e.role==='combo';
   if(combo)combos++;
   if(e.sequence){sequences++;if(!listed.slice(1).some(j=>family(j)==='A'))fail(i,'Sequence requires an Axel as the second or third jump');}
   if(listed.length>=3)three++;
   const hasEuler=e.jumps.includes('Eu');
   let invalidTail=false;
   if(!short&&combo&&(combos>r.maxCombos||sequences>r.maxSequences||(e.sequence&&eulerUsed)||(hasEuler&&sequenceUsed)||(hasEuler&&eulerUsed))){
    errors.push(`Element ${i+1}: Too many combinations/sequences, or Euler and sequence used together`);marks[i].reasons.push('Combination/sequence restriction');invalidTail=true;marks[i].rep=true;
   }
   if(e.sequence)sequenceUsed=true;if(hasEuler)eulerUsed=true;
   if(short){
    const role=roles[i];
    if(role==='axel'){if(soloSeen.has('axelBox'))fail(i,'Extra Axel box');soloSeen.add('axelBox');if(!r.axelSP.includes(listed[0]))fail(i,'Required Axel jump not satisfied',0);}
    if(role==='solo'){if(soloSlot)fail(i,'Extra solo jump box');soloSlot=true;if(!r.soloSP.includes(listed[0]))fail(i,r.junior?'Junior solo jump must be 2Lz or 3Lz':'Solo jump must be a triple',0);}
    if(role==='combo'){
     if(comboSlot)fail(i,'Extra jump combination');comboSlot=true;
     if(e.sequence||hasEuler)fail(i,'Sequences and Euler are not permitted in the short program');
     if(listed.length<2)missing('Jump combination needs two jumps');
     if(r.minComboTriple&&listed.length>=2&&listed.slice(0,2).every(j=>Number(j[0])===2))fail(i,'Senior combination needs a triple',value(listed[0])<value(listed[1])?0:1);
    }
   }
   let listedIndex=0;
   e.jumps.forEach((jump,k)=>{
    if(jump==='Eu'){
     eulers++;if(segment==='SP'||eulers>1||k===0||k===e.jumps.length-1)fail(i,'Euler must occur once between listed jumps in FS',k);
     return;
    }
    listedIndex++;
    if(!jumps.includes(jump)){fail(i,'Unknown jump',k);return;}
    const f=family(jump),n=Number(jump[0]);if(n>r.maxRotations)fail(i,'Jump rotation limit exceeded',k);if(f==='A')axel=true;
    // Normal same-direction combinations: toe/loop land-to-takeoff, S/F after Euler; Axel direct-step sequences.
    if(k>0){const prev=e.jumps[k-1];const link=f==='A'?e.sequence&&prev!=='Eu':prev==='Eu'?['S','F'].includes(f):['T','Lo'].includes(f);
     if(!link)fail(i,'Jump connection requires toe/loop, an Euler into S/F, or an Axel sequence',k);
    }
    if(short&&(n<2||n>3||listedIndex>2))fail(i,'Jump outside short program requirements',k);
    if(invalidTail&&listedIndex>1)fail(i,'Extra combination jump receives no value',k);
    if(!short&&listedIndex>(three>r.maxThree&&listed.length>=3?2:3))fail(i,'Only one three-jump combination/sequence permitted',k);
    const prior=seen[jump]??[];
    if(short) {
     if(prior.some(p=>p.i!==i))fail(i,`${jump} repeats a solo/combination jump`,k);
    } else {
     families[f]=(families[f]??0)+1;if(families[f]>r.maxFamily)fail(i,`${f} type attempted more than three times`,k);
     if(n>=2&&prior.length>=2)fail(i,`${jump} repeated too many times`,k);
     if(n>=3&&prior.length===1){highRepeats.add(jump);if(n>=4)quadRepeats.add(jump);
      if(highRepeats.size>r.maxRepeatedHigh||quadRepeats.size>r.maxRepeatedQuad)fail(i,'Too many repeated triple/quad types',k);
      if(!combo&&!prior[0].combo)marks[i].rep=true;
     }
    }
    seen[jump]=[...prior,{i,combo}];
   });
  } else if(e.code==='StSq') {steps++;if(steps>r.maxSteps)fail(i,r.maxSteps?'Extra step sequence':'Junior free skate has no step sequence');}
  else if(e.code==='ChSq'){choreo++;if(choreo>r.maxChoreo)fail(i,'Choreographic sequence not permitted or extra');}
  else {
   spinCount++;if(spinCount>r.maxSpins)fail(i,'Extra spin');
   if(spinSeen.has(e.code))fail(i,'Repeated spin character');spinSeen.add(e.code);
   if(short){
    if(e.code.startsWith('F')){if(!r.flyingSP.includes(e.code))fail(i,'Flying spin not prescribed');flyingPosition=e.code==='FCSp'?'C':e.code==='FSSp'?'S':'U';flyingIndex=i;}
    else if(r.positionSP.includes(e.code)){position=e.code[0];positionIndex=i;}
    else if(e.code!=='CCoSp')fail(i,'Spin does not meet short program requirements');
   }
  }
  if(e.kind!=='jump'&&(!other.includes(e.code)||!Number.isInteger(e.level)||e.level<0||e.level>r.maxLevel))fail(i,'Unknown element or invalid level');
 });
 if(short){
  if(!axelSlot)missing('Required Axel-type jump missing');if(!soloSlot)missing('Required solo jump missing');if(!comboSlot)missing('Required jump combination missing');
  if(r.requiredFlying&&!program.some(e=>r.flyingSP.includes(e.code)))missing('Required flying spin missing');
  if(r.requiredPosition&&!program.some(e=>r.positionSP.includes(e.code)))missing('Required one-position spin missing');
  if(r.requiredCombo&&!program.some(e=>e.code==='CCoSp'))missing('Required change-foot spin combination missing');
  if(position&&position===flyingPosition)fail(Math.max(positionIndex,flyingIndex),'Flying landing position and solo spin position must differ');
 }else{
  if(r.requiredAxel&&!axel){missing('Axel-type jump missing');const ids=program.map((e,i)=>e.kind==='jump'?i:-1).filter(i=>i>=0);if(ids.length>=r.maxJumps)fail(ids[r.maxJumps-1],'Last jump box receives no value without an Axel');}
  if(r.requiredCombo&&!program.some(e=>['CoSp','CCoSp','FCCoSp'].includes(e.code)))missing('Required spin combination missing');
  if(r.requiredFlying&&!program.some(e=>['FCSp','FSSp','FUSp'].includes(e.code)))missing('Required flying spin missing');
  if(r.requiredChSp&&!program.some(e=>e.code==='ChSp'))missing('Required choreographic spin missing');
 }
 if(!r.official&&r.requiredPosition&&!program.some(e=>['LSp','SSp','CSp','USp'].includes(e.code)))missing('Required position spin missing');
 if(steps<r.maxSteps)missing('Required step sequence missing');if(choreo<r.maxChoreo)missing('Required choreographic sequence missing');

 return {legal:errors.length===0,errors:[...new Set(errors)],marks,roles,bonuses:bonusIndices(program,segment,level,regulations)};
}
