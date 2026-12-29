import {sheet,plane} from './geometry.js'
import {speed,clamp} from './math.js'
const ink='#091933',white='#effaff',metal='#8aabc1'
export function models(scene,add){
 let labels=new Map()
 function label(p,color){
 let key=p.number+color
 if(!labels.has(key)){
 let tex=sheet(128,96,a=>{a.fillStyle=color;a.textAlign='center';a.font='900 84px Arial';a.fillText(p.number,64,78)})
 labels.set(key,[plane(scene,tex,.52,.39),plane(scene,tex,.48,.36)])
 }
 return labels.get(key)
 }
 function player(p,team,g,hero=false){
 let [shirt,trim,third]=p.t?team.away:team.home,helmet=p.t?white:ink,stripe=third||white
 let a=p.a,C=Math.cos(a),S=Math.sin(a),s=p.scale*(hero?1:1.13),goal=p.i===3
 let fall=goal?0:clamp(p.fall*3,0,1),lean=fall*1.35,co=Math.cos(lean),si=Math.sin(lean)
 let celebrate=g.label==='ГОЛ!'&&g.lastGoal===p.t&&!goal
 let low=goal&&p.save&&!p.high?.28:0,run=hero?.96:goal?0:Math.min(1,speed(p)/6),stride=hero?.88:Math.sin(p.stride)*run
 let bob=-low+(celebrate?.2+Math.sin(g.delay*14)*.17:-run*.085)
 function pos(x,y,z){let f=x*co+y*si;return [p.x+s*(f*C-z*S),s*(y*co-x*si+fall*.26),p.z+s*(f*S+z*C)]}
 function part(t,c,x,y,z,w,h,d,rx=0,rz=0){add(t,c,...pos(x,y,z),w*s,h*s,d*s,rx,-a,rz-lean)}
 function rod(c,A,B,w,d=w){
 let [x,y,z]=A,[X,Y,Z]=B,dx=X-x,dy=Y-y,dz=Z-z
 part('box',c,(x+X)/2,(y+Y)/2,(z+Z)/2,w,Math.hypot(dx,dy,dz)+.022,d,Math.atan2(dz,dy),-Math.atan2(dx,Math.hypot(dy,dz)))
 }
 let hip=.89+bob,shoulder=1.42+bob,head=1.72+bob
 part('box',ink,-.1,hip,0,.53,.34,.65)
 part('box',shirt,.01,hip+.32,0,.5,.61,.695,0,-.24)
 part('box',trim,-.047,hip+.115,0,.526,.102,.72,0,-.24)
 part('box',stripe,-.025,hip+.193,0,.53,.045,.72,0,-.24)
 part('box',shirt,.085,shoulder,0,.53,.235,.82,0,-.21)
 part('tube',ink,.16,shoulder+.122,0,.4,.09,.43)
 part('ball','#ce8862',.21,head,0,.465,.52,.45)
 part('box','#c07d5c',.323,head-.099,0,.22,.21,.33)
 part('ball',helmet,.18,head+.109,0,.61,.489,.59)
 part('tube',helmet,.19,head+.063,0,.586,.12,.58)
 part('box',helmet,.415,head+.073,0,.215,.07,.49)
 part('box','#112c47',.43,head-.012,0,.106,.114,.454)
 part('box','#74d9fa',.486,head+.019,0,.012,.014,.4)
 for(let i of [-1,1]){
 part('box',helmet,.202,head-.042,.236*i,.13,.198,.07)
 part('box',trim,.194,head+.319,.081*i,.24,.023,.043)
 part('box',trim,.296,hip+.376,.086*i,.033,.24,.068,i*.72,-.22)
 let f=i*stride,knee=[.18+f*.23,.535+bob*.45,i*.233],foot=[-.085+f*.43,.147,i*(.255+.19*run+low*.66)]
 rod(ink,knee,[-.11,hip,i*.175],.31,.29);rod(goal?white:shirt,foot,knee,goal?.38:.213,goal?.31:.221)
 part('box',trim,foot[0]+.09,.312,foot[2],.235,.064,.235)
 part('box',ink,foot[0],.148,foot[2],.421,.163,.224)
 part('box',metal,foot[0],.051,foot[2],.375,.054,.053)
 if(goal)part('box',white,.24,.39-low*.43,i*(.23+low*.34),.211,.629,.34,i*low*3)
 let elbow=[.035-i*.21,shoulder-.235,i*.51],hand=[i===1?.59:.22,hip+(i===1?.015:.27),i*.32]
 if(hero)hand=i===1?[.68,.78,.28]:[.25,1.05,-.51]
 if(goal)hand=[.28,p.save&&p.high?.98:.69,i*.49+(p.save?p.reach*.14:0)]
 if(celebrate)hand=[.15,2.1,i*.6]
 if(p.hit)hand=[.7,1.33,i*.24]
 if(p.swing)hand[0]+=p.swing
 if(p.poke)hand[0]+=.23
 rod(shirt,elbow,[.09,shoulder,i*.33],.303,.28)
 rod(trim,hand,elbow,.218);part('ball',shirt,.093,shoulder-.02,i*.39,.397,.355,.312)
 part('box',stripe,elbow[0],elbow[1],elbow[2],.278,.096,.261)
 part('box',goal?white:ink,...hand,goal?.365:.26,goal?.36:.225,.238)
 part('box',trim,hand[0],hand[1]+.077,hand[2],.267,.051,.245)
 }
 let w=Math.sin(Math.PI*(p.feint||0)/.4),end=hero?[1.23,.055,1.05]:goal?[.61,.05,.22]:[.84+p.push*w+p.poke*2,.055+(p.swing||0)*1.6,.15+p.side*w]
 if(celebrate)end=[.5,2.92,1]
 rod(ink,end,goal?[.28,.8,.44]:[.16,1.24+bob,-.43],goal?.105:.046)
 rod(ink,end,[end[0]+.16,end[1],end[2]-.32],.086)
 let ls=label(p,p.t?trim:white)
 ls.forEach((m,i)=>{m.visible=!fall;m.position.set(...pos(i?-.224:.277,hip+.363,i?0:0));m.rotation.set(0,(i?-1:1)*Math.PI/2-a,0);m.rotateX(i?-.24:.24);m.scale.setScalar(s*.82)})
 }
 player.hide=()=>labels.forEach(ls=>ls.forEach(m=>m.visible=false))
 return player
}
