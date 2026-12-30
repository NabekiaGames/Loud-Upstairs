// One square of the picture is two units of the room and a whole number of screen dots
function resize(w,h,dpr){ w=Math.max(1,w); h=Math.max(1,h); dpr=dpr||1; const W=Math.round(w*dpr), H=Math.round(h*dpr), n=Math.max(1,Math.round(Math.min(h/720,w/640)*dpr*2)), s=n/2/dpr;
  if(out.width!==W) out.width=W; if(out.height!==H) out.height=H; if(out.style){ out.style.width=w+'px'; out.style.height=h+'px'; }
  Object.assign(V,{w,h,dpr,s,n,k:.5,vw:Math.ceil(W/n)*2,vh:Math.ceil(H/n)*2}); cv.width=V.vw/2; cv.height=V.vh/2; V.y=Math.round(Math.min(0,366-(62+(h-176)/2)/s)/2)*2; snap(); V.bw=Math.ceil(Math.max(V.vw,1300)/2)*2; V.bx=Math.floor((640-V.bw/2)/2)*2; bg=null; dimC=null; crowd=null; render(last,lastT,0); }
function show(){ LU.pxGrid.snap(X,cv.width,cv.height); OX.imageSmoothingEnabled=false; OX.drawImage(cv,0,0,cv.width*V.n,cv.height*V.n); }
const fan=(g,seed,x,y,up)=>{ g.save(); g.setTransform(1,0,0,1,0,0); g.drawImage(LU.chars.fanSprite(seed,up),Math.round(x*V.k)-8,Math.round(y*V.k)-24); g.restore(); };
