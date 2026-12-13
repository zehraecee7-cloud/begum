export const Gesture=Object.freeze({NONE:'NONE',WALK:'WALK',RIGHT:'TURN_RIGHT',LEFT:'TURN_LEFT'});
export class GestureEngine{
  constructor(press=.34,release=.46){this.active=Gesture.NONE;this.press=press;this.release=release}
  update(values={}){
    if(this.active!==Gesture.NONE&&(values[this.active]??Infinity)<this.release)return this.active;
    this.active=Gesture.NONE;
    for(const g of [Gesture.WALK,Gesture.RIGHT,Gesture.LEFT])if((values[g]??Infinity)<this.press){this.active=g;break}
    return this.active;
  }
  reset(){this.active=Gesture.NONE}
}
export function dist(a,b,scale){return a&&b&&Number.isFinite(scale)&&scale>1e-5?Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)/scale:Infinity}
