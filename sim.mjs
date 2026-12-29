import {Match} from './match.js'
import fs from 'node:fs'
let teams=[0,1].map(i=>JSON.parse(fs.readFileSync('teams/'+i+'.json')))
for(let i=0;i<5;i++){
 let g=new Match(teams,1,60,'ИИ × ИИ')
 for(let j=0;j<60000&&g.phase!=='end';j++)g.step(1/120)
 console.log(g.phase,g.score,g.attempt,g.stats.map(t=>Object.values(t).map(Math.round)))
}
