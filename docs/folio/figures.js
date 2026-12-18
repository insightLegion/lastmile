// Optional factories keyed by scene key. Keep empty for a text reading.
const figuresByKey = Object.create(null)
// Figures of the LastMile folio. The pane mechanics follow examples/panes.js of the create-folio skill.
// cover: the 16 hubs of data/india_hubs.txt, with the nearest neighbour route, the minimum spanning tree
//        and the optimal tour. Edges and lengths come from `./lastmile data/india_hubs.txt --start Nagpur`.
// kruskal: the five-vertex example of Section 3.3, with the traces of Sections 3.4 and 3.5.
;(()=>{
  const {max}=Math
  const SVG='http://www.w3.org/2000/svg'

  // ───────────── Prelude: three panes beside the abstract. Scroll, swipe, use the arrow keys or the dots.
  figuresByKey.cover=(section,reduce)=>{
    const plate=section.querySelector('.plate'),story=section.querySelector('.story'),panes=[...story.children]
    plate.classList.add('panes')
    section.querySelector('.engraving').remove();section.querySelector('.output').remove()
    panes.forEach(pane=>{
      pane.querySelector('b').remove()
      const title=document.createElement('h2'),em=pane.querySelector('em')
      title.append(...em.childNodes);em.remove()
      pane.prepend(title)
    })

    // name, latitude, longitude (as in the data file), then where the label goes: anchor, dx, dy
    const hubs=[
      ['Delhi',28.61,77.21,'start',6,-5],['Mumbai',19.08,72.88,'end',-7,2],['Kolkata',22.57,88.36,'start',8,7],
      ['Chennai',13.08,80.27,'start',7,4],['Bengaluru',12.97,77.59,'start',6,15],['Hyderabad',17.39,78.49,'start',8,13],
      ['Ahmedabad',23.02,72.57,'end',-7,4],['Pune',18.52,73.86,'end',-6,14],['Jaipur',26.91,75.79,'end',-7,4],
      ['Lucknow',26.85,80.95,'start',6,-5],['Bhopal',23.26,77.41,'start',8,5],['Nagpur',21.15,79.09,'end',-9,5],
      ['Patna',25.59,85.14,'middle',0,-8],['Guwahati',26.14,91.74,'end',5,-8],['Bhubaneswar',20.30,85.82,'start',7,12],
      ['Kochi',9.93,76.27,'end',-7,5]]
    // Plain projection: one degree of latitude is 14 units, and longitude is scaled by cos 20°. No borders.
    const at=Object.fromEntries(hubs.map(([name,lat,lon])=>[name,[64+(lon-72.57)*13.156,22+(28.61-lat)*14]]))
    const xy=name=>at[name].map(v=>v.toFixed(1)).join(' ')
    const tree=[['Mumbai','Pune'],['Delhi','Jaipur'],['Chennai','Bengaluru'],['Bhopal','Nagpur'],['Kolkata','Bhubaneswar'],
      ['Bengaluru','Kochi'],['Delhi','Lucknow'],['Hyderabad','Nagpur'],['Jaipur','Bhopal'],['Mumbai','Ahmedabad'],
      ['Lucknow','Patna'],['Kolkata','Patna'],['Ahmedabad','Bhopal'],['Bengaluru','Hyderabad'],['Kolkata','Guwahati']]
    const nearest=['Nagpur','Bhopal','Jaipur','Delhi','Lucknow','Patna','Kolkata','Bhubaneswar','Hyderabad','Bengaluru',
      'Chennai','Kochi','Pune','Mumbai','Ahmedabad','Guwahati']
    const optimal=['Nagpur','Bhubaneswar','Kolkata','Guwahati','Patna','Lucknow','Delhi','Jaipur','Bhopal','Ahmedabad',
      'Mumbai','Pune','Kochi','Bengaluru','Chennai','Hyderabad']
    const loop=route=>'M'+route.map(xy).join('L')+'Z'
    // The three lengths in km, drawn to one scale: 236 units for the longest.
    const lengths=[['tree','Minimum spanning tree','5,815.8 km',5815.8],['best','Optimal tour','7,429.8 km',7429.8],
      ['near','Nearest neighbour route','9,760.3 km',9760.3]]
    const art=document.createElementNS(SVG,'svg')
    art.setAttribute('role','img')
    art.classList.add('engraved','hubmap')
    art.innerHTML=`
      <path class="nn" d="${loop(nearest)}"/>
      <path class="mst" d="${tree.map(([a,b])=>'M'+xy(a)+'L'+xy(b)).join('')}"/>
      <path class="opt" pathLength="1" d="${loop(optimal)}"/>
      ${hubs.map(([name,,,anchor,dx,dy])=>{const [x,y]=at[name],depot=name==='Nagpur'
        return `<g class="hub${depot?' depot':''}${['Nagpur','Delhi','Mumbai','Kolkata','Chennai','Guwahati'].includes(name)?' major':''}">
          <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${depot?4.6:2.9}"/>
          <text x="${(x+dx).toFixed(1)}" y="${(y+dy).toFixed(1)}" text-anchor="${anchor}">${name}</text></g>`}).join('')}
      <g class="ruler">${lengths.map(([id,label,value,km])=>{const w=(236*km/9760.3).toFixed(1)
        return `<g class="row ${id}"><text class="what" x="384" y="-9">${label}</text>
          <path d="M384 0h${w}M384 -4v8M${384+ +w} -4v8"/><text class="km" x="384" y="21">${value}</text>${
          id==='near'?'<text class="more" x="620" y="21" text-anchor="end">31.4% above the optimum</text>':''}</g>`}).join('')}
      </g>`
    story.append(art)
    const descriptions=[
      'Map of the 16 hubs. The nearest neighbour route from Nagpur is 9,760.3 km. Its last two legs go from Ahmedabad to Guwahati and from Guwahati to Nagpur.',
      'The minimum spanning tree connects the 16 hubs with 15 edges and a total of 5,815.8 km.',
      'The optimal tour from Nagpur is 7,429.8 km. The minimum spanning tree is 5,815.8 km. The nearest neighbour route is 9,760.3 km, which is 31.4% above the optimum.'
    ]
    const dots=document.createElement('div');dots.className='dots'
    const stops=[0,.45,1]
    stops.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',`Part ${i+1} of 3`);b.onclick=()=>setCover(p);dots.append(b)})
    story.after(dots)
    const style=document.createElement('style')
    style.textContent=`
      .plate.panes{display:flex;flex-direction:column;justify-content:center}
      .plate.panes figcaption{display:block;padding:0}
      .plate.panes .story{overflow:hidden}
      .plate.panes .story>div{transform:translateX(0);transition:transform .55s cubic-bezier(.2,.8,.2,1),opacity .4s,visibility 0s .55s}
      .plate.panes .story>.on{transition:transform .55s cubic-bezier(.2,.8,.2,1),opacity .4s,visibility 0s}
      .plate.panes .story>.before{transform:translateX(-22%)}.plate.panes .story>.after{transform:translateX(22%)}
      .scene .plate.panes h2{font-size:clamp(22px,min(2.4vw,4.4vh),42px);margin:0;max-width:none;text-align:left;align-self:start}
      .plate.panes .story{--height:clamp(185px,min(23vw,37vh),410px);--slide:.75s cubic-bezier(.22,.72,.22,1)}
      .plate.panes .story>div{display:grid;grid-template-rows:var(--heading,auto) var(--height) auto;align-content:start}
      .plate.panes .story p{grid-row:3}
      .plate.panes .engraved{grid-area:1/1;align-self:start;width:100%;height:var(--height);margin-top:var(--heading);box-sizing:border-box;padding:1.6vh 0;pointer-events:none}
      .hubmap{font-family:var(--sans);overflow:visible}
      .hubmap path{fill:none;stroke-linejoin:round;stroke-linecap:round}
      .hubmap .nn{stroke:#17160f;stroke-width:1.15;opacity:.78}
      .hubmap .mst{stroke:var(--ink);stroke-width:1.5;opacity:0}
      .hubmap .opt{stroke:var(--rubric);stroke-width:2;opacity:0;stroke-dasharray:1;stroke-dashoffset:1}
      .hubmap .hub circle{fill:var(--ink);stroke:var(--paper);stroke-width:1.2}
      .hubmap .hub text{font-size:10.5px;fill:#4a463d;paint-order:stroke;stroke:var(--paper);stroke-width:3px;stroke-linejoin:round}
      .hubmap .depot circle{fill:var(--rubric)}.hubmap .depot text{fill:var(--rubric);font-weight:600}
      .hubmap .ruler path{stroke:currentColor;stroke-width:1.2}
      .hubmap .ruler .what{font-size:12px;fill:var(--muted)}
      .hubmap .ruler .km{font:17px KaTeX_Main,serif;fill:currentColor}
      .hubmap .ruler .more{font-size:12px;fill:var(--rubric);opacity:0}
      .hubmap .row{color:var(--ink);opacity:0}
      .hubmap .row.near{opacity:1;transform:translateY(150px)}
      .hubmap .row.tree{transform:translateY(118px)}.hubmap .row.best{transform:translateY(150px)}
      .hubmap[data-step="1"] .nn,.hubmap[data-step="2"] .nn{opacity:0}
      .hubmap[data-step="1"] .mst{opacity:1}.hubmap[data-step="2"] .mst{opacity:.3}
      .hubmap[data-step="2"] .opt{opacity:1;stroke-dashoffset:0}
      .hubmap[data-step="1"] .row.tree{opacity:1}.hubmap[data-step="1"] .row.near{color:#8a8375;transform:translateY(186px)}
      .hubmap[data-step="2"] .row{opacity:1}.hubmap[data-step="2"] .row.best{color:var(--rubric)}
      .hubmap[data-step="2"] .row.tree{transform:translateY(84px)}.hubmap[data-step="2"] .row.near{transform:translateY(216px)}
      .hubmap[data-step="2"] .ruler .more{opacity:1}
      @media (prefers-reduced-motion:no-preference){
        .hubmap .nn,.hubmap .mst,.hubmap .ruler .more{transition:opacity .4s}
        .hubmap .row{transition:transform var(--slide),opacity .4s,color .4s}
        .hubmap .opt{transition:opacity .2s,stroke-dashoffset 0s .2s}
        .hubmap[data-step="2"] .opt{transition:opacity .2s,stroke-dashoffset 1.3s cubic-bezier(.45,0,.2,1) .15s}
      }
      .scene .plate.panes .story p{font-size:clamp(15px,min(1.2vw,2.1vh),21px);line-height:1.48}
      .plate.panes .dots{display:flex;gap:2px;margin:1.1em 0 .5em -8px}
      .plate.panes .dots button{padding:8px;line-height:0}
      .plate.panes .dots button:before{content:'';display:block;width:7px;height:7px;border-radius:50%;background:#cdbfa9;transition:background .3s}
      .plate.panes .dots .on:before{background:var(--rubric)}
      @media (max-width:900px){.plate.panes{justify-content:flex-start}.plate.panes .story{--height:min(54vw,24.5svh)}.scene .plate.panes h2{font-size:21px}.plate.panes .dots{margin:.4em 0 .2em -8px}
        .cover .titlepage h1{font-size:20px}.cover .abstract p{max-height:19svh}.scene .plate.panes .story p{font-size:13.5px;line-height:1.38}
        .hubmap .ruler{display:none}.hubmap .hub text{display:none;font-size:15px}.hubmap .hub.major text{display:block}}
      @media (max-width:900px) and (max-height:740px){
        .plate.panes .story{--height:19svh}
        .plate.panes .dots{margin-top:0}
        .scene .plate.panes .story p{font-size:13px;line-height:1.35}
      }
      @media (prefers-reduced-motion:reduce){.plate.panes .story>div,.plate.panes .story>.on{transition:none}}`
    section.append(style)
    // On a narrow screen the map alone fills the figure. The caption gives the three lengths.
    const narrow=matchMedia('(max-width:900px)')
    const frame=()=>art.setAttribute('viewBox',narrow.matches?'-8 0 356 306':'0 0 640 306')
    narrow.addEventListener('change',frame);frame()
    const headings=panes.map(p=>p.querySelector('h2'))
    const sizeHeading=()=>story.style.setProperty('--heading',max(...headings.map(h=>h.offsetHeight))+'px')
    const observer=new ResizeObserver(sizeHeading)
    headings.forEach(h=>observer.observe(h))
    let now=-1
    const turn=by=>{const to=Math.max(0,Math.min(2,now+by));if(to!==now)setCover(stops[to])}
    // Sideways swipes, on a touch screen or a trackpad, turn one pane at a time.
    let down=null,calm=0
    plate.style.touchAction='pan-y'
    plate.addEventListener('touchstart',e=>{down=[e.touches[0].clientX,e.touches[0].clientY]},{passive:true})
    plate.addEventListener('touchend',e=>{
      if(!down)return
      const x=e.changedTouches[0].clientX-down[0],y=e.changedTouches[0].clientY-down[1];down=null
      if(Math.abs(x)>40&&Math.abs(x)>1.5*Math.abs(y)){e.stopPropagation();turn(x<0?1:-1)}
    },{passive:true})
    plate.addEventListener('wheel',e=>{
      if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return
      e.preventDefault();e.stopPropagation()
      const t=performance.now(),fresh=t-calm>180;calm=t
      if(fresh)turn(e.deltaX>0?1:-1)
    },{passive:false})
    return {paint(t,p){
      const i=p<.2?0:p<.62?1:2;if(i===now)return
      now=i
      art.dataset.step=i
      art.setAttribute('aria-label',descriptions[i])
      panes.forEach((el,k)=>{el.classList.toggle('before',k<i);el.classList.toggle('after',k>i)})
      ;[...dots.children].forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-current',k===i)})
    }}
  }

  // ───────────── Prim and Kruskal on the example graph: the same four edges, found in a different order.
  figuresByKey.kruskal=(section,reduce)=>{
    const figure=section.querySelector('.figure')
    const P={A:[0,70],B:[110,10],C:[110,130],D:[240,10],E:[240,130]}
    // edge, weight, and where its weight is printed relative to the middle of the edge
    const edges=[['A','B',4,-9,-6],['A','C',2,-9,13],['B','C',1,-10,4],['B','D',5,0,-8],['C','D',8,-11,-3],['C','E',10,0,15],['D','E',2,11,4]]
    const order={prim:['AC','BC','BD','DE'],kruskal:['BC','AC','DE','BD']}   // Sections 3.4 and 3.5 of the paper
    const graph=(id,x0,title)=>`<g class="${id}" transform="translate(${x0} 44)">
      <text class="head" x="0" y="-22">${title}</text>
      ${edges.map(([a,b,w,dx,dy])=>{const [x1,y1]=P[a],[x2,y2]=P[b]
        return `<g class="edge" data-edge="${a+b}"><path d="M${x1} ${y1}L${x2} ${y2}"/><text x="${(x1+x2)/2+dx}" y="${(y1+y2)/2+dy+4}" text-anchor="middle">${w}</text></g>`}).join('')}
      ${Object.entries(P).map(([k,[x,y]])=>`<circle cx="${x}" cy="${y}" r="3.2"/><text class="name" x="${x+(x?x>200?9:0:-9)}" y="${y+(x&&x<200?(y<70?-9:17):4)}" text-anchor="${x?x>200?'start':'middle':'end'}">${k}</text>`).join('')}
    </g>`
    const plate=document.createElement('figure');plate.className='twotrees'
    plate.innerHTML=`<svg viewBox="0 0 640 200" role="img">${graph('prim',34,'Prim, from A')}${graph('kruskal',356,'Kruskal')}</svg>
      <div class="pick" role="group" aria-label="Edges in the tree"><span>Edges in the tree</span>${[0,1,2,3,4].map(k=>`<button type="button">${k}</button>`).join('')}</div>
      <figcaption></figcaption>`
    figure.querySelector('canvas').style.display='none';figure.append(plate)
    const style=document.createElement('style')
    style.textContent=`
      .twotrees{margin:.7em 0 .1em;max-width:600px}
      .twotrees svg{display:block;width:100%;height:auto;overflow:visible;font-family:var(--sans)}
      .twotrees .edge path{stroke:#17160f38;stroke-width:1;fill:none;transition:stroke .25s,stroke-width .25s}
      .twotrees .edge text{font-size:12.5px;fill:#8a8375;paint-order:stroke;stroke:var(--paper);stroke-width:4px;transition:fill .25s}
      .twotrees .edge.in path{stroke:var(--ink);stroke-width:1.7}.twotrees .edge.in text{fill:var(--ink)}
      .twotrees .edge.new path{stroke:var(--rubric);stroke-width:2.2}.twotrees .edge.new text{fill:var(--rubric)}
      .twotrees circle{fill:var(--ink);stroke:var(--paper);stroke-width:1.5}
      .twotrees .name{font:italic 15px KaTeX_Main,serif;fill:var(--ink)}
      .twotrees .head{font-size:12.5px;fill:var(--muted)}
      .twotrees .pick{display:flex;justify-content:center;align-items:baseline;gap:.2em;margin:.3em 0 .35em;font:13px/1.2 var(--sans);color:var(--muted)}
      .twotrees .pick span{margin-right:.7em}
      .twotrees .pick button{padding:.2em .55em;color:var(--muted);border-bottom:1px solid transparent;font:inherit;font-variant-numeric:tabular-nums;transition:color .2s,border-color .2s}
      .twotrees .pick button:hover{color:var(--ink)}.twotrees .pick .now{color:var(--ink);border-color:var(--rubric)}
      .twotrees figcaption{display:block;padding:0;font-size:.88em;line-height:1.45;color:#4a463d;text-align:center;min-height:2.9em}
      @media (max-width:900px){.twotrees .edge text{font-size:19px}.twotrees .name{font-size:22px}.twotrees .head{font-size:18px}}
      @media (prefers-reduced-motion:reduce){.twotrees .edge path,.twotrees .edge text{transition:none}}`
    section.append(style)
    const says=[
      'No edge yet. Prim starts at A. Kruskal starts with one set for each vertex.',
      'Prim adds A–C (2), the cheapest edge that leaves A. Kruskal adds B–C (1), the cheapest edge of the graph.',
      'Prim adds C–B (1). Kruskal adds A–C (2). Both have the same tree, of weight 3.',
      'Prim adds B–D (5) and has one tree of weight 8. Kruskal adds D–E (2) and has two trees of total weight 5.',
      'Prim adds D–E (2). Kruskal rejects A–B (4) and adds B–D (5). Both trees have weight 10 and the same four edges.'
    ]
    const svg=plate.querySelector('svg'),buttons=plate.querySelectorAll('button'),caption=plate.querySelector('figcaption')
    const choose=k=>{
      for(const [id,list] of Object.entries(order))for(const g of plate.querySelectorAll('.'+id+' .edge')){
        const i=list.indexOf(g.dataset.edge)
        g.classList.toggle('in',i>=0&&i<k);g.classList.toggle('new',i===k-1)
      }
      buttons.forEach((b,i)=>{b.classList.toggle('now',i===k);b.setAttribute('aria-pressed',i===k)})
      caption.textContent=says[k]
      svg.setAttribute('aria-label','The example graph two times, with '+k+' of 4 tree edges. '+says[k])
    }
    buttons.forEach((b,k)=>b.onclick=()=>choose(k));choose(3)
    return {}
  }
})()
