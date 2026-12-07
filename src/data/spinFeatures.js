// Modeled choreography plans; technical eligibility is separate from execution GOE.
export const featureNames={fly:'Difficult flying entry',camel:'Difficult camel variation',edge:'Clear change of edge',speed:'Clear increase of speed',layback:'Backward/sideways position change',biellmann:'Biellmann after required layback revolutions',eight:'Eight revolutions without change',laybackVariation:'Difficult layback variation',sit:'Difficult sit variation',upright:'Difficult upright variation',footJump:'Change of foot by jump',exit:'Difficult exit',entrance:'Difficult entrance',both:'Both directions',variety:'Required difficult turns variety',rotation:'Rotations in both directions',body:'Body movements',turnCombos:'Two difficult-turn combinations'};
export function plannedFeatures(e){
 if(Array.isArray(e.features))return e.features.slice(0,6);
 const list=e.code==='StSq'?['variety','rotation','body','turnCombos']:e.code==='LSp'?['layback','biellmann','eight','laybackVariation']:e.code.includes('CoSp')?['sit','upright','footJump','exit']:e.code.startsWith('F')?['fly','camel','edge','speed']:['entrance','sit','both','eight'];
 return list.slice(0,e.level??4).map((id,i)=>({id,foot:e.code.startsWith('C')&&i>=2?2:1}));
}
export function requiredRevolutions(e,ctx){const r=ctx.rules??{};if(e.code.startsWith('Ch'))return 3;if(e.code==='StSq')return 0;if(r.novice)return e.code.includes('CoSp')?(e.code.startsWith('C')?(ctx.segment==='SP'?10:8):6):ctx.segment==='SP'?6:6;return e.code.includes('CoSp')?(ctx.segment==='SP'?12:10):ctx.segment==='SP'?8:6;}
