// node render.js preview <scene>:<fraction> ...   -> preview sheet (sheet.jpg) of the given moments, e.g. 1:0.5 3:0.9
// node render.js video                             -> ../<story.output>.mp4
const http = require('http'), fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const puppeteer = require('puppeteer-core');
const DIR = __dirname, FPS = 30, TAG = process.env.TAG || ''; // TAG keeps parallel runs apart
const FFMPEG = execFileSync('python', ['-c', 'import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())']).toString().trim();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));

const server = http.createServer((req, res) => {
  const p = path.join(DIR, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(DIR) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  if (!CHROME) throw new Error('No Chrome/Edge found');
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
  const page = await browser.newPage();
  page.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text()); });
  page.on('pageerror', e => { console.log('[pageerror]', e.message, (e.stack || '').split('\n')[1] || ''); browser.close().finally(() => process.exit(1)); });
  await page.setViewport({ width: 540, height: 960, deviceScaleFactor: 2 });
  await page.goto(`http://127.0.0.1:${server.address().port}/scene.html${process.env.STYLE ? '?style=' + encodeURIComponent(process.env.STYLE) : ''}`);
  await page.waitForFunction('window.ready === true', { timeout: 120000 });
  const total = await page.evaluate('window.TOTAL');
  const story = JSON.parse(fs.readFileSync(path.join(DIR, 'story.json'), 'utf8'));
  const tl = JSON.parse(fs.readFileSync(path.join(DIR, 'timeline.json'), 'utf8'));
  if (process.argv[2] === 'preview') {
    const shots = [];
    for (const a of process.argv.slice(3)) {
      const [s, f] = a.split(':').map(Number);
      const sc = tl.scenes[s - 1]; const t = sc.start + sc.dur * f;
      await page.evaluate(t => window.renderAt(t), t);
      const file = path.join(DIR, `preview${TAG}_${shots.length}.jpg`);
      await page.screenshot({ path: file, type: 'jpeg', quality: 80 }); shots.push(file);
    }
    // contact sheet, 6 per row at quarter size
    const cols = Math.min(6, shots.length), rows = Math.ceil(shots.length / cols);
    const args = ['-y', '-loglevel', 'error'];
    shots.forEach(f => args.push('-i', f));
    const fc = shots.map((_, i) => `[${i}:v]scale=270:480[s${i}]`).join(';') + ';' +
      shots.map((_, i) => `[s${i}]`).join('') + `xstack=inputs=${shots.length}:layout=` +
      shots.map((_, i) => `${(i % cols) * 270}_${Math.floor(i / cols) * 480}`).join('|') + `:fill=black[out]`;
    if (shots.length === 1) execFileSync(FFMPEG, [...args, '-vf', 'scale=270:480', path.join(DIR, `sheet${TAG}.jpg`)]);
    else execFileSync(FFMPEG, [...args, '-filter_complex', fc, '-map', '[out]', path.join(DIR, `sheet${TAG}.jpg`)]);
    shots.forEach(f => fs.unlinkSync(f));
    console.log('sheet.jpg', rows + 'x' + cols);
  } else {
    const part = process.argv[2] === 'part' ? [+process.argv[3], +process.argv[4]] : null;
    const out = part ? path.join(DIR, `part_${part[0]}.mp4`) : path.join(DIR, '..', (story.output || 'townlife') + '.mp4');
    const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      ...(part ? [] : ['-i', path.join(DIR, 'mix.wav')]), '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
      ...(part ? [] : ['-c:a', 'aac', '-b:a', '192k', '-shortest']), '-movflags', '+faststart', out], { stdio: ['pipe', 'ignore', 'inherit'] });
    const n = Math.round(total * FPS), t0 = Date.now();
    const A = part ? Math.round(n * part[0] / part[1]) : 0, B = part ? Math.round(n * (part[0] + 1) / part[1]) : n;
    for (let f = A; f < B; f++) {
      await page.evaluate(t => window.renderAt(t), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 300 === 0) console.log(`frame ${f}/${B}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
    console.log('wrote', out);
  }
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
