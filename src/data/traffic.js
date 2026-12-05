// Fictional airlines (invented names/colours) and real aircraft types with distinct performance.
export const AL=[["Pacifica Airways","Pacifica","PAC",0x0a5cad],["Meridian Air","Meridian","MRD",0xc8102e],["Skyline Airways","Skyline","SKL",0x1b2a49],["Coastline Jet","Coastline","CLJ",0x00a19a],["Redwood Airlines","Redwood","RWD",0x7a2e1c],["Kaiyo Air","Kaiyo","KYO",0xd4145a],["Aurora Atlantic","Aurora","AUA",0x6a3fb5],["Larkspur Air","Larkspur","LSP",0x2e8b57],["Cardinal Express","Cardinal","CEX",0xb22222]];
export const TYPES={B738:{L:38,s:35,r:1.9,e:2,vr:70,to:78,a:2.4,c:12,al:[0,1,2,3,7]},A320:{L:37.6,s:35.8,r:2,e:2,vr:69,to:77,a:2.4,c:12,al:[0,1,2,3,7]},E175:{L:31.7,s:26,r:1.6,e:2,vr:64,to:72,a:2.2,c:13,al:[4,8]},B789:{L:63,s:60,r:3,e:2,vr:73,to:82,a:2,c:11,al:[5,6,0]},B77W:{L:73.9,s:64.8,r:3.1,e:2,vr:77,to:88,a:1.7,c:10,al:[5,1,6]},B748:{L:76,s:68,r:3.3,e:4,vr:78,to:89,a:1.6,c:9,al:[6,5]}};
const D=["zero","one","two","three","four","five","six","seven","eight","niner"];
export const say=n=>String(n).split("").map(d=>D[+d]).join(" ");
const PH={A:"Alpha",B:"Bravo",C:"Charlie",D:"Delta",E:"Echo",F:"Foxtrot",G:"Golf",H:"Hotel",J:"Juliet",K:"Kilo",L:"Lima",M:"Mike",N:"November",P:"Papa",Q:"Quebec",R:"Romeo",S:"Sierra",T:"Tango",U:"Uniform",V:"Victor",W:"Whiskey",X:"X-ray",Y:"Yankee",Z:"Zulu"};
export const phon=r=>String(r).split("").map(c=>/\d/.test(c)?D[+c]:PH[c.toUpperCase()]||c).join(" ");
export const cs=a=>AL[a.al][1]+" "+say(a.num), csT=a=>AL[a.al][1]+" "+a.num, fl=a=>AL[a.al][2]+a.num;
