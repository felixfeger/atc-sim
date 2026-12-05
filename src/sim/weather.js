// Weather + day/night clock (pure). 1 sim second = 30 world seconds.
export const PRESETS={clear:{wd:250,wk:8,vis:10,rain:0,cloud:.2},overcast:{wd:240,wk:12,vis:6,rain:0,cloud:.8},rain:{wd:230,wk:16,vis:3,rain:.7,cloud:1},fog:{wd:260,wk:4,vis:.5,rain:0,cloud:1}};
export class Weather{
  constructor(p='clear',hour=12){this.ph=Math.random()*6;this.set(p,hour)}
  set(p,hour){Object.assign(this,PRESETS[p]||PRESETS.clear,{preset:p,h0:hour,h:hour,t:0,spd:0,dir:0,gust:0});this.update(0)}
  update(t){this.t=t;this.h=(this.h0+t/120)%24;const g=Math.max(0,Math.round(4*Math.sin(t/37+this.ph)));
    this.spd=Math.max(0,Math.round(this.wk+3*Math.sin(t/90+this.ph)));this.dir=Math.round((this.wd+8*Math.sin(t/200+this.ph))/10)*10;this.gust=this.wk>=10?g:0}
  get wind(){return{dir:(this.dir+360)%360,spd:this.spd,gust:this.gust}}
  get night(){return this.h<6||this.h>=19}
  get daylight(){const x=Math.sin(((this.h-6)/12)*Math.PI);return Math.max(0,Math.min(1,x*2.2))}
  atis(letter,arr,dep,departure){const w=this.wind,sky=this.cloud<.3?'clear':this.cloud<.9?'scattered clouds at 4000':'overcast 1500';
    return departure?`Los Angeles departure information ${letter}. Wind ${String(this.wind.dir).padStart(3,'0')} at ${this.wind.spd}. Visibility ${this.vis<1?'one half':this.vis}. Departing runways ${dep}. Advise on initial contact you have information ${letter}.`:`Los Angeles arrival information ${letter}. Wind ${String(w.dir).padStart(3,'0')} at ${w.spd}${w.gust?', gusting '+(w.spd+w.gust):''}. Visibility ${this.vis<1?'one half':this.vis}. ${sky}. ${this.rain>.3?'Light rain. ':''}Altimeter 2 9 9 2. I L S runway ${arr} approaches in use. Departing runway ${dep}. Advise on initial contact you have information ${letter}.`}}
