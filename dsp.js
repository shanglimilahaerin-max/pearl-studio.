// Offline mono vocal processing. Windowed granular pitch shift with fixed output duration.
function pearlProcess(input, rate, opt) {
 const n=input.length, out=new Float32Array(n), gate=new Float32Array(n);
 let env=0, gain=1; const threshold=Math.pow(10,(-65+opt.noise*0.35)/20);
 for(let i=0;i<n;i++){
  const x=input[i];env+= (Math.abs(x)-env)*(Math.abs(x)>env?0.025:0.0015);
  let target=opt.noise?Math.max(0.04,Math.min(1,env/(threshold||1))):1;
  gain+=(target-gain)*(target>gain?0.015:0.001);gate[i]=x*gain;
 }
 if(!opt.tune){out.set(gate);return out}
 const hop=Math.round(rate*.025), win=hop*4, size=Math.round(rate*.04), down=Math.max(1,Math.floor(rate/12000)), sr=rate/down;
 const frame=new Float32Array(Math.ceil(size/down));
 let ratio=1;const weights=new Float32Array(n);
 const scales={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],chromatic:[0,1,2,3,4,5,6,7,8,9,10,11]};
 for(let center=0;center<n+hop;center+=hop){
  let energy=0;for(let j=0;j<frame.length;j++){let v=gate[center-Math.floor(size/2)+j*down]||0;frame[j]=v;energy+=v*v}
  let best=0,lag=0;const min=Math.floor(sr/900),max=Math.min(Math.floor(sr/70),frame.length-2),scores=[];
  if(energy>0.00008){for(let d=min;d<=max;d++){let a=0,b=0,c=0;for(let j=0;j<frame.length-d;j++){let x=frame[j],y=frame[j+d];a+=x*y;b+=x*x;c+=y*y}scores[d]=a/Math.sqrt(b*c+1e-12)}
   for(let d=min+1;d<max;d++)if(scores[d]>=scores[d-1]&&scores[d]>=scores[d+1]&&scores[d]>best*1.08){best=scores[d];lag=d}
  }
  let desired=1;
  if(lag&&best>.72){let midi=69+12*Math.log2((sr/lag)/440), target=midi,dist=Infinity;
   for(let note=Math.floor(midi)-12;note<=Math.ceil(midi)+12;note++){if(scales[opt.scale].includes(((note-opt.key)%12+12)%12)&&Math.abs(note-midi)<dist){target=note;dist=Math.abs(note-midi)}}
   desired=Math.pow(2,(target-midi)/12*opt.tune/100);
  }
  ratio+=(desired-ratio)*.65;
  for(let j=0;j<win;j++){let dest=center+j-win/2;if(dest<0||dest>=n)continue;let w=.5-.5*Math.cos(2*Math.PI*j/win);let p=center+(j-win/2)*ratio;let a=Math.floor(p),f=p-a;let v=(gate[a]||0)*(1-f)+(gate[a+1]||0)*f;out[dest]+=v*w;weights[dest]+=w}
 }
 for(let i=0;i<n;i++)out[i]=weights[i]>1e-5?out[i]/weights[i]:gate[i];return out;
}


// Conservative peak normalization for newly recorded vocal takes.
// Raises quiet takes by at most +12 dB and leaves already-hot takes untouched
// apart from lowering them to the -3 dBFS target. It does not use clipping.
function pearlNormalize(input, targetDb = -3, maxGainDb = 12) {
 const out = new Float32Array(input.length);
 let peak = 0;
 for (let i = 0; i < input.length; i++) {
  const x = Number.isFinite(input[i]) ? input[i] : 0;
  out[i] = x;
  const a = Math.abs(x);
  if (a > peak) peak = a;
 }
 if (peak < 0.0005) return out; // Avoid amplifying near-silence/noise.
 const target = Math.pow(10, targetDb / 20);
 const maxGain = Math.pow(10, maxGainDb / 20);
 const gain = Math.min(target / peak, maxGain);
 for (let i = 0; i < out.length; i++) out[i] *= gain;
 return out;
}
