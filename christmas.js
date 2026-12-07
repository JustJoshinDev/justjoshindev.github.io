(function(){
  var now = new Date(), m = now.getMonth(), d = now.getDate()
  var q = location.search.match(/[?&]xmas=([01])/)
  var on = q ? q[1]=="1" : (m==11 || (m==0 && d<=6))
  if(!on) return

  var root = document.documentElement
  var base = location.pathname.indexOf('/vault/')>-1 ? '../' : ''
  root.classList.add('xmas')
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)

  function store(k,v){
    try{
      if(v===undefined) return localStorage.getItem(k)
      localStorage.setItem(k,v)
    }catch(e){ return null }
  }

  if(document.readyState=='loading') document.addEventListener('DOMContentLoaded', go); else go();

  function go(){
    lights(); snow(); countdown(); present(); keys();
    try { console.log("%c🎄 merry christmas!%c\n\nlooking around huh? theres stuff hidden on here.\nhint: press ` and type help", "font:700 18px sans-serif;color:#c8323c", "font:13px monospace") } catch(e){}
    if(!reduced && Math.random()<.2) setTimeout(sleigh, 15000+Math.random()*30000)
    if(!store('xmas-hint')) setTimeout(function(){
      store('xmas-hint','1')
      toast('psst… there\'s a <a href="'+base+'terminal.html">terminal</a> hidden on this site 👀<br>press <strong>`</strong> to open it, then type <strong>help</strong>.', 12000)
    }, 6000)
  }

  var tEl, tTimer
  function toast(html, ms){
    if(!tEl){
      tEl=document.createElement('div'); tEl.className='xmas-toast'; tEl.setAttribute('role','status')
      document.body.appendChild(tEl)
    }
    tEl.innerHTML=html+'<button type="button" class="xmas-x" aria-label="Close">×</button>'
    tEl.querySelector('.xmas-x').onclick=function(){ clearTimeout(tTimer); tEl.classList.remove('show') }
    tEl.classList.add('show')
    clearTimeout(tTimer)
    tTimer=setTimeout(()=>tEl.classList.remove('show'), ms||5000)
  }

  let ac
  function audio(){
    var A = window.AudioContext||window.webkitAudioContext
    if(!A) return null
    if(!ac) ac=new A()
    if(ac.state=='suspended') ac.resume()
    return ac
  }
  function tone(f,t,dur,type,vol,dest){
    var a=audio(); if(!a)return
    var o=a.createOscillator(), g=a.createGain()
    o.type=type||'triangle'; o.frequency.value=f
    g.gain.setValueAtTime(.0001,t)
    g.gain.exponentialRampToValueAtTime(vol||.2,t+.01)
    g.gain.exponentialRampToValueAtTime(.0001,t+dur)
    o.connect(g); g.connect(dest||a.destination)
    o.start(t); o.stop(t+dur+.05)
  }

  var noiseBuf
  function noise(a){
    if(noiseBuf) return noiseBuf
    noiseBuf = a.createBuffer(1, a.sampleRate*.6, a.sampleRate)
    var ch = noiseBuf.getChannelData(0)
    for(var i=0;i<ch.length;i++) ch[i]=Math.random()*2-1
    return noiseBuf
  }
  function burst(a,t,dur,ftype,freq,vol){
    var s=a.createBufferSource(); s.buffer=noise(a)
    var f=a.createBiquadFilter(); f.type=ftype; f.frequency.value=freq; f.Q.value=.7
    var g=a.createGain()
    g.gain.setValueAtTime(vol,t)
    g.gain.exponentialRampToValueAtTime(.0001,t+dur)
    s.connect(f); f.connect(g); g.connect(a.destination)
    s.start(t, Math.random()*.1); s.stop(t+dur+.05)
  }
  function smash(){
    var a=audio(); if(!a) return
    var t=a.currentTime
    burst(a,t,.06,'lowpass',900,.5)
    burst(a,t,.45,'highpass',3200+Math.random()*1500,.28)
    burst(a,t+.02,.25,'bandpass',6500,.15)
    var n = 7+Math.floor(Math.random()*6)
    for(var i=0;i<n;i++){
      var tt = t+.03+Math.random()*.35
      tone(2600+Math.random()*4200, tt, .08+Math.random()*.14, 'sine', .02+Math.random()*.04)
    }
  }

  var bulbs=[]
  function lights(){
    var bar=document.querySelector('.topbar')
    if(!bar)return
    var box=document.createElement('div')
    box.className='xmas-lights'
    bar.appendChild(box)
    var cols=['var(--red)','var(--green)','var(--gold)','var(--blue)']
    var lastW=0

    function build(){
      var W=bar.clientWidth
      if(W==lastW) return
      lastW=W
      var n=Math.max(4, Math.round(W/(W<600?46:62))), step=W/n
      var p='M0 2'
      for(var i=0;i<n;i++) p+=' Q'+(i*step+step/2)+' 22 '+((i+1)*step)+' 2'
      box.innerHTML='<svg width="'+W+'" height="30" viewBox="0 0 '+W+' 30" aria-hidden="true"><path d="'+p+'" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
      bulbs=[]
      for(i=0;i<n;i++){
        var b=document.createElement('span')
        b.className='xb'
        b.style.left=(i*step+step/2)+'px'
        b.style.setProperty('--c', cols[i%cols.length])
        b.style.animationDelay=(-Math.random()*3).toFixed(2)+'s'
        b.addEventListener('click', pop)
        box.appendChild(b); bulbs.push(b)
      }
    }

    function pop(e){
      var b=e.currentTarget
      if(b.classList.contains('out')) return
      shatter(b)
      b.classList.add('out')
      smash()
      var left=bulbs.filter(x=>!x.classList.contains('out')).length
      if(!left){
        toast("💡 You smashed every single bulb. Classic. Good thing the lighting guy keeps spares…", 4500)
        setTimeout(function(){
          bulbs.forEach((x,i)=>setTimeout(()=>x.classList.remove('out'), i*70))
        },2500)
      }
    }

    build()
    var rt
    window.addEventListener('resize', ()=>{ clearTimeout(rt); rt=setTimeout(build,150) })
  }

  function shatter(b){
    var r=b.getBoundingClientRect()
    var col=getComputedStyle(b).backgroundColor
    var cx=r.left+r.width/2, cy=r.top+r.height*.6
    var fl=document.createElement('i')
    fl.className='xmas-flash'
    fl.style.left=cx+'px'; fl.style.top=cy+'px'; fl.style.setProperty('--c', col)
    document.body.appendChild(fl)
    setTimeout(()=>fl.remove(), 400)
    if(reduced) return
    var n=9+Math.floor(Math.random()*6)
    for(let i=0;i<n;i++){
      let s=document.createElement('i')
      s.className='xmas-shard'
      let sz=3+Math.random()*6
      s.style.width=sz+'px'; s.style.height=(sz*(.6+Math.random()))+'px'
      s.style.left=cx+'px'; s.style.top=cy+'px'
      s.style.background=col
      let pts=[]
      for(let k=0;k<3+Math.floor(Math.random()*2);k++) pts.push(Math.round(Math.random()*100)+'% '+Math.round(Math.random()*100)+'%')
      s.style.clipPath='polygon('+pts.join(',')+')'
      document.body.appendChild(s)
      let ang=Math.random()*Math.PI*2
      let sp=30+Math.random()*60
      let dx=Math.cos(ang)*sp, dy=Math.sin(ang)*sp*.7-25
      let fall=90+Math.random()*120
      let rot=(Math.random()*720-360)|0
      let an=s.animate([
        {transform:'translate(0,0) rotate(0deg)', opacity:1},
        {transform:'translate('+dx+'px,'+dy+'px) rotate('+rot/2+'deg)', opacity:1, offset:.35},
        {transform:'translate('+dx*1.4+'px,'+(dy+fall)+'px) rotate('+rot+'deg)', opacity:0}
      ], {duration:700+Math.random()*500, easing:'cubic-bezier(.2,.6,.4,1)'})
      an.onfinish=()=>s.remove()
    }
  }

  var cv, ctx, raf=0, flakes=[], snowOn=false, bliz=false, snowCol='#fff'

  function snow(){
    cv=document.createElement('canvas'); cv.className='xmas-snow'; cv.setAttribute('aria-hidden','true')
    document.body.appendChild(cv)
    ctx=cv.getContext('2d')

    var btn=document.createElement('button')
    btn.type='button'; btn.className='xmas-snowbtn'; btn.textContent='❄'
    btn.setAttribute('aria-label','Snow'); btn.title='Snow on / off'
    document.body.appendChild(btn)

    function set(v){
      snowOn=v
      btn.setAttribute('aria-pressed', v?'true':'false')
      if(v) start()
      else if(!bliz) stop()
    }
    btn.onclick=function(){ set(!snowOn); store('xmas-snow', snowOn?'1':'0') }

    addEventListener('resize', size)
    size()
    var saved=store('xmas-snow')
    set(saved ? saved=='1' : !reduced)
  }

  function size(){
    var r=devicePixelRatio||1
    cv.width=innerWidth*r; cv.height=innerHeight*r
    ctx.setTransform(r,0,0,r,0,0)
  }

  function flake(top){
    return {x:Math.random()*innerWidth, y: top? -6 : Math.random()*innerHeight, r:1+Math.random()*2.4, s:.4+Math.random()*.9, w:Math.random()*Math.PI*2}
  }
  const want=()=>Math.round(innerWidth/14)*(bliz?5:1)

  function start(){
    snowCol=getComputedStyle(root).getPropertyValue('--snow').trim()||'#fff'
    if(!flakes.length) for(var i=0;i<want();i++) flakes.push(flake(false))
    if(!raf) raf=requestAnimationFrame(frame)
  }
  function stop(){
    cancelAnimationFrame(raf); raf=0; flakes=[]
    ctx.clearRect(0,0,cv.width,cv.height)
  }

  function frame(){
    var W=innerWidth, H=innerHeight, T=want()
    var wind=bliz?2.6:0, spd=bliz?2.2:1
    if(flakes.length<T) for(var k=0;k<(bliz?6:1);k++) flakes.push(flake(true))
    ctx.clearRect(0,0,W,H)
    ctx.fillStyle=snowCol
    ctx.globalAlpha=.85
    ctx.beginPath()
    for(var i=flakes.length-1;i>=0;i--){
      var f=flakes[i]
      f.w+=.012; f.y+=f.s*spd; f.x+=Math.sin(f.w)*.4+wind
      if(f.y>H+6||f.x>W+20){
        if(flakes.length>T){ flakes.splice(i,1); continue }
        f.y=-6; f.x=Math.random()*W-(wind?W*.4:0)
      }
      ctx.moveTo(f.x+f.r,f.y)
      ctx.arc(f.x,f.y,f.r,0,Math.PI*2)
    }
    ctx.fill()
    raf=requestAnimationFrame(frame)
  }

  function countdown(){
    var tag=document.querySelector('.hero .tagline')
    if(!tag) return
    var today=new Date(now.getFullYear(),m,d)
    var x=new Date(now.getFullYear(),11,25)
    if(today>x) x=new Date(now.getFullYear()+1,11,25)
    var days=Math.round((x-today)/864e5)
    var txt
    if(m==11&&d==25) txt='🎁 Merry Christmas!'
    else if(m==11&&d>25) txt='✨ Merry Christmas & happy almost-new-year'
    else if(m==0&&d<=6) txt='✨ Happy New Year!'
    else if(days==1) txt='🎄 one more sleep till Christmas!'
    else txt='🎄 '+days+' sleeps till Christmas'

    var p=document.createElement('p')
    p.className='xmas-count'
    p.textContent=txt
    tag.insertAdjacentElement('afterend',p)

    var c=0,ct
    p.addEventListener('click',function(){
      c++
      clearTimeout(ct); ct=setTimeout(()=>c=0,1500)
      if(c>=3){ c=0; santa() }
    })
  }

  var flying=false
  function sleigh(){
    if(flying)return
    flying=true
    var s=document.createElement('img')
    s.src=base+'images/santa.gif'
    s.alt=''
    s.className='xmas-sleigh'
    s.setAttribute('aria-hidden','true')
    s.style.top=(12+Math.random()*36)+'vh'
    s.addEventListener('animationend',()=>{ s.remove(); flying=false })
    document.body.appendChild(s)
    if(reduced) setTimeout(()=>{ s.remove(); flying=false },3000)
  }
  function santa(){
    sleigh()
    toast('🎅 <strong>Ho ho ho!</strong> Did you see him?',3000)
  }

  function present(){
    var spot=document.querySelector('footer p')
    if(!spot)return
    var b=document.createElement('button')
    b.type='button'; b.className='xmas-present'; b.textContent='🎁'
    b.setAttribute('aria-label','Open a present')
    spot.append(' ', b)
    b.onclick=function(){
      b.classList.add('opened')
      toast('<strong>You found a present!</strong><br>“For unto you is born this day in the city of David a Saviour, which is Christ the Lord.” <em>(Luke 2:11, KJV)</em><br>Merry Christmas from Josh 🎄',10000)
    }
  }

  function keys(){
    document.addEventListener('keydown',function(e){
      var t=e.target
      if(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if(e.ctrlKey||e.metaKey||e.altKey) return
      if(e.key=='`'||e.key=='~') location.href=base+'terminal.html'
    })
  }
})()
