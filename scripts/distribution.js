import {createSkater} from '../src/data/skaters.js';
import {template} from '../src/data/elements.js';
import {simulate} from '../src/simulation/simulate.js';
for(const ability of [25,55,78,97]){
 const skater=createSkater(ability),results=Array.from({length:1000},(_,i)=>simulate(skater,template('FS'),'FS',{seed:`benchmark-${i}`})),scores=results.map(r=>r.total).sort((a,b)=>a-b),mean=scores.reduce((a,b)=>a+b)/scores.length;
 console.log({ability,mean:+mean.toFixed(2),sd:+Math.sqrt(scores.reduce((s,n)=>s+(n-mean)**2,0)/scores.length).toFixed(2),p10:scores[100],p90:scores[900],falls:results.reduce((s,r)=>s+r.falls,0)});
}
