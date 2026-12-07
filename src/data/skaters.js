import {jumps,clamp} from './elements.js';
export const statNames=['Jump Technique','Jump Consistency','Rotation','Takeoff Quality','Landing Quality','Spins','Step Sequences','Skating Skills','Performance','Composition','Stamina','Mental Strength','Competition Nerves'];
export const specificJumps=['2A','3T','3S','3Lo','3F','3Lz','3A','4T','4S','4Lo','4F','4Lz'];
export function createSkater(overall=78) {
 const stats=Object.fromEntries(statNames.map(n=>[n,overall]));
 const skills=Object.fromEntries(jumps.map(j=>[j,clamp(overall+(Number(j[0])===1?20:Number(j[0])===2?(j==='2A'?8:16):Number(j[0])===4?-48:j==='3A'?-45:({T:14,S:10,Lo:4,F:-2,Lz:-5}[j.slice(1)]??0)),1,99)]));
 return {name:'Alex Morgan',age:18,country:'CAN',level:'Senior Women',stats,skills};
}
export const profiles=['Balanced','Technical risk taker','Clean technician','Component specialist','Jumps over spins','Short program specialist'];
export function npcSkater(random,tier,index,level) {
 const centers={Club:47,Regional:59,National:72,International:80,'Grand Prix':87,Championship:90};
 const s=createSkater(clamp(centers[tier]+(random()-.5)*18,25,97));const style=index%profiles.length;
 for(const key of statNames)s.stats[key]=clamp(s.stats[key]+(random()-.5)*16,1,99);
 if(style===1){s.stats['Jump Consistency']-=17;for(const j of specificJumps)s.skills[j]=clamp(s.skills[j]+13,1,99);}
 if(style===2){s.stats['Jump Consistency']=96;s.stats['Mental Strength']=92;}
 if(style===3){for(const k of ['Composition','Skating Skills','Performance'])s.stats[k]=clamp(s.stats[k]+12,1,99);}
 if(style===4){s.stats.Spins-=23;for(const j of specificJumps)s.skills[j]=clamp(s.skills[j]+8,1,99);}
 if(style===5){s.stats.Stamina=38;s.stats['Mental Strength']=91;}
 const first=['Mia','Sofia','Hana','Eva','Nina','Lina','Yuna','Clara','Isla','Anna','Sara','Lena'];
 const last=['Chen','Martin','Sato','Rossi','Kim','Novak','Wilson','Garcia','Park','Lee','Tanaka','Dubois'];
 s.name=`${first[index%12]} ${last[Math.floor(index/2)%12]}`;s.country=['CAN','JPN','USA','KOR','ITA','FRA','FIN','GER'][index%8];s.age=level.includes('Novice')?12:level.startsWith('Junior')?15:19;s.level=level;s.profile=profiles[style];return s;
}
