// Radio: you hear (and see) ONLY the frequencies you are tuned to. Your own position's frequencies are always tuned.
// Speech: controller lines (your commands + AI controllers) and pilot lines each have a toggle; a watchdog keeps the speech queue from ever stalling.
export const CH={ATIS:{n:'ATIS Arr',k:'atis',pitch:1.1},ATISD:{n:'ATIS Dep',k:'atisd',pitch:1.1},CLD:{n:'Clearance',k:'cld',pitch:.9},GND:{n:'Ground N',k:'gnd',pitch:.95},GNDS:{n:'Ground S',k:'gnds',pitch:1},TWR:{n:'Tower N',k:'twr',pitch:.8},TWRS:{n:'Tower S',k:'twrs',pitch:.75},APP:{n:'SoCal App',k:'app',pitch:1},DEP:{n:'SoCal Dep',k:'dep',pitch:.85}};
const D=["zero","one","two","three","four","five","six","seven","eight","niner"];
export const speakable=t=>t.replace(/\d+(\.\d+)?/g,m=>m.split('').map(c=>c=='.'?'point':D[+c]).join(' '));
export class Radio{
  constructor(freqs,own=[]){this.f=freqs;this.own=new Set(own);this.mon=new Set(own);this.q=[];this.busy=false;this.cur=null;this.set={vol:1,ctl:true,pil:true,static:true};this.sub=()=>{};this.logs=Object.fromEntries(Object.keys(CH).map(k=>[k,[]]))}
  get vol(){return this.set.vol}set vol(v){this.set.vol=v}
  tune(k,on){if(this.own.has(k))return;on?this.mon.add(k):(this.mon.delete(k),this.logs[k].length=0)}
  push(m){if(!this.mon.has(m.ch))return;const l=this.logs[m.ch];l.push(m);if(l.length>60)l.shift();this.sub(m);
    const mine=this.own.has(m.ch),sp=m.who=='ctl'?this.set.ctl:this.set.pil;
    if(typeof speechSynthesis=='undefined'||!sp||this.set.vol<=0)return;
    this.q.push({m,mine});if(this.q.length>8){const i=this.q.findIndex(x=>!x.mine);this.q.splice(i<0?0:i,1)}this.pump()}
  squelch(){if(!this.set.static)return;try{this.ctx??=new AudioContext();const c=this.ctx;if(c.state=='suspended')c.resume();const b=c.createBuffer(1,c.sampleRate*.09,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*.05*this.set.vol;const s=c.createBufferSource();s.buffer=b;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;s.connect(f).connect(c.destination);s.start()}catch(e){}}
  say(text,who,ch,voice,vol=this.set.vol){return new Promise(res=>{const u=new SpeechSynthesisUtterance(speakable(text)),vs=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));u.volume=vol;
    if(who=='ctl'){u.pitch=(CH[ch]||{pitch:.9}).pitch;u.rate=1.12;if(vs.length)u.voice=vs[0]}else{const k=voice||0;u.pitch=.75+(k%5)*.13;u.rate=1.04+(k%3)*.05;if(vs.length)u.voice=vs[k%vs.length]}
    let done=false;const fin=()=>{if(!done){done=true;clearTimeout(w);res()}},w=setTimeout(fin,3000+text.length*110);u.onend=fin;u.onerror=fin;speechSynthesis.speak(u)})}
  async pump(){if(this.busy)return;const x=this.q.shift();if(!x)return;this.busy=true;try{this.squelch();await this.say(x.m.text,x.m.who,x.m.ch,x.m.a?x.m.a.voice:0);this.squelch()}catch(e){}this.busy=false;setTimeout(()=>this.pump(),250)}
  test(){if(typeof speechSynthesis=='undefined')return false;speechSynthesis.cancel();this.say('Los Angeles Tower, radio check, one three three point niner','ctl','TWR');return true}
  stop(){this.q.length=0;if(typeof speechSynthesis!='undefined')speechSynthesis.cancel();this.busy=false}}
