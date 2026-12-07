import {createSkater} from './skaters.js';
// Gameplay execution/field-strength presets, not ISU scoring multipliers.
// ISU SOV, GOE tables, PCS factors and legality are identical at every tier.
export const competitionTiers={Club:{ability:47,pressure:.2,judges:3},Regional:{ability:59,pressure:.35,judges:5},National:{ability:72,pressure:.7,judges:7},International:{ability:80,pressure:.8,judges:9},'Grand Prix':{ability:87,pressure:.95,judges:9},Championship:{ability:90,pressure:1,judges:9}};
export function programSkater(tier,level,name='Program'){
 const config=competitionTiers[tier];if(!config)throw Error('Unknown competition tier');
 const s=createSkater(85);s.name=name;s.country='';s.level=level;s.age=level.includes('Novice')?12:level.startsWith('Junior')?15:18;return s;
}
