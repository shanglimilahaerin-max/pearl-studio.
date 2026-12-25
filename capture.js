class PearlCapture extends AudioWorkletProcessor {
 constructor(){super();this.start=Infinity;this.end=Infinity;this.done=false;this.port.onmessage=e=>{if(e.data.type==='start')this.start=e.data.frame;if(e.data.type==='stop')this.end=e.data.frame;};}
 process(inputs,outputs){
  if(this.done)return false;
  const input=inputs[0];const size=outputs[0][0].length;
  const a=Math.max(0,this.start-currentFrame),b=Math.min(size,this.end-currentFrame);
  if(b>a&&input.length){const data=new Float32Array(b-a);for(let ch=0;ch<input.length;ch++)for(let j=a;j<b;j++)data[j-a]+=input[ch][j]/input.length;this.port.postMessage({type:'chunk',data},[data.buffer]);}
  if(currentFrame+size>=this.end){this.done=true;this.port.postMessage({type:'done'});return false;}return true;
 }
}
registerProcessor('pearl-capture',PearlCapture);
