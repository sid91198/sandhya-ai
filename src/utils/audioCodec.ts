// src/utils/audioCodec.ts

export function encodePCM16(inputData: Float32Array, inputSampleRate: number, outputSampleRate = 16000): string {
  let newLength = inputData.length;
  let ratio = 1;
  
  if (inputSampleRate !== outputSampleRate) {
    ratio = inputSampleRate / outputSampleRate;
    newLength = Math.round(inputData.length / ratio);
  }

  const buffer = new ArrayBuffer(newLength * 2);
  const view = new DataView(buffer);
  
  for (let i = 0; i < newLength; i++) {
    const origIndex = Math.floor(i * ratio);
    let s = inputData[origIndex];
    s = Math.max(-1, Math.min(1, s));
    const val = s < 0 ? s * 0x8000 : s * 0x7FFF;
    view.setInt16(i * 2, val, true); // true = little-endian
  }
  
  return bufferToBase64(buffer);
}

function bufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  // chunking to avoid Maximum call stack size exceeded
  const chunkSize = 0x8000; 
  for (let i = 0; i < len; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, chunk as unknown as number[]);
  }
  return btoa(binary);
}

export function decodePCM16(base64: string): Float32Array {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const view = new DataView(buffer);
  for (let i = 0; i < binary.length; i++) {
    view.setUint8(i, binary.charCodeAt(i));
  }
  
  const length = binary.length / 2;
  const float32 = new Float32Array(length);
  for(let i = 0; i < length; i++) {
    const int16 = view.getInt16(i * 2, true); // true = little-endian
    float32[i] = int16 / (int16 < 0 ? 0x8000 : 0x7FFF);
  }
  return float32;
}
