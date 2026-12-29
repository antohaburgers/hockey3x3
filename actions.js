import {sign,clamp,speed,dist,lane,blade,noise} from './math.js'
export function targets(g,p){
 let s=sign(p.t),en=g.active.filter(q=>q.t!==p.t)
 return g.active.filter(q=>p!==q&&q.t===p.t).map(q=>{
 let d=dist(q,g.b),open=Math.min(5,...en.map(r=>dist(r,q))),gap=Math.min(3,...en.map(r=>lane(g.b,q,r)))
 return {q,score:open*.56+gap*1.6-.19*Math.abs(d-7)+s*(q.x-p.x)*.18-Math.abs(q.z)*.11+q.shot*.012}
 }).sort((a,b)=>b.score-a.score)
}
export function action(g,p,key,x=0,z=0){
 if(!p||p.fall||g.phase!=='play'||g.fired)return
 let s=sign(p.t),b=g.b,c=g.cfg,own=g.owner===p,err=(p.t?1.4-.4*g.level:1)
 if(!own){
 if(key===0&&!g.duel){
 let cost=q=>Math.hypot(q.x-b.x-b.u*.17,q.z-b.z-b.v*.17)+s*q.x*.11
 g.user=g.active.filter(q=>q!==p&&!q.t).sort((a,b)=>cost(a)-cost(b))[0]||p
 }else if(key===1&&!p.cool){
 p.poke=.25;p.cool=.48
 if(dist(p,b)<1.9)p.a=Math.atan2(b.z-p.z,b.x-p.x)
 }else if(key===2&&!p.cool){
 let a=Math.hypot(x,z)>.1?Math.atan2(z,x):p.a
 p.a=a;p.hit=.22;p.cool=1.1;p.u+=6*Math.cos(a);p.v+=6*Math.sin(a)
 }
 return
 }
 if(key===2){
 if(p.cool)return
 let l=x*Math.cos(p.a)+z*Math.sin(p.a),r=z*Math.cos(p.a)-x*Math.sin(p.a)
 p.feint=.4;p.cool=.8;p.push=Math.abs(l)>Math.abs(r)?(l>0?.68:-.55):0;p.side=p.push?0:(Math.abs(r)<.1?-.43:Math.sign(r)*p.skill*.011)
 p.u+=x*1.8;p.v+=z*1.8;return
 }
 let aim,v,Y=.04,st=g.stats[p.t]
 if(key===0){
 let q=targets(g,p)[0]?.q;if(!q||g.duel)return
 let d=dist(q,b);v=c.pass*(.75+Math.min(1,d/12)*.35)
 aim={x:blade(q).x+q.u*d/v*.58,z:blade(q).z+q.v*d/v*.58+noise()*err*(106-p.skill)*.012}
 g.receiver=q;g.passTime=1.55;st.passes++;if(!p.t)g.user=q
 }else{
 let k=g.keepers[1-p.t],d=Math.abs(18.5*s-b.x),best=-Infinity
 for(let z of [-.69,0,.69]){
 let q={x:18.65*s,z},gap=Math.min(1,...g.active.filter(r=>r.t!==p.t).map(r=>lane(b,q,r)))
 let rank=Math.abs(z-k.z)+gap*.64+noise()*.48+(z===0&&!k.save?.16:0)
 if(rank>best){best=rank;aim=q}
 }
 let back=Math.cos(p.a)*s<.1
 if(g.mode==='Борта'&&Math.hypot(x,z)>.1)aim={x:b.x+x*15,z:b.z+z*15}
 aim.z+=noise()*err*(.05+(102-p.shot)*.006+d*.015+speed(p)*.01+Math.abs(b.z)*.02+(back?.19:0))
 v=c.shot*(.6+.004*p.shot)*(back?.82:d>9?1.09:d<3?.83:1)*(p.held<.24?1.08:1)
 Y=Math.random()<.32?.065:.38+Math.random()*.75
 st.shots++;g.receiver=null;if(g.duel)g.fired=1.15
 }
 v*=.17/c.mass
 let t=dist(aim,b)/v||.01
 b.u=(aim.x-b.x)/t;b.v=(aim.z-b.z)/t;b.w=(Y-b.y)/t+4.905*t
 g.owner=null;p.lock=.24;p.swing=key?.29:.18;g.last=p;g.sound(key?'shot':'pass')
}
