/* global AudioWorkletProcessor, registerProcessor */
// AudioWorklet for the Gemini Live transport (src/lib/realtime/gemini-connection.ts).
// Copies microphone samples in ~43 ms blocks to the main thread, which
// resamples them to 16 kHz PCM and sends them. Nothing is stored or recorded.
class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(2048);
    this.length = 0;
  }

  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (channel) {
      for (let index = 0; index < channel.length; index++) {
        this.block[this.length++] = channel[index];
        if (this.length === this.block.length) {
          this.port.postMessage(this.block.slice(0));
          this.length = 0;
        }
      }
    }
    return true;
  }
}

registerProcessor("pcm-capture", PcmCaptureProcessor);
