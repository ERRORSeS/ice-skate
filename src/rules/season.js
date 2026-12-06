// ISU 2026 Sports Rules 353/611/612; Communications 2786/2788; Singles TPH July 15, Q&A October 8.
export const season = {
 id:'2026/27', bonus:1.1, repeatSoloFactor:0.8,
 SP:{maxJumps:3,maxSpins:3,maxSteps:1,maxChoreo:0,maxCombos:1,maxSequences:0,maxThree:0,bonusLast:1,pcsFactor:1.33,duration:160},
 FS:{maxJumps:6,maxSpins:3,maxSteps:1,maxChoreo:1,maxCombos:2,maxSequences:1,maxThree:1,bonusLast:3,pcsFactor:2.67,duration:240},
 senior:{soloSP:['3T','3S','3Lo','3F','3Lz','3A'],axelSP:['2A','3A'],flyingSP:['FCSp','FSSp','FUSp'],positionSP:['LSp','SSp','CSp'],minComboTriple:true},
 junior:{soloSP:['2Lz','3Lz'],axelSP:['2A'],flyingSP:['FCSp'],positionSP:['LSp','SSp'],minComboTriple:false},
 maxFamily:3,maxDouble:2,maxRepeatedHigh:2,maxRepeatedQuad:1,
 pcsCaps:{oneSerious:9.5,multipleSerious:8.75},
 sources:[
 ['Sports Rules, effective 12 June 2026','https://isu-d8g8b4b7ece7aphs.a03.azurefd.net/isudamcontainer/CMS/Corporate-Site/Governance/Isu-Regulations/2026-FS---Pair-Sports-Rules-FINAL-20260513-1778685370-9916.pdf'],
 ['Scale of Values · Communication 2786','https://isu-d8g8b4b7ece7aphs.a03.azurefd.net/isudamcontainer/CMS/Corporate-Site/Governance/Transparency/ISU-Communications/2786-SinglesPairs-SOV-Update-260602-1780481099-6311.pdf'],
 ['Levels & GOE · Communication 2788','https://isu-d8g8b4b7ece7aphs.a03.azurefd.net/isudamcontainer/CMS/Corporate-Site/Governance/Transparency/ISU-Communications/2788-SP-Levels-and-GOE-2026-Updated-MAY-19-1779351385-9626.pdf'],
 ['Technical Panel Handbook · July 2026','https://isu-d8g8b4b7ece7aphs.a03.azurefd.net/isudamcontainer/CMS/Corporate-Site/Sports-Rules/Figure-Skating-Rules/Handbooks-Single-%26-Pair-Skating/TP-HandbookSingles-26-27-15-July-2026-1784641784-3364.pdf'],
 ['Referees & Judges Handbook · 2026/27','https://isu-d8g8b4b7ece7aphs.a03.azurefd.net/isudamcontainer/CMS/Corporate-Site/Sports-Rules/Figure-Skating-Rules/Handbooks-Single-%26-Pair-Skating/Handbook-for-Referees-and-Judges-2026-27-1779278300-9402.pdf'],
 ['October 2026 Q&A · calls after interrupted combinations','https://isu-d8g8b4b7ece7aphs.a03.azurefd.net/isudamcontainer/uploads/isunewrevamp/document/original/f0e21d6e25df4e42395cb70a6c06b269b590597e823034cbd94476e1ea6dd502.pdf']
 ]
};
export function rulesFor(level,segment) {const junior=level.startsWith('Junior');return {...season[segment],...season[junior?'junior':'senior'],junior,maxSteps:segment==='FS'&&junior?0:1};}
export function fallDeduction(count,junior) {return junior?count:Array.from({length:count},(_,i)=>i<2?1:i<4?2:3).reduce((a,b)=>a+b,0);}
