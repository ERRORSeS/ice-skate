import {createSkater} from './skaters.js';
// Gameplay execution/field-strength presets, not ISU scoring multipliers.
// ISU SOV, GOE tables, PCS factors and legality are identical at every tier.
export const competitionTiers={Club:{ability:47,pressure:.2},Regional:{ability:59,pressure:.35},National:{ability:72,pressure:.7},International:{ability:80,pressure:.8},'Grand Prix':{ability:87,pressure:.95},Championship:{ability:90,pressure:1}};
export function programSkater(tier,level,name='Program'){
 const config=competitionTiers[tier];if(!config)throw Error('Unknown competition tier');
 const s=createSkater(config.ability);s.name=name;s.country='';s.level=level;return s;
}
