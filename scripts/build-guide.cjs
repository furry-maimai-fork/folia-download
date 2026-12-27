// Optional offline conversion. The shipped site has no runtime dependencies.
// The original screen capture samples at 12 fps. Animated WebP coalesces
// identical frames, so derive presentation ticks from its cumulative delays.
const path = require('node:path');
const { spawn } = require('node:child_process');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { once } = require('node:events');
const sharp = require('sharp');

const assets = path.join(__dirname, '..', 'styles', 'assets');
const rate = 12;

async function build() {
  const capture = sharp(path.join(assets, 'qa-guide.webp'), { animated: true });
  const { width, pageHeight, delay, pages } = await capture.metadata();
  if (!pageHeight || !pages || delay?.length !== pages) throw new Error('Expected an animated WebP capture');
  const pixels = await capture.toColourspace('srgb').removeAlpha().raw().toBuffer();
  const stride = width * pageHeight * 3;
  function* frames() {
    let elapsed = 0, tick = 0;
    for (let i = 0; i < pages; i++) {
      elapsed += delay[i];
      const until = Math.round(elapsed * rate / 1000);
      while (tick < until) {
        yield pixels.subarray(i * stride, (i + 1) * stride);
        tick++;
      }
    }
  }
  const encoder = spawn('ffmpeg', [
    '-y', '-nostdin', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
    '-s', width + 'x' + pageHeight, '-framerate', String(rate), '-i', 'pipe:0',
    '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-g', String(rate),
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'qa-guide.mp4',
    '-frames:v', '1', '-c:v', 'png', '-update', '1', 'qa-poster.png',
  ], { cwd: assets, stdio: ['pipe', 'ignore', 'inherit'] });
  const [[status]] = await Promise.all([
    once(encoder, 'close'),
    pipeline(Readable.from(frames()), encoder.stdin),
  ]);
  if (status !== 0) throw new Error('ffmpeg failed with code ' + status);
}

build().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
