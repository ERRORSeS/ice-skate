import scale from './scaleOfValues.json' with {type:'json'};
export {scale};
export const jumps = [1,2,3,4].flatMap(n=>['T','S','Lo','F','Lz','A'].map(t=>`${n}${t}`)).filter(j=>j!=='4A');
export const spins = ['FCSp','FSSp','FUSp','LSp','SSp','CSp','CCoSp','CoSp','FCCoSp','ChSp'];
export const other = [...spins,'StSq','ChSq','USp','CSSp','CCSp'];
export const isJump = code => /^\d/.test(code);
export const family = code => code.replace(/^\d/,'');
export const round = x => Math.round((x+Number.EPSILON)*100)/100;
export const clamp = (x,a,b)=>Math.max(a,Math.min(b,x));
export function value(code) { return scale[code]?.[5] ?? 0; }
export function goeValue(code,grade) {const g=Math.round(clamp(grade,-5,5));if(!Number.isFinite(g)||g===0||value(code)===0)return 0;return scale[code]?.[g+5] ?? 0;}
export function element(jumps,secondHalf=false,sequence=false) {return {kind:'jump',jumps:Array.isArray(jumps)?jumps:[jumps],secondHalf,sequence};}
export const label = e => e.kind==='jump'?e.jumps.join('+')+(e.sequence?'+SEQ':''):e.code+(e.code.startsWith('Ch')?'1':e.level===0?'B':e.level);
export function base(e) {return e.kind==='jump'?round(e.jumps.reduce((s,j)=>s+value(j),0)):value(e.code+(e.code.startsWith('Ch')?'1':e.level===0?'B':e.level));}
export function template(segment='SP',level='Senior Women',safe=false) {
 if(level.includes('Novice')){
  const advanced=level.startsWith('Advanced'),basic=level.startsWith('Basic');const cap=advanced?3:2;
  const spin=(code,lv=cap)=>({kind:'spin',code,level:lv});
  if(segment==='SP')return [element('1A'),element('2Lz'),element(['2F','2T']),spin('LSp'),spin('CCoSp'),{kind:'step',code:'StSq',level:cap}];
  return [element('1A'),element(['2Lz','2T']),spin('CCoSp'),element('2S'),element(['2F','2Lo']),element('2A'),spin(advanced?'FCSp':'SSp',basic?0:cap),{kind:advanced?'choreo':'step',code:advanced?'ChSq':'StSq',level:advanced?1:cap}];
 }
 const junior=level.startsWith('Junior');
 const j=safe?'2':'3';
 if(segment==='SP') return [element(safe&&junior?['2F','2T']:[`${junior?j:'3'}F`,'2T']),{kind:'spin',code:'FCSp',level:4},element(junior?(safe?'2Lz':'3Lz'):`3Lo`),{kind:'spin',code:'LSp',level:4},element('2A',true),{kind:'step',code:'StSq',level:4},{kind:'spin',code:'CCoSp',level:4}];
 return [element(safe?'2Lz':'3Lz'),element([safe?'2F':'3F','2T','2Lo']),{kind:'spin',code:'FCSp',level:4},element('2A'),element(safe?'2S':'3S',true),{kind:'choreo',code:'ChSq',level:1},element(safe?'2Lo':'3Lo',true),element([safe?'1A':'3T','2A'],true,true),{kind:'spin',code:'CCoSp',level:4},...(!junior?[{kind:'step',code:'StSq',level:4}]:[]),{kind:'choreo',code:'ChSp',level:1}];
}
