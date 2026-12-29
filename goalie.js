import {clamp,dist,sign,speed} from './math.js'
export function goalie(g,k,h){
 let b=g.b,s=sign(k.t),d=18.5+s*b.x,level=k.t?g.level:1,c=g.teams[k.t].keeper
 k.cd-=h;k.save=Math.max(0,k.save-h)
 if(k.cd<=0){
 let incoming=b.u*s<-10&&d>0,screen=g.active.some(p=>dist(p,k)<3&&Math.abs(p.z-k.z)<.7)
 k.cd=(.21-c.reaction*.001-.035*level)*(screen?1.38:1)
 let lead=incoming&&d>5?clamp((d-.55)/Math.abs(b.u),0,.19):0
 k.tz=clamp((b.z+lead*b.v)*((c.position+100)/190)*2.1/(2.1+Math.max(0,d-.7)),-.76,.76)
 k.tx=s*(-18.31+clamp(d*.085,0,.81))
 if(incoming&&d<5){k.save=.35;k.high=b.y+b.w*lead>.53;k.reach=clamp((b.z+b.v*lead-k.z)*1.3,-1,1)}
 }
 let rate=(1.1+c.mobility*.027)*(k.save?1.22:1)*h
 k.z+=clamp(k.tz-k.z,-rate,rate);k.x+=clamp(k.tx-k.x,-rate,rate)
 k.a=Math.atan2(b.z-k.z,b.x-k.x)
 let low=k.save&&!k.high,stretch=k.save?k.reach:0
 k.parts=[ [0,low?.56:.84,.34,'body'],[0,low?.93:1.26,.235,'mask'],[0,.08,.134,'stick']]
 for(let i of [-1,1]){
 k.parts.push([i*(low?.32:.23),low?.16:.28,low?.266:.194,'pad'],[i*.43+.135*stretch,k.high&&k.save?.97:.64,.155,i===s?'glove':'block'])
 }
}
