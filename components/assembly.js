/* One playhead drives the interactive stage and the film export. Unit grid is 1600 x 900. */
(()=>{
  const clamp=x=>Math.min(1,Math.max(0,x))
  const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
  const line=(c,x,y,u,v)=>{c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
  // Rigid bolt-on assemblies. Offsets follow panel normals (x/y viewport + depth).
  const parts=[
    [ .405,.555,1070,365, 285,30,160, .045,
     'M923 375 L956 237 Q986 182 1050 179 L1130 170 Q1140 235 1197 278 L1222 353 L1164 450 L1210 523 L992 655 L968 578 L995 481 L953 422 Z'],
    [.468,.614,720,286, -70,-201,35,-.054,
     'M463 359 Q476 303 576 208 Q660 127 849 164 Q929 181 965 232 L931 377 Q730 434 463 362Z'],
    [.54,.685,318,421,-175,-127,-65,-.049,
     'M148 504 Q213 367 312 316 Q380 283 441 330 L470 313 L454 371 L281 551Z'],
    [.595,.756,718,491,194,-93,135,.049,
     'M353 581 Q565 503 752 391 L937 373 L1004 479 L988 493 Q962 444 913 466 Q856 494 830 582 L817 645 L554 641 L474 591Z'],
    [.67,.815,541,470,-82,-201,80,-.08,
     'M279 550 L455 316 L469 342 Q545 406 895 375 L796 434 L612 535 L445 580 L348 578Z'],
    [.735,.867,491,656,-165,103,114,.02,
     'M147 500 L284 547 L344 572 L580 576 L615 550 L613 598 Q735 590 839 502 L883 482 Q825 539 814 712 Q760 763 621 772 Q480 784 259 732 Q132 691 145 622 L170 596Z']
  ].map(([start,end,x,y,dx,dy,z,turn,d])=>({start,end,x,y,dx,dy,z,turn,path:new Path2D(d)}))
  const silhouette=new Path2D('M144 510 Q263 265 423 317 L521 255 L455 219 L459 186 L502 184 L501 224 L535 250 Q647 101 912 116 Q982 97 1052 125 Q1409 101 1452 200 Q1476 477 1365 486 L976 669 Q929 794 828 729 Q658 838 260 734 Q94 663 168 606Z')
  const callouts=[[.008,.206,785,314,515,88,'01   /   СТЕКЛО'],[.219,.415,388,599,197,245,'02   /   СТАПЕЛЬ'],[.406,.635,1074,379,1357,631,'03   /   ПРОЁМ'],[.636,.855,628,472,290,173,'04   /   ПАНЕЛИ'],[.856,1.00,1134,277,1376,95,'05   /   ЗАЗОРЫ']]
  function marks(c,p,compact){
    c.save()
    c.strokeStyle='#e7eaf0a6';c.lineWidth=1.2
    for(let i=0;i<4;i++){
      c.save();c.translate(i%2?1546:54,i>1?846:54);c.scale(i%2?-1:1,i>1?-1:1)
      line(c,0,0,28,0);line(c,0,0,0,28)
      c.restore()
    }
    for(let x=650;x<960;x+=10){
      const h=x%50===0?13:5
      line(c,x,845,x,845-h)
    }
    c.fillStyle='#fff';c.fillRect(650+300*p,824,3,22)
    for(const [a,b,x,y,u,v,text] of callouts){
      const t=smooth(p,a,a+.036)*(1-smooth(p,b-.024,b))
      if(!t)continue
      c.globalAlpha=t;c.lineWidth=compact?3.3:1.6
      c.beginPath();c.arc(x,y,10+6*(1-t),0,Math.PI*2);c.stroke()
      c.fillStyle='#fff';c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fill()
      const left=u<x
      const x2=u+(left?98:-98)
      c.beginPath();c.moveTo(x,y);c.lineTo(x+t*(x2-x),y+t*(v-y));c.lineTo(u,v);c.stroke()
      c.font=compact?'600 46px Onest,Arial':'500 23px Onest,Arial';c.textAlign=left?'left':'right'
      c.shadowColor='#000';c.shadowBlur=6
      const stamp=compact?text.split('/')[1].trim():text
      const w=c.measureText(stamp).width
      if(compact){
        c.fillStyle='#08090ddd';c.fillRect((left?u:u-w)-12,v-69,w+24,63);c.fillStyle='#fff'
      }
      c.fillText(stamp,u,v-14)
    }
    c.restore()
  }
  function scan(c,x,p){
    c.save()
    c.beginPath();c.rect(x-66,0,140,900);c.clip();c.clip(silhouette)
    c.globalCompositeOperation='screen'
    const g=c.createLinearGradient(x-65,0,x+68,0)
    for(const [a,b] of [[0,'#ff111100'],[.46,'#ff141445'],[.494,'#ff4337'],[.502,'white'],[.51,'#ff3423'],[.55,'#f8111122'],[1,'#e1101000']])g.addColorStop(a,b)
    c.fillStyle=g;c.fillRect(x-65,0,133,900)
    c.fillStyle='#fff'
    for(let i=Math.ceil((x-64)/9)*9;i<x+34;i+=9){
      c.globalAlpha=.94*(1-Math.abs(x-i)/68)
      for(let j=112;j<785;j+=9){const dy=1.6*Math.sin(j/45+p*9+i/75);c.fillRect(i+dy,j+dy,2.1,2.1)}
    }
    c.restore()
  }
  function draw(canvas,frames,p,annotate=true,external=null){
    const c=canvas.getContext('2d',{alpha:false})
    const [impact,bare,finish]=frames
    const put=photo=>c.drawImage(photo,0,0,1600,900)
    c.setTransform(canvas.width/1600,0,0,canvas.height/900,0,0)
    c.save()
    c.fillStyle='#030303';c.fillRect(0,0,1600,900)
    // Camera moves along its optical axis only. Panels retain their unscaled photo contours.
    const zoom=1+.075*Math.sin(Math.PI*clamp(p/.425))-.097*Math.sin(Math.PI*clamp((p-.425)/.48))
    if(zoom<1){
      const source=external||bare
      const w=source.naturalWidth,h=source.naturalHeight
      c.drawImage(source,0,0,2,h,0,0,90,900)
      c.drawImage(source,w-2,0,2,h,1510,0,90,900)
      c.drawImage(source,0,h-2,w,2,0,850,1600,50)
    }
    c.translate(800,450);c.scale(zoom,zoom);c.translate(-800,-450)
    const cut=1600*smooth(p,.082,.345)
    if(external)put(external)
    else if(p<=.345){
      put(impact)
      if(cut>0){c.save();c.beginPath();c.rect(0,0,cut,900);c.clip();put(bare);c.restore()}
    }else if(p<.884){
      put(bare)
      for(const {path,x,y,dx,dy,z,turn,start,end} of parts){
        if(p<=start)continue
        const progress=smooth(p,start,end), t=1-progress
        const f=1700/(1700-z*t)
        const alpha=smooth(progress,0,.24)
        c.save()
        c.translate(800+(x-800+dx*t)*f,450+(y-450+dy*t)*f)
        c.rotate(turn*t);c.scale(f,f);c.translate(-x,-y)
        if(t>0){
          c.save()
          c.globalAlpha=alpha*t*.5;c.fillStyle='#000'
          c.translate(-6*t,20*t);c.fill(path);c.restore()
        }
        c.globalAlpha=alpha
        c.save();c.clip(path);put(finish);c.restore()
        if(t>0){
          c.strokeStyle='rgba(240,245,255,'+(.82*t)+')';c.lineWidth=2;c.stroke(path)
        }
        c.restore()
      }
      // Hide remaining registration seams behind a travelling inspection light.
      if(p>.854){c.globalAlpha=smooth(p,.854,.884);put(finish);c.globalAlpha=1}
    }else put(finish)
    if(p>.082 && p<.345)scan(c,cut,p)
    if(p>.337 && p<.532){
      c.globalAlpha=smooth(p,.337,.39)*(1-smooth(p,.416,.532))
      c.strokeStyle='#e9edf09a';c.setLineDash([6,7]);c.lineWidth=1.5
      for(const part of parts)c.stroke(part.path)
      c.setLineDash([]);c.globalAlpha=1
    }
    if(p>.859 && p<.999)scan(c,1600*(1-smooth(p,.859,.999)),p)
    c.restore()
    if(annotate)marks(c,p,canvas.isConnected && canvas.clientWidth<660)
    canvas.dataset.frame=String(Math.round(p*449)+1)
  }
  window.KarkasFilm={draw}
})()

