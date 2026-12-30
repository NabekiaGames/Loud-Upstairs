let shell=null, BS=4;
const layerCanvas=()=>mk(V.bw*V.k*BS,V.vh*V.k*BS), layerCtx=q=>{ const c=q.getContext('2d'); c.scale(V.k*BS,V.k*BS); c.translate(-V.bx,-V.y); return c; };
function bakeShell(){ BS=V.bw*V.vh>2.2e6?2:V.bw*V.vh>1.2e6?3:4; const q=layerCanvas(), c=layerCtx(q); skyline(c,V.bx,V.bx+V.bw+2,V.y,V.y+V.vh+2); facade(c); floor(c); wallBase(c); windowBack(c); shell={q,k:V.k,bw:V.bw,vh:V.vh,y:V.y}; }
function bake(st){ if(!shell||shell.bw!==V.bw||shell.vh!==V.vh||shell.y!==V.y) bakeShell(); const big=layerCanvas(); big.getContext('2d').drawImage(shell.q,0,0); const c=layerCtx(big);
  leftArt(c,st); rightArt(c,st); decals(c,st); CANS.forEach(q=>can(c,q)); bg=LU.pxGrid.shrink(big,BS,V.bw*V.k,V.vh*V.k,(x,y)=>{ const X0=x*2+V.bx-640, Y0=y*2+V.y; return Y0<Math.abs(X0)*.5-4||Math.abs(X0)>548; }); }
