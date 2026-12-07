(function(){
  var out=document.getElementById('out'), glass=out.parentNode
  var typed = document.getElementById('typed'), promptEl=document.getElementById('prompt');
  var inp=document.getElementById('in'), screen=document.getElementById('screen')
  var root = document.documentElement
  var LASTFM_USER = "archercat8", LASTFM_KEY="54769c1b563bffb69d53cdb185bea09b"

  var cwd = [], hist=[], hi=0, busy=false, skip=false, ask=null, t0=Date.now();
  var now = new Date(), mo=now.getMonth(), dy=now.getDate()
  var season = mo==11 || (mo==0 && dy<=6);
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  function ls_(k,v) { try{ if (v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v) }catch(e){ return null } }
  function ss_(k,v){ try{ if(v===undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k,v) }catch(e){ return null } }

  root.dataset.ph = ls_('jdos-color') || 'green'

  const w=ms=> skip ? Promise.resolve() : new Promise(r=>setTimeout(r,ms))
  function scroll() { glass.scrollTop=glass.scrollHeight }
  function print(t,cls) {
    var d=document.createElement('div')
    if(cls) d.className=cls
    d.textContent = t==null ? '' : t
    out.appendChild(d); scroll()
    return d
  }
  function html(h,cls){
    var d = document.createElement('div');
    if (cls) d.className=cls
      d.innerHTML=h
      out.appendChild(d); scroll()
    return d
  }
  function esc(s){ return String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])) }
  function k(cmd,label){ return '<span class="k" data-cmd="'+esc(cmd)+'">'+esc(label||cmd)+'</span>' }
  function path() { return 'C:\\'+cwd.join('\\') }
  function setPrompt(){ promptEl.textContent=path()+'>' }

  var fs={
    'README.TXT':{t:"welcome to JoshDOS!\n\nthis is a little terminal i stuck on my website. it works kinda like\nan old-school command line. some stuff to try:\n\n  DIR           see what's in here\n  CD BUILDS     go into a folder\n  TYPE OG.TXT   read a file\n  HELP          everything else\n\nyou can also just click on stuff. have fun, you can't break anything.\n(i checked.)"},
    'ABOUT.TXT':{t:"JOSH PARKER\nmusician · techie · writer\n\nhey there! i'm Josh, a musician, a Christ follower, and a writer.\ni make music, rig lights, build computers, and VERY occasionally code!\n\ntype OPEN YOUTUBE or OPEN TIKTOK to find me elsewhere."},
    'NOW.TXT':{now:1},
    'SECRET.TXT':{hidden:1, t:"oh hey, you found the hidden file.\n\nthings that aren't in HELP:\n  - the konami code. you know the one.\n  - XYZZY\n  - FORMAT C:   (it's fine. probably.)\n  - SUDO anything\n\nthat's not all of them either."},
    BUILDS:{
      'OG.TXT':{src:'computing.html', h:'Original Build'},
    'MISSOURI.TXT':{src:'computing.html', h:'The Missouri PC'},
      'RETRO.TXT':{src:'computing.html', h:'Tandy 2500XL (1991)'},
    'DASHBRD.TXT':{src:'computing.html', h:'Dashboard'},
      'OTHERS.TXT':{src:'computing.html', h:'Other Devices'}
    },
    AV:{
      'LIGHTS.TXT':{src:'av.html', h:'Gym Theatre Lighting'},
      'SOUND.TXT':{src:'av.html', h:'Gym Theatre Sound'}
    },
      MUSIC:{ 'SOON.TXT':{t:"under construction, come back later!\n\n(idkman)"} },
    VAULT:{
      'FREESOLO.REV':{go:'vault/free-solo.html'},
      'INFINITE.REV':{go:'vault/infinite.html'},
      'REVENANT.REV':{go:'vault/the-revenant.html'},
      'UNBROKEN.REV':{go:'vault/unbroken.html'},
      'NEXUS.DOC':{go:'vault/nexus.html'}
    },
      XMAS:{
    'SNOW.EXE':{run:'snow'}, 'JINGLE.EXE':{run:'jingle'},
      'SANTA.EXE':{run:'santa'}, 'LIGHTS.EXE':{run:'lights'}
    }
  }

  function isDir(n) { return n && typeof n=='object' && !n.t && !n.go && !n.run && !n.src && !n.now }
  function node(parts) {
  var n=fs
    for (var p of parts){ n = isDir(n) ? n[p] : null; if (!n) return null }
    return n
  }
  function here() { return node(cwd) }
  function resolve(arg){
    var segs = arg.toUpperCase().split(/[\\\/]+/).filter(Boolean);
      var p = /^[\\\/]/.test(arg) ? [] : cwd.slice()
      for (var s of segs){
      if (s=='..') p.pop()
      else if(s!='.') p.push(s)
    }
    return {parts:p, n:node(p)}
  }
  function fakeSize(name, n){
    if (n.t) return n.t.length
      var h=0; for(var i=0;i<name.length;i++) h=(h*31+name.charCodeAt(i))%9973;
    return 300+h%1800
  }

  var pages = {}
  function grab(src){
    if(!pages[src]) pages[src]=fetch(src).then(r=>{ if(!r.ok) throw 0; return r.text() }).then(t=>new DOMParser().parseFromString(t,'text/html'))
  return pages[src]
  }
  function clean(s){ return (s||'').replace(/\s+/g,' ').trim() }

  async function readFile(n) {
    if (n.t) return n.t
    if(n.src){
      var doc = await grab(n.src)
      var h = [].find.call(doc.querySelectorAll('.work h3'), x=>clean(x.textContent)==n.h)
      if(!h) throw 0
      var card = h.closest('.work');
      var meta = card.querySelector('.meta');
      var body=[].filter.call(card.querySelectorAll('.work-body p'), p=>!p.classList.contains('meta')).map(p=>clean(p.textContent)).join('\n\n')
      return clean(h.textContent).toUpperCase()+(meta?'\n'+clean(meta.textContent):'')+'\n\n'+body
    }
    if (n.now){
      var doc = await grab('index.html')
      var s='WHAT I\'M DOING NOW\n'
        var up = doc.querySelector('#now .updated');
      if(up) s+=clean(up.textContent)+'\n'
    doc.querySelectorAll('#now .card').forEach(c=>{
        var h=c.querySelector('h3'), p=c.querySelector('p');
          s+='\n'+clean(h&&h.textContent).toUpperCase()+'\n'+clean(p&&p.textContent)+'\n'
      })
      return s
    }
  }

  function ago(uts){
    var s = Math.max(0,Math.floor(Date.now()/1000)-Number(uts));
    if(s<3600) return Math.max(1,Math.round(s/60))+' min ago'
    if(s<86400) return Math.round(s/3600)+' hr ago'
    return Math.round(s/86400)+' days ago'
  }

  let ac
  function audio() {
    var A=window.AudioContext||window.webkitAudioContext
    if (!A) return null
    if(!ac) ac=new A()
    if(ac.state=='suspended') ac.resume()
  return ac
  }
  function tone(f,t,dur,type,vol){
    var a=audio(); if (!a) return
      var o = a.createOscillator(), g=a.createGain()
      o.type=type||'triangle'; o.frequency.value=f
    g.gain.setValueAtTime(.0001,t)
    g.gain.exponentialRampToValueAtTime(vol||.2,t+.01)
    g.gain.exponentialRampToValueAtTime(.0001,t+dur)
    o.connect(g); g.connect(a.destination)
    o.start(t); o.stop(t+dur+.05)
  }
  function beep(){ var a=audio(); if (a) tone(880,a.currentTime,.12,'square',.05) }

  var snowCv, snowRaf=0, flakes=[];
  function snowToggle() {
    if(snowRaf){
      cancelAnimationFrame(snowRaf); snowRaf=0
      snowCv.remove(); snowCv=null; flakes=[]
      print('snow: OFF');
      return
    }
    snowCv=document.createElement('canvas')
      snowCv.className='snow'
    screen.appendChild(snowCv)
    var ctx = snowCv.getContext('2d')
    function size() {
      var r = devicePixelRatio||1;
      snowCv.width=snowCv.clientWidth*r; snowCv.height=snowCv.clientHeight*r
      ctx.setTransform(r,0,0,r,0,0)
    }
    size()
    var W = snowCv.clientWidth, H=snowCv.clientHeight
      var chars=['*','.','+','·','*']
    for(var i=0;i<Math.round(W/9);i++) flakes.push({x:Math.random()*W,y:Math.random()*H,c:chars[i%chars.length],s:.3+Math.random()*.8,w:Math.random()*6})
    function frame() {
      if (!snowCv) return
      if (snowCv.clientWidth!=W){ size(); W=snowCv.clientWidth; H=snowCv.clientHeight }
      var col = getComputedStyle(root).getPropertyValue('--ph').trim()
      ctx.clearRect(0,0,W,H)
        ctx.fillStyle=col; ctx.shadowColor=col; ctx.shadowBlur=6
      ctx.font='18px VT323, monospace'
    for (var f of flakes){
        f.w+=.02; f.y+=f.s; f.x+=Math.sin(f.w)*.3
          if(f.y>H+10){ f.y=-10; f.x=Math.random()*W }
        ctx.fillText(f.c,f.x,f.y)
      }
      snowRaf=requestAnimationFrame(frame)
    }
    snowRaf=requestAnimationFrame(frame)
    print('snow: ON  (type SNOW again to make it stop)')
  }

  async function jingle() {
    var a=audio();
  if(!a){ print('no sound card detected.'); return }
    var N = {C:523.25,D:587.33,E:659.25,F:698.46,G:783.99}
    var song='E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2'.split(' ');
    var beat = .24;
    print('JINGLE.EXE  -  turn your volume up');
    var line=print('♪ ');
    for(var s of song){
      var f = N[s[0]], len=parseFloat(s.slice(1))*beat
      var t=a.currentTime+.02;
        tone(f,t,Math.max(len,.3)*1.1,'triangle',.16)
      tone(f*2,t,.25,'sine',.04)
    line.textContent+=s[0]+(len>=beat*2?'- ':' ')
      scroll()
      await new Promise(r=>setTimeout(r,len*1000))
    }
    print('♪ fin.')
  }

  var flying=false
  function santa(){
    print('ho ho ho!')
    if(flying) return
    flying=true
    var img=document.createElement('img')
    img.src='images/santa.gif'; img.alt=''; img.className='santa'
  img.style.top=(10+Math.random()*50)+'%'
    img.addEventListener('animationend',()=>{ img.remove(); flying=false })
      screen.appendChild(img)
    if(reduced) setTimeout(()=>{ img.remove(); flying=false },2500)
  }

  async function lights() {
    var n=Math.min(40, Math.floor((glass.clientWidth-40)/52));
    var cols=['r','g','y','b'];
    var sp=''
    for (var i=0;i<n;i++) sp+='<span>o</span>'
  var wire=html('<span class="dim">-</span>'+sp.split('</span>').join('</span><span class="dim">-</span>'), 'bulbs')
    var bs = wire.querySelectorAll('span:not(.dim)');
      var steps = reduced ? 1 : 40;
    for(var s=0;s<steps;s++){
      bs.forEach((b,j)=>{ b.className=cols[(j+s)%4]+((j+s)%3==0?' off':'') })
      await new Promise(r=>setTimeout(r,140))
    }
    bs.forEach((b,j)=>b.className=cols[j%4])
    print('LIGHTS.EXE: cue complete. *chef\'s kiss*')
  }

  async function bar(label,ms) {
  var d = print('')
    for(var i=0;i<=20;i++){
      d.textContent=label+' ['+'#'.repeat(i)+'.'.repeat(20-i)+'] '+(i*5)+'%'
        scroll()
      await new Promise(r=>setTimeout(r,ms/20))
    }
  }

  var targets={home:'index.html', av:'av.html', computing:'computing.html', music:'music.html', vault:'vault.html',
    youtube:'https://www.youtube.com/@Josh-Makes-Music', tiktok:'https://www.tiktok.com/@joshuacovert1'}

  var cmds = {
    help(){
      var rows = [
        ['help','this list'], ['dir','list files (or LS)'], ['cd','change folder (CD .. to go back)'],
      ['type','read a file (or CAT)'], ['cls','clear the screen'], ['open','open a page: '+Object.keys(targets).join(', ')],
        ['vault','enter THE VAULT'], ['np','what i\'m listening to right now'], ['sysinfo','computer specs'],
          ['color','green, amber, or white'], ['ver','version info'], ['mem','memory check'],
        ['date','today'], ['echo','says stuff back'], ['history','what you typed'], ['reboot','turn it off and on again'], ['exit','back to the site']
      ]
      var h='JoshDOS commands (caps don\'t matter, you can click them too):\n\n'
      rows.forEach(r=>{ h+='  '+k(r[0],r[0].toUpperCase())+' '.repeat(10-r[0].length)+esc(r[1])+'\n' })
      if (season){
          h+='\n  ~ seasonal (in C:\\XMAS) ~\n  '+['snow','jingle','santa','lights'].map(x=>k(x,x.toUpperCase())).join('  ')+'\n'
      }
        h+='\nthere are more commands than this. i\'m not telling.'
      html(h)
      },
    dir(arg){
      var all=/\/a/i.test(arg);
      var n=here()
      var lines = ' Volume in drive C is JOSH\n Directory of '+path()+'\n\n';
      var files=0,dirs=0,bytes=0
      if(cwd.length){ lines+=k('cd ..','..')+'           &lt;DIR&gt;\n'; dirs++ }
      Object.keys(n).forEach(name=>{
      var x=n[name];
        if(x.hidden && !all) return
        if(isDir(x)){
          lines+=k('cd '+name,name)+' '.repeat(Math.max(1,13-name.length))+'&lt;DIR&gt;\n'; dirs++
        } else {
          var bits = name.split('.'), sz=fakeSize(name,x);
          var cmd = x.run ? x.run : 'type '+name
          lines+=k(cmd, bits[0].padEnd(8)+' '+(bits[1]||'').padEnd(3))+String(sz).padStart(10)+'  12-07-26'+(x.hidden?'  <span class="dim">(hidden)</span>':'')+'\n'
          files++; bytes+=sz
        }
      })
      lines+='\n'+String(files).padStart(6)+' file(s) '+String(bytes).padStart(10)+' bytes\n'+String(dirs).padStart(6)+' dir(s)  '+'   9437184 bytes free'
      html(lines)
    },
    cd(arg){
      if(!arg){ print(path()); return }
        var r = resolve(arg);
      if(!isDir(r.n)){ print('Invalid directory'); return }
      cwd=r.parts
      if(cwd[0]=='VAULT' && cwd.length==1) print('THE VAULT is read-only from here. TYPE a file to open it.', 'dim')
      if(cwd[0]=='XMAS' && cwd.length==1) print('run a program by typing its name. like SNOW.', 'dim')
    },
      async type(arg){
      if (!arg){ print('Required parameter missing'); return }
      var r=resolve(arg), n=r.n
    if(!n){ print('File not found - '+arg.toUpperCase()); return }
      if (isDir(n)){ print('Access denied - that\'s a folder. try CD '+arg.toUpperCase()); return }
      if (n.run){
        print('MZ\u0090\u0003\u0004\u00ff\u00ff\u00b8@\u000e\u001f\u00ba\u000e\u00b4\t\u00cd!\u00b8\u0001L\u00cd!This program cannot be run in DOS mode.');
        print('...lol jk. that\'s a program. just type '+n.run.toUpperCase()+' to run it.','dim')
        return
      }
      if(n.go){
        print('that one\'s too big to read in here.');
        print('opening it in THE VAULT instead...')
        await w(900)
        location.href=n.go
        return
      }
      print('loading...','dim')
    try{
        var t=await readFile(n)
        out.lastChild.remove()
        print(t);
      }catch(e){
        out.lastChild.remove()
        print('Error reading drive C:\nAbort, Retry, Fail? F\n(couldn\'t load that one. it lives on the actual site, try OPEN '+(n.now?'HOME':(n.src||'').replace('.html','').toUpperCase())+')')
      }
    },
      cls(){ out.innerHTML='' },
      open(arg){
      var t=targets[(arg||'').toLowerCase()];
      if(!t){ html('open what? '+Object.keys(targets).map(x=>k('open '+x,x)).join(', ')); return }
    if(/^https?:/.test(t)){ window.open(t,'_blank','noopener'); print('opened in a new tab.'); return }
      print('loading '+t+'...')
      setTimeout(()=>location.href=t, 500)
    },
    async vault(){
      print('C:\\VAULT> requesting access...')
      await w(500)
      await bar('decrypting',1200)
      print('ACCESS GRANTED.','inv')
      await w(700)
      location.href='vault.html'
    },
    async np(){
      print('dialing last.fm... (28.8k baud, please hold)','dim');
      try{
        var r = await fetch('https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&limit=1&format=json&user='+encodeURIComponent(LASTFM_USER)+'&api_key='+encodeURIComponent(LASTFM_KEY))
        var d=await r.json();
          var t=d&&d.recenttracks&&d.recenttracks.track&&d.recenttracks.track[0]
        if(!t) throw 0
        var live=t['@attr']&&t['@attr'].nowplaying=='true'
        print((live?'♪ NOW PLAYING':'♪ LAST PLAYED'+(t.date?' ('+ago(t.date.uts)+')':'')))
        html('  '+'<a href="'+esc(t.url)+'" target="_blank" rel="noopener">'+esc(t.name)+'</a>\n  '+esc(t.artist['#text']||t.artist.name||''))
      }catch(e){ print('NO CARRIER\n(the server isn\'t responding right now. sorry fam!)') }
    },
    sysinfo(){
      var pcs = [
        ['missouri-pc','desk', 'custom build', 'AMD Ryzen 5 5600', 'Intel Arc B580 (12GB)', '32GB', '2026', 'daily driver', 'built w/ Joel, out of boredom'],
        ['og-build','desk','custom ATX build','AMD Ryzen 5 5500 (was a 5600)','AMD Radeon RX 6650 XT','8GB (was 16)','2023','disassembled','the OG!!! my first build'],
        ['dashboard', 'aio', 'Lenovo IdeaCentre AIO', 'AMD E2-9010', 'integrated', '8GB', '???', 'weather duty', 'Debian 13 + Home Assistant'],
        ['trash-pc','desk','Tandy 2500XL','Intel 286','yes (barely)','8MB','1991','boots DOS + Windows 3.1','found it in a literal trash pile'],
        ['macbook','lap','MacBook Pro','Apple M5','Apple M5','16GB','2026','beloved','the good one'],
        ['old-macbook','lap','MacBook Pro 13"','Intel (Haswell)','Intel Iris','???','2014','retired','still turns on tho'],
        ['ally', 'hand', 'ROG Ally', 'AMD Z1 Extreme', 'integrated (RDNA 3)', '16GB', '2023', 'gaming', 'not pictured on the site lol'],
        ['nas','desk','Dell Inspiron (repurposed)','???','???','???','???','NAS duty','holds my files. probably'],
        ['chromebook','lap','Lenovo Chromebook','???','???','???','???','souvenir','from serving my time in a public high school']
      ]
      var last=parseInt(ls_('jdos-pc'))
      var n=Math.floor(Math.random()*pcs.length)
      if(n===last) n=(n+1+Math.floor(Math.random()*(pcs.length-1)))%pcs.length
      ls_('jdos-pc', n)
      var pc=pcs[n]
      var arts = {
        desk:['  .--------------.  ','  | C:\\>_        |  ','  |              |  ','  |              |  ',"  '--------------'  ",'     __|____|__     ','    [__________]    ','                    ','                    '],
        aio:['  .--------------.  ','  |  72°F  sunny |  ','  |  ~~~~~~~~~~  |  ','  |              |  ',"  '------()------'  ",'        |  |        ','     ___|__|___     ','                    ','                    '],
        lap:['                    ','    .----------.    ','    | C:\\>_    |    ','    |          |    ',"    '----------'    ",'   /____________\\   ','  /______________\\  ','                    ','                    '],
        hand:['                    ','    .----------.    ',' (o)|  ______  |[x] ',' (+)| |      | |[y] ','    | |______| |    ',"    '----------'    ",'                    ','                    ','                    ']
      }
      var info = [
        'josh@'+pc[0],
        '-'.repeat(5+pc[0].length),
        'Model: '+pc[2],
        'CPU: '+pc[3],
        'GPU: '+pc[4],
        'RAM: '+pc[5],
        'Year: '+pc[6],
        'Status: '+pc[7],
        'Notes: '+pc[8]
      ]
      var art=arts[pc[1]]
      if(glass.clientWidth<640) print(info.join('\n'))
      else print(art.map((a,i)=>a+'  '+(info[i]||'')).join('\n'));
    },
    color(arg){
      var map={green:'green','0a':'green','02':'green',amber:'amber','0e':'amber','06':'amber',white:'white','07':'white','0f':'white'}
      var c=map[(arg||'').toLowerCase()];
      if (!c){ html('current color: '+root.dataset.ph+'\ntry '+['green','amber','white'].map(x=>k('color '+x,x.toUpperCase())).join(', ')); return }
    root.dataset.ph=c; ls_('jdos-color',c)
      print('phosphor set to '+c+'.');
      },
  ver(){ print('JoshDOS v1.0\n(c) 2026 Josh Parker. some rights reserved. most of them actually.') },
  mem(){ print('computer memory: plenty.\nmy memory: questionable.') },
    date(){ print('Current date is '+new Date().toLocaleDateString(undefined,{weekday:'short',year:'numeric',month:'2-digit',day:'2-digit'})) },
    time(){ print('Current time is '+new Date().toLocaleTimeString()) },
    echo(arg,raw){ print(raw.replace(/^\s*echo\s?/i,'') || 'ECHO is on.') },
    whoami(){ print('guest\n(josh is the admin. you are not josh. unless you are, in which case hi me)') },
    history(){ print(hist.map((h,i)=>String(i+1).padStart(3)+'  '+h).join('\n') || '(nothing yet)') },
      async reboot(){ await boot(false) },
    exit(){ print('bye! thanks for stopping by.'); setTimeout(()=>location.href='index.html',600) },

    snow(){ snowToggle() },
    jingle(){ return jingle() },
    santa(){ santa() },
    lights(){ return lights() },

    sudo(){ print('guest is not in the sudoers file. This incident will be reported.\n(to josh. he will laugh.)') },
    async format(arg){
      if (!/^c:?$/i.test((arg||'').trim())){ print('Required parameter missing. (FORMAT C: is the fun one.)'); return }
      print('WARNING, ALL DATA ON NON-REMOVABLE DISK\nDRIVE C: WILL BE LOST!\nProceed with Format (Y/N)?');
      ask=async function(a){
        if (a[0]!='y'){ print('smart choice.'); return }
          busyOn()
        await bar('formatting C:',2500)
        await new Promise(r=>setTimeout(r,500))
        print('...just kidding. i like my files where they are.')
        busyOff()
      }
    },
    del(){ print('nice try.') },
    xyzzy(){ print('Nothing happens.') },
    hello(){ print('hey! type HELP if you\'re lost.') },
    josh(){ print('that\'s me! hi!') },
    ping(){ print('PONG') },
      merry(){ print('merry christmas to you too!'); santa() }
  }
  var alias={ls:'dir',cat:'type',clear:'cls','?':'help',goto:'open',start:'open',nowplaying:'np',neofetch:'sysinfo',
    rm:'del',deltree:'del',erase:'del',hi:'hello',hey:'hello',jai:'josh',restart:'reboot',quit:'exit',logout:'exit',lightshow:'lights'}

  function busyOn(){ busy=true; screen.classList.add('busy') }
  function busyOff() { busy=false; skip=false; screen.classList.remove('busy'); inp.value=''; typed.textContent=''; setPrompt(); scroll() }

  async function submit(v) {
    print(path()+'>'+v);
    if(ask){ var f=ask; ask=null; await f(v.trim().toLowerCase()); return }
    v=v.trim()
      if(!v) return
    hist.push(v); hi=hist.length
    var m=v.match(/^cd(\.\.|\\|\/)(.*)$/i)
    if(m) v='cd '+m[1]+m[2]
      var parts=v.split(/\s+/)
      var c = parts[0].toLowerCase();
    var arg = parts.slice(1).join(' ');
    if (!cmds[c] && !alias[c]) c=c.replace(/\.(exe|com|bat)$/,'')
    c=alias[c]||c
    var f = cmds[c]
    if(!f || !cmds.hasOwnProperty(c)){ beep(); print('Bad command or file name'); return }
    busyOn()
    try{ await f(arg,v) } catch(e){ print('General failure reading drive C:') }
    busyOff()
  }

  async function boot(fast) {
    busyOn()
    out.innerHTML=''; cwd=[]
      inp.focus({preventScroll:true})
    if(!fast){
      var steps = ['warming up the CRT','mounting C:\\BUILDS','mounting C:\\AV','mounting C:\\VAULT','tuning guitar ........ close enough','checking for snacks .. none found'];
      if (season) steps.splice(4,0,'untangling christmas lights')
      for(var st of steps){ await w(160+Math.random()*220); print('[ ok ] '+st) }
      await w(350); print('')
      print('Starting JoshDOS...');
      await w(700); print('')
  }
    print('JoshDOS v1.0')
    html('Type '+k('help','HELP')+' for commands, or just poke around. Try '+k('dir','DIR')+'.')
    if(season) html('<span class="dim">seasonal programs installed in C:\\XMAS. try typing </span>'+k('snow','SNOW'))
  print('');
    ss_('jdos-booted','1')
    busyOff()
    inp.focus({preventScroll:true})
  }

  var kc=['arrowup','arrowup','arrowdown','arrowdown','arrowleft','arrowright','arrowleft','arrowright','b','a'], ki=0

  inp.addEventListener('input',function(){
    if(busy && !ask){ inp.value=''; return }
    typed.textContent=inp.value
    scroll()
  })

  inp.addEventListener('keydown',function(e){
    var key = (e.key||'').toLowerCase();
    ki = key==kc[ki] ? ki+1 : (key==kc[0]?1:0)
    if (ki==kc.length){
      ki=0
      if(!busy){
        e.preventDefault()
        inp.value=''; typed.textContent=''
        print(path()+'>↑↑↓↓←→←→BA')
      print('+30 LIVES. also, free light show:');
        busyOn(); lights().then(busyOff)
        return
        }
    }
    if(busy){ skip=true; if(e.key!='Enter') return }
    if(e.key=='Enter'){
      e.preventDefault()
      if(busy) return
        var v = inp.value
      inp.value=''; typed.textContent=''
      submit(v)
    } else if(e.key=='ArrowUp'){
      e.preventDefault()
      if (hi>0){ hi--; inp.value=hist[hi]; typed.textContent=inp.value }
    } else if (e.key=='ArrowDown'){
      e.preventDefault()
      if(hi<hist.length){ hi++; inp.value=hist[hi]||''; typed.textContent=inp.value }
    } else if(e.key=='Tab'){
      e.preventDefault()
      complete()
    } else if(e.ctrlKey && key=='l'){
        e.preventDefault(); out.innerHTML=''
    } else if (e.ctrlKey && key=='c'){
      e.preventDefault()
      print(path()+'>'+inp.value+'^C')
      inp.value=''; typed.textContent=''; ask=null
    }
  })

  function complete() {
    var v=inp.value, parts=v.split(' ')
    var last = parts[parts.length-1].toUpperCase()
    var pool = parts.length==1
      ? 'help dir ls cd type cat cls clear open vault np sysinfo color ver mem date time echo whoami history reboot exit snow jingle santa lights'.toUpperCase().split(' ')
      : Object.keys(here()).filter(n=>!here()[n].hidden)
    var hits=pool.filter(x=>x.indexOf(last)==0);
      if(!last && parts.length==1) return
    if(hits.length==1){
      parts[parts.length-1] = parts.length==1 ? hits[0].toLowerCase() : hits[0]
    inp.value=parts.join(' ')+(parts.length==1?' ':'')
      typed.textContent=inp.value
    } else if(hits.length>1){
      print(path()+'>'+v);
      print(hits.join('   '));
    }
  }

  out.addEventListener('click',function(e){
    var t=e.target.closest('[data-cmd]')
    if (t && !busy){
      inp.value=''; typed.textContent=''
      submit(t.dataset.cmd)
    }
  })
  screen.addEventListener('click',function(e){
    if (busy && !ask) skip=true
    if(e.target.closest('a')) return
    if(!window.getSelection || !String(window.getSelection())) inp.focus({preventScroll:true})
  })
  document.addEventListener('keydown',function(e){
    if (busy && !ask) skip=true
    if (document.activeElement!==inp && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length==1){ inp.focus({preventScroll:true}) }
  })

  setPrompt()
  console.log('jdos ok')

  boot(!!ss_('jdos-booted'))
})()
