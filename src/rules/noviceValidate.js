import {jumps,other,family} from '../data/elements.js';
export function validateNovice(program,level,segment,options,r){
 const errors=[],marks=program.map(e=>({zero:false,jumps:(e.jumps??[]).map(()=>false),rep:false,reasons:[]})),roles=[];
 const fail=(i,msg,k=null)=>{errors.push(`Element ${i+1}: ${msg}`);marks[i].reasons.push(msg);if(k===null)marks[i].zero=true;else marks[i].jumps[k]=true;};
 if(options.duration!==null&&Math.abs(options.duration-r.duration)>r.tolerance)errors.push('Program duration outside allowed tolerance');
 if(!r.segments.includes(segment))errors.push('This division has Free Skating only');
 let jumpCount=0,spins=0,steps=0,choreo=0,combos=0,sequences=0,threes=0,euler=0,sequenceUsed=false,eulerUsed=false,axel=false;const seen={},types={},repeats={1:new Set(),2:new Set(),3:new Set()},spinSeen=new Set(),boxes=new Set();
 program.forEach((e,i)=>{
  if(e.kind==='jump'){
   jumpCount++;if(jumpCount>r.maxJumps)fail(i,'Extra jump element');const listed=e.jumps.filter(j=>j!=='Eu'),combo=listed.length>1||e.role==='combo';const hasEuler=e.jumps.includes('Eu');if(combo)combos++;if(e.sequence)sequences++;if(listed.length>=3)threes++;
   let invalidTail=combos>r.maxCombos||sequences>r.maxSequences||(hasEuler&&(eulerUsed||sequenceUsed))||(e.sequence&&eulerUsed);
   if(invalidTail){errors.push(`Element ${i+1}: Combination/sequence limit exceeded`);marks[i].rep=true;}
   if(hasEuler)eulerUsed=true;if(e.sequence)sequenceUsed=true;
   let role=e.role??(combo?'combo':r.axelSP.includes(e.jumps[0])&&!boxes.has('axel')?'axel':'solo');roles[i]=role;
   if(segment==='SP'){if(boxes.has(role))fail(i,'Repeated short-program box');boxes.add(role);if(e.sequence||hasEuler)fail(i,'SP sequences/Euler not permitted');if(role==='axel'&&!r.axelSP.includes(listed[0]))fail(i,'Axel must be 1A or 2A',0);if(role==='solo'&&!r.soloSP.includes(listed[0]))fail(i,'Solo jump must be double or triple',0);if(role==='combo'){if(listed.length!==2)errors.push('SP combination requires two jumps');if(!['2T','3T'].includes(listed[1]))fail(i,'2026/27 second SP combination jump must be 2T or 3T',1);if(listed.every(j=>j.startsWith('3')))fail(i,'SP combination must include a double',1);}}
   let index=0;
   e.jumps.forEach((j,k)=>{
    if(j==='Eu'){euler++;if(segment==='SP'||euler>1||k===0||k===e.jumps.length-1)fail(i,'Euler allowed once between listed FS jumps',k);return;}
    index++;if(!jumps.includes(j)){fail(i,'Unknown jump',k);return;}const n=Number(j[0]),f=family(j);if(f==='A')axel=true;
    if(n>r.maxRotations)fail(i,'Rotation limit exceeded for division',k);
    if(segment==='SP'&&role==='combo'&&n<2)fail(i,'SP combination requires doubles/triples',k);
    if(index>(segment==='SP'||!r.maxThree||threes>r.maxThree?2:3))fail(i,'Too many jumps in combination',k);
    if(invalidTail&&index>1)fail(i,'Extra combination jump has no value',k);
    if(k>0){const prev=e.jumps[k-1];if(!(f==='A'?e.sequence&&prev!=='Eu':prev==='Eu'?['S','F'].includes(f):['T','Lo'].includes(f)))fail(i,'Invalid jump connection',k);}
    const prev=seen[j]??[];types[f]=(types[f]??0)+1;
    if(segment==='SP'){if(prev.some(p=>p.i!==i))fail(i,'Repeated SP jump',k);}else{
     if(types[f]>r.maxFamily)fail(i,'Jump type repeated too many times',k);
     if(prev.length>=2)fail(i,'Jump attempted more than twice',k);
     if(prev.length===1){repeats[n]?.add(j);const max=n===1?r.maxRepeatedSingle:n===2?r.maxRepeatedDouble:r.maxRepeatedHigh;if((repeats[n]?.size??0)>max)fail(i,'Too many repeated jump types',k);if(n>=3&&!combo&&!prev[0].combo)fail(i,'Advanced novice repeated triples must include a combination/sequence',k);}
    }
    seen[j]=[...prev,{i,combo}];
   });
  }else if(e.code==='StSq'){steps++;if(steps>r.maxSteps)fail(i,'Step sequence not permitted or extra');}
  else if(e.code==='ChSq'){choreo++;if(choreo>r.maxChoreo)fail(i,'Choreographic sequence not permitted or extra');}
  else{spins++;if(spins>r.maxSpins)fail(i,'Extra spin');if(spinSeen.has(e.code))fail(i,'Repeated spin character');spinSeen.add(e.code);
   const allowed=r.advanced?(segment==='SP'?['LSp','SSp','CCoSp']:['CCoSp','FCSp']):r.basic?['CCoSp','CoSp','FCCoSp','LSp','SSp','CSp','USp']:['CCoSp','CoSp','SSp','LSp','CSp','USp','CSSp','CCSp','FSSp','FCSp','FUSp'];
   if(!allowed.includes(e.code))fail(i,'Spin type not allowed in division/segment');
   if(r.basic&&['LSp','SSp','CSp','USp'].includes(e.code)&&e.level!==0)fail(i,'Basic novice position spin must target Level B');
  }
  if(e.kind!=='jump'&&(!other.includes(e.code)||e.level>r.maxLevel||e.level<0))fail(i,'Element/level outside division limits');
 });
 if(!axel)errors.push('Axel-type jump missing');
 if(segment==='SP'&&['axel','solo','combo'].some(b=>!boxes.has(b)))errors.push('Required SP jump box missing');
 if(!program.some(e=>e.code?.includes('CoSp')))errors.push('Spin combination missing');
 if(r.advanced&&segment==='FS'&&!spinSeen.has('FCSp'))errors.push('2026/27 flying camel spin missing');
 if((!r.advanced||segment==='SP')&&!program.some(e=>['LSp','SSp','CSp','USp','CSSp','CCSp','FCSp','FSSp','FUSp'].includes(e.code)))errors.push('Position spin missing');
 if(steps<r.maxSteps)errors.push('Required step sequence missing');if(choreo<r.maxChoreo)errors.push('Required choreographic sequence missing');
 return {legal:errors.length===0,errors:[...new Set(errors)],marks,roles,bonuses:[]};
}
