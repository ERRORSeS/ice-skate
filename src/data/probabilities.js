// These are game calibration parameters, NOT ISU rules or empirical athlete predictions.
export const model={
 specificWeight:.70,techniqueWeight:.08,consistencyWeight:.12,mentalWeight:.10,
 dayVariation:7,minimumError:.025,maxError:.87,logisticCenter:61,logisticScale:10.5,
 fatigueBase:2,fatigueStaminaScale:13,combinationPenalty:5,thirdPenalty:4,
 pressureMental:.055,pressureNerves:.075,momentumLimit:3,
 presets:{Casual:{error:.76,calls:.68},Realistic:{error:1,calls:1},'Strict ISU':{error:1,calls:1.22}},
 errors:{pop:.14,fall:.21,rotation:.29,landing:.36},
 landing:[['Slightly shaky',1],['Poor landing',2],['Lean in air',1],['Saved landing',2],['Two-foot landing',3],['Step-out',3],['Hand down',2]],
 reductions:{q:2,'<':3,'<<':4,e:3,'!':1,fall:5},
 spinBaseFeature:.15,spinSkillFeature:.008,spinFallBase:.008,spinFallSkill:.00024,
};
