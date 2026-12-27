/* Lightweight studio illustrations. Static shapes are sampled once. Only the
   digital assistant uses a dynamic point buffer (one draw per visible frame). */
(()=>{
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const cut=new Path2D('M144 510 Q263 265 423 317 L521 255 L455 219 L459 186 L502 184 L501 224 L535 250 Q647 101 912 116 Q982 97 1052 125 Q1409 101 1452 200 Q1476 477 1365 486 L976 669 Q929 794 828 729 Q658 838 260 734 Q94 663 168 606Z')
  const tau=Math.PI*2,clamp=x=>Math.min(1,Math.max(0,x))
  const random=seed=>()=> (seed=seed*16807%2147483647)/2147483647
  const luminance=(x,y)=>{
    const map=window.KARKAS_LUMA,i=(y|0)*320+(x|0)
    return Math.min(1,Math.sqrt(map[i]/255)*.8+(Math.abs(map[i+1]-map[i-1])+Math.abs(map[i+320]-map[i-320]))*.006)
  }
  function matrix(canvas){
    const c=canvas.getContext('2d')
    c.scale(canvas.width/1600,canvas.height/900)
    c.clip(cut)
    c.fillStyle='#08090bf5';c.fillRect(0,0,1600,900)
    c.fillStyle='#fff'
    for(let y=20;y<162;y+=2)for(let x=28;x<295;x+=2){
      const f=luminance(x,y)
      c.globalAlpha=.35+f*.65
      c.beginPath();c.arc(x*5,y*5,.94+3.46*f,0,tau);c.fill()
    }
  }
  window.KarkasDots={matrix}
  function model(canvas,rim){
    const rand=random(312),w=canvas.width=1120,h=canvas.height=540,c=canvas.getContext('2d')
    // Deposit light into a single raster. No per-particle 2D context operations.
    const image=c.createImageData(w,h),pixels=image.data
    function add(i,g){
      pixels[i]=247;pixels[i+1]=249;pixels[i+2]=255;pixels[i+3]+=g
    }
    function dot(x,y,g){
      if(x<0||y<0||x>w-2||y>h-2||g<=0)return
      const a=x%1,b=y%1,i=((y|0)*w+(x|0))*4
      add(i,g*(1-a)*(1-b));add(i+4,g*a*(1-b))
      add(i+w*4,g*(1-a)*b);add(i+w*4+4,g*a*b)
    }
    if(!rim){
      const mask=document.createElement('canvas')
      mask.width=320;mask.height=180
      const m=mask.getContext('2d');m.scale(.2,.2);m.fill(cut)
      const map=m.getImageData(0,0,320,180).data
      for(let i=0;i<148000;i++){
        const x=27+rand()*266,y=19+rand()*144,idx=(y|0)*320+(x|0)
        if(!map[4*idx+3])continue
        const l=luminance(x,y),edge=map[4*(idx+1)+3]*map[4*(idx-320)+3]===0
        dot(560+(x-160)*3.49,269+(y-89)*3.49,(edge?205:550*l*l)*(rand()**1.25))
      }
    }else{
      const radial=(r,t,z,g)=>dot(592+r*194*Math.cos(t)+z*101,268+r*235*Math.sin(t)-z*30-r*21*Math.cos(t),g)
      for(let i=0;i<97000;i++){
        const a=tau*rand(),t=rand(),u=rand(),k=rand(),light=.62-.34*Math.sin(a)-.22*Math.cos(a)
        if(k<.2){
          const z=-(t**.8)
          if(Math.cos(a)>.1&&Math.sin(a)<.7)continue
          const track=.973+.016*Math.cos(76*a+z*6)
          radial(track,a,z,light*(Math.abs(Math.cos(a*42+z*3))>.86?156:40))
        }else if(k<.4){
          const r=.82+t*.177
          radial(r,a,Math.sin(t*3.14)*.044,light*(t>.91||t<.08?220:55)*rand())
        }else if(k<.515){
          radial((t<.5?.815:.779)+u*.013,a,.04,light*300)
        }else if(k<.74){
          const angle=(Math.floor(a/tau*5)+.17)*tau/5+.14*t+(u>.5?1:-1)*(.055+.114*t)
          const b=(rand()-.5)*(.19-.119*t)
          radial(.125+t*.66,angle+b,.08+.14*Math.sin(t*2.9),(Math.abs(b)>.028?290:98)*(.73+.28*Math.sin(16*a))*light)
        }else if(k<.84){
          const bolt=Math.floor(u*5)*tau/5
          if(t<.68)radial(t<.28?.095:.174,a,.15,136)
          else radial(.134+.018*Math.sin(a),bolt+.122*Math.cos(a),.16,135)
        }else if(k<.97){
          if(t<.12)radial(.656,a,-.17,115)
          else if(Math.cos(36*a+t*8)<.65)radial(.24+.41*t,a,-.17,light*66)
        }else radial(.522+t*.19,2.94+.95*(u-.5),-.11,108)
      }
    }
    c.putImageData(image,0,0)
  }

  // Cross-sections in portrait space. Store position, front normal and a
  // repeatable brightness variation. A single uniform controls a light sweep.
  function portrait(){
    const rand=random(914),rows=[
      [0,0,0],[.008,.052,.054],[.024,.095,.102],[.047,.128,.145],
      [.082,.158,.178],[.127,.18,.202],[.191,.185,.207],[.247,.175,.203],
      [.302,.158,.183],[.354,.136,.154],[.394,.116,.127],[.426,.095,.111],
      [.459,.078,.099],[.49,.074,.09],[.515,.075,.084],[.544,.086,.093],
      [.568,.106,.111],[.592,.145,.122],[.625,.212,.133],[.677,.316,.145],
      [.723,.405,.154],[.762,.453,.158],[.795,.472,.163],[.842,.478,.164],[1,.48,.166]]
    const arr=new Float32Array(40000*7)
    for(let i=0;i<arr.length;i+=7){
      const t=rand()*.992
      let j=1
      while(t>rows[j][0])j++
      const [y0,r0,d0]=rows[j-1],[y1,r1,d1]=rows[j]
      const a=(t-y0)/(y1-y0),r=r0+(r1-r0)*a,d=d0+(d1-d0)*a
      const theta=tau*rand(),sn=Math.sin(theta),cs=Math.cos(theta)
      const nx=cs*d,ny=-(d*cs*cs*(r1-r0)+r*sn*sn*(d1-d0))/(y1-y0),nz=sn*r
      const length=Math.hypot(nx,ny,nz)||1
      arr[i]=r*cs;arr[i+1]=t;arr[i+2]=d*sn
      arr[i+3]=nx/length;arr[i+4]=ny/length;arr[i+5]=nz/length;arr[i+6]=rand()
    }
    return arr
  }
  const vertex=`
    attribute vec3 position, normal;
    attribute float seed;
    uniform vec4 pose;
    uniform vec2 screen;
    varying float energy;
    void main(){
      float y=position.y, h=1.-smoothstep(.35,.64,y);
      float a=pose.x*h, b=pose.y*h;
      float c=cos(a), s=sin(a), d=cos(b), e=sin(b);
      mat3 yaw=mat3(c,0.,s, 0.,1.,0., -s,0.,c);
      mat3 pitch=mat3(1.,0.,0., 0.,d,e, 0.,-e,d);
      vec3 n=pitch*yaw*normal;
      vec3 p=pitch*yaw*(position-vec3(0.,.37,0.));
      float beam=max(0.,1.-abs(y-pose.w)*17.);
      float spark=sin(seed*47.+pose.z*2.4);
      float edge=pow(1.-abs(n.z),2.6);
      float top=pow(max(0.,dot(n,normalize(vec3(-.6,-.85,.22)))),3.);
      energy=(.026+edge*.84+top*.57+.29*beam)*(.26+seed*.96+.14*spark)
        * (1.-smoothstep(.60,.96,y))*(n.z<-.21?.21:1.);
      p.x+=.003*seed*sin(p.y*9.+pose.z)*h;
      gl_Position=vec4(1.89*p.x,1.89*(.106-p.y),0.,1.);
      gl_PointSize=screen.x*(.72+.65*seed+.49*beam);
    }`
  const fragment=`
    precision mediump float;
    varying float energy;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float v=energy*(1.-smoothstep(.07,.25,dot(p,p)));
      gl_FragColor=vec4(v*.97,v*.98,v,v);
    }`
  function renderer(canvas,cloud){
    const gl=canvas.getContext('webgl',{antialias:false,alpha:false,depth:false,stencil:false,
      powerPreference:'low-power',failIfMajorPerformanceCaveat:true})
    if(!gl)return null
    // Software WebGL drivers may ignore failIfMajorPerformanceCaveat.
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    if(info&&/swiftshader|llvmpipe|software renderer|basic render driver/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))return null
    const program=gl.createProgram()
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader)
      gl.attachShader(program,shader);gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
    gl.useProgram(program)
    const buffer=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,cloud,gl.STATIC_DRAW)
    for(const [name,count,offset] of [['position',3,0],['normal',3,12],['seed',1,24]]){
      const k=gl.getAttribLocation(program,name)
      gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,count,gl.FLOAT,false,28,offset)
    }
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
    const pose=gl.getUniformLocation(program,'pose'),screen=gl.getUniformLocation(program,'screen')
    gl.viewport(0,0,canvas.width,canvas.height)
    return (x,y,time,sweep,quality)=>{
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform4f(pose,x,y,time,sweep)
      gl.uniform2f(screen,Math.max(1.2,canvas.width/360)/Math.sqrt(quality),1)
      gl.drawArrays(gl.POINTS,0,Math.floor(cloud.length*quality/7))
    }
  }
  // Raster fallback for software drivers. Project a fixed set of points into
  // one pixel buffer, on demand, without calling fillRect for each sample.
  function raster(canvas,cloud){
    const w=canvas.width=Math.min(540,canvas.width)
    canvas.height=w
    const c=canvas.getContext('2d',{alpha:false}),im=c.createImageData(w,w)
    const pixel=new Uint32Array(im.data.buffer)
    return (x,y,time,sweep)=>{
      pixel.fill(0xff000000)
      const a=Math.sin(x),b=Math.cos(x),d=Math.cos(y),e=Math.sin(y)
      for(let i=0;i<cloud.length;i+=7){
        const t=cloud[i+1],h=clamp((.62-t)*4),u=cloud[i],v=cloud[i+2],z=t-.37
        const nx=cloud[i+3],ny=cloud[i+4],nz=cloud[i+5]
        const X=(w*(.5+.945*(u+h*(u*(b-1)-a*v))))|0
        const Y=(w*(.4+.945*(z+h*(z*(d-1)-(v*b+u*a)*e))))|0
        if(X<0||Y<0||X>=w||Y>=w)continue
        const front=nz+h*((nz*b+nx*a)*d+ny*e-nz)
        const edge=1-Math.abs(front),key=Math.max(0,-nx*.54-ny*.824+.18*nz)
        const dot=(.024+edge*edge*.68+key*key*key*.51+.33*clamp(1-Math.abs(sweep-t)*18))*
          (.25+cloud[i+6])*(front<-.2?.21:1)*clamp((.93-t)*3)
        const ptr=Y*w+X
        const g=Math.min(255,(pixel[ptr]&255)+dot*327)|0
        pixel[ptr]=0xff000000+g*65793
      }
      c.putImageData(im,0,0)
    }
  }
  function agent(el,canvas,signal){
    canvas.width=canvas.height=Math.min(800,Math.max(410,Math.round(el.clientWidth*Math.min(devicePixelRatio,1.65))))
    const cloud=portrait()
    let paint=!reduce.matches && renderer(canvas,cloud),hardware=!!paint
    const fallback=()=>{
      const next=document.createElement('canvas')
      next.width=canvas.width;canvas.replaceWith(next);canvas=next
      paint=raster(canvas,cloud);hardware=false;el.dataset.engine='raster'
    }
    if(!paint)fallback()
    else el.dataset.engine='webgl'
    let raf=0,visible=false,tx=0,ty=0,x=0,y=0,since=-3000,quality=1,slow=0,last=0,fresh=true
    const run=()=>{if(!raf && visible && !document.hidden && !signal.aborted)raf=requestAnimationFrame(tick)}
    canvas.addEventListener('webglcontextlost',()=>{fallback();fresh=true;run()},{signal})
    function tick(now){
      raf=0
      if(!visible||signal.aborted||document.hidden)return
      const gap=now-last;last=now
      if(gap>25&&gap<90)slow++;else slow=Math.max(0,slow-1)
      if(slow>7&&quality>.48){quality*=.72;slow=0}
      const q=reduce.matches?0:clamp((now-since)/1250)
      const sweep=reduce.matches?-1:q*1.35-.13
      const follow=Math.abs(tx-x)+Math.abs(ty-y)>.0009
      if(follow){x+=(tx-x)*.12;y+=(ty-y)*.12}
      if(fresh||hardware||follow||q<1)paint(x,y,now*.001,sweep,quality)
      fresh=false
      if(!reduce.matches && (hardware||follow||q<1))run()
    }
    const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;fresh=true;run()})
    io.observe(el)
    signal.addEventListener('abort',()=>{io.disconnect();cancelAnimationFrame(raf)})
    document.addEventListener('visibilitychange',run,{signal})
    const root=el.closest('#advisor')||el
    root.addEventListener('pointermove',ev=>{
      if(reduce.matches)return
      const box=el.getBoundingClientRect()
      tx=(.5-clamp((ev.clientX-box.left)/box.width))*.89
      ty=(.5-clamp((ev.clientY-box.top)/box.height))*.42;run()
    },{signal,passive:true})
    root.addEventListener('pointerleave',()=>{tx=ty=0;run()},{signal})
    el.pulse=()=>{since=performance.now();run()}
  }
  customElements.define('k-particles',class extends HTMLElement{
    connectedCallback(){
      const canvas=document.createElement('canvas'),type=this.getAttribute('part')
      const events=this.events=new AbortController()
      canvas.setAttribute('aria-hidden','true');this.replaceChildren(canvas)
      this.warm=new IntersectionObserver(([e])=>{
        if(!e.isIntersecting)return
        this.warm.disconnect()
        const build=()=>{
          if(events.signal.aborted)return
          if(type==='agent')agent(this,canvas,events.signal)
          else{
            model(canvas,type==='wheel')
            this.closest('k-spotlight')?.addEventListener('k-select',()=>{
              if(!reduce.matches)canvas.animate([{opacity:.42,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],{duration:480,easing:'ease-out'})
            },{signal:events.signal})
          }
          this.dataset.ready=''
        }
        if(window.requestIdleCallback)requestIdleCallback(build,{timeout:350})
        else setTimeout(build,0)
      },{rootMargin:'700px 0px'})
      this.warm.observe(this)
    }
    disconnectedCallback(){this.events.abort();this.warm.disconnect()}
  })
})()
