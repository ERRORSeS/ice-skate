import {round,clamp,goeValue} from '../data/elements.js';
export function trimmed(values){const sorted=[...values].sort((a,b)=>a-b),used=sorted.length>=5?sorted.slice(1,-1):sorted;return round(used.reduce((a,b)=>a+b,0)/used.length);}
export function judgeGOE(reference,grade,count=9,random=()=>.5){
 const n=clamp(Math.floor(count),1,9);const grades=Array.from({length:n},()=>grade===0||grade===-5?grade:clamp(grade+(random()<.12?-1:random()>.88?1:0),-5,grade<0?0:5));
 return {grades,grade:trimmed(grades),points:reference?trimmed(grades.map(g=>goeValue(reference,g))):0};
}
