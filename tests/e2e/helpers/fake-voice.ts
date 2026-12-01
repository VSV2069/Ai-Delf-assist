import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * A SYNTHETIC "voice" for Chromium's fake microphone
 * (`--use-file-for-fake-audio-capture`): a 220 Hz tone, loud enough for the
 * local voice detector, so the Gemini turn-taking path (speech → activityStart
 * → 16 kHz audio) runs in E2E. Not a recording of anyone.
 */
export function fakeVoiceFile(): string {
  const path = join(tmpdir(), "delf-e2e-fake-voice.wav");
  const rate = 48_000;
  const samples = rate * 3;
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + samples * 2, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(samples * 2, 40);
  for (let index = 0; index < samples; index++) {
    buffer.writeInt16LE(
      Math.round(Math.sin((2 * Math.PI * 220 * index) / rate) * 12_000),
      44 + index * 2,
    );
  }
  writeFileSync(path, buffer);
  return path;
}
