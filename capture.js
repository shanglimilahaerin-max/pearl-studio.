class PearlCapture extends AudioWorkletProcessor {
 constructor(){
  super();
  this.start = Infinity;
  this.end = Infinity;
  this.done = false;
  this.port.onmessage = e => {
   if (e.data.type === 'start') this.start = e.data.frame;
   if (e.data.type === 'stop') this.end = e.data.frame;
  };
 }
 process(inputs, outputs){
  if (this.done) return false;
  const input = inputs[0] || [];
  const output = outputs[0] || [];
  const size = output[0]?.length || input[0]?.length || 128;

  // The worklet is used as a recorder tap; its output must remain silent.
  for (const channel of output) channel.fill(0);

  const a = Math.max(0, this.start - currentFrame);
  const b = Math.min(size, this.end - currentFrame);
  if (b > a && input.length) {
   const data = new Float32Array(b - a);
   for (let ch = 0; ch < input.length; ch++) {
    const channel = input[ch];
    for (let j = a; j < b && j < channel.length; j++) data[j - a] += channel[j] / input.length;
   }
   this.port.postMessage({ type: 'chunk', data }, [data.buffer]);
  }
  if (currentFrame + size >= this.end) {
   this.done = true;
   this.port.postMessage({ type: 'done' });
   return false;
  }
  return true;
 }
}
registerProcessor('pearl-capture', PearlCapture);
