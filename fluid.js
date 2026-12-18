/* Small, self-contained 2D ink solver. Velocities, pressure and dye remain local. */
class InkFlow {
  constructor(width, height) {
    this.width=width; this.height=height; this.size=width*height;
    for(const k of ['u','v','uNext','vNext','dye','dyeNext','pressure','pressureNext','divergence','curl']) this[k]=new Float32Array(this.size);
  }
  sample(field,x,y) {
    x=Math.max(.5,Math.min(this.width-1.5,x));y=Math.max(.5,Math.min(this.height-1.5,y));
    const ix=x|0,iy=y|0,fx=x-ix,fy=y-iy,i=iy*this.width+ix;
    return (field[i]*(1-fx)+field[i+1]*fx)*(1-fy)+(field[i+this.width]*(1-fx)+field[i+this.width+1]*fx)*fy;
  }
  splat(nx,ny,vx,vy,amount=1,radius=4) {
    const w=this.width,h=this.height,cx=nx*(w-1),cy=ny*(h-1),r=Math.ceil(radius*2.5);
    for(let y=Math.max(1,Math.floor(cy-r));y<Math.min(h-1,cy+r);y++)for(let x=Math.max(1,Math.floor(cx-r));x<Math.min(w-1,cx+r);x++){
      const q=Math.exp(-((x-cx)**2+(y-cy)**2)/(radius*radius)),i=y*w+x;
      this.u[i]+=vx*q;this.v[i]+=vy*q;this.dye[i]=Math.min(4,this.dye[i]+amount*q);
    }
  }
  step(dt=1) {
    const w=this.width,h=this.height;
    // Carry the velocity through its own field.
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x,bx=x-this.u[i]*dt,by=y-this.v[i]*dt;
      this.uNext[i]=this.sample(this.u,bx,by)*.991;this.vNext[i]=this.sample(this.v,bx,by)*.991;
    }
    [this.u,this.uNext]=[this.uNext,this.u];[this.v,this.vNext]=[this.vNext,this.v];
    // Restore the small rolling eddies that numerical advection smooths away.
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;this.curl[i]=.5*(this.v[i+1]-this.v[i-1]-this.u[i+w]+this.u[i-w]);}
    for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
      const i=y*w+x,gx=Math.abs(this.curl[i+1])-Math.abs(this.curl[i-1]),gy=Math.abs(this.curl[i+w])-Math.abs(this.curl[i-w]);
      const len=Math.hypot(gx,gy)+.0001,c=this.curl[i]*.19*dt;
      this.u[i]=Math.max(-6,Math.min(6,this.u[i]+gy/len*c));this.v[i]=Math.max(-6,Math.min(6,this.v[i]-gx/len*c));
    }
    this.pressure.fill(0);
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;this.divergence[i]=-.5*(this.u[i+1]-this.u[i-1]+this.v[i+w]-this.v[i-w]);}
    for(let n=0;n<12;n++){
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;this.pressureNext[i]=(this.divergence[i]+this.pressure[i-1]+this.pressure[i+1]+this.pressure[i-w]+this.pressure[i+w])*.25;}
      [this.pressure,this.pressureNext]=[this.pressureNext,this.pressure];
    }
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x;this.u[i]-=.5*(this.pressure[i+1]-this.pressure[i-1]);this.v[i]-=.5*(this.pressure[i+w]-this.pressure[i-w]);
      this.dyeNext[i]=this.sample(this.dye,x-this.u[i]*dt,y-this.v[i]*dt)*Math.pow(.992,dt);
    }
    [this.dye,this.dyeNext]=[this.dyeNext,this.dye];
  }
}
