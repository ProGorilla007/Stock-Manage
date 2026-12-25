// iPhone のホーム画面から開いたときに出るスプラッシュ画像（B案）を作る。
// 使い方: node scripts/make-splash.cjs
// public/splash/ に機種別の PNG を書き出し、index.html 用の <link> を表示する。
// Playwright（Chromium）が入っている環境で動かす。
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'public', 'splash');
const fontDir = path.join(root, 'node_modules', '@fontsource', 'noto-sans-jp', 'files');

// [幅, 高さ（CSS px）, 倍率]：縦向きの画面
const SIZES = [
  [440, 956, 3], // 16 Pro Max / 17 Pro Max
  [430, 932, 3], // 14 Pro Max, 15/16 Plus, 15 Pro Max
  [428, 926, 3], // 12/13 Pro Max, 14 Plus
  [420, 912, 3], // Air
  [414, 896, 3], // XS Max, 11 Pro Max
  [414, 896, 2], // XR, 11
  [414, 736, 3], // 6s/7/8 Plus
  [402, 874, 3], // 16 Pro, 17, 17 Pro
  [393, 852, 3], // 14 Pro, 15, 15 Pro, 16
  [390, 844, 3], // 12, 13, 14, 16e
  [375, 812, 3], // X, XS, 11 Pro, 12/13 mini
  [375, 667, 2], // 6s/7/8, SE（第2・第3世代）
  [320, 568, 2], // SE（第1世代）
];

const font = (w) =>
  ['japanese', 'latin']
    .map(
      (s) => `@font-face{font-family:NJP;font-weight:${w};src:url("file://${fontDir}/noto-sans-jp-${s}-${w}-normal.woff2") format("woff2")}`,
    )
    .join('');

const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><style>
${font(700)}${font(900)}
html,body{margin:0;height:100%;background:#fff}
body{display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:NJP,sans-serif}
.icon{width:112px;height:112px;border-radius:28px;background:#ef8233;display:flex;align-items:center;justify-content:center}
h1{margin:28px 0 0;font-size:32px;font-weight:900;letter-spacing:.06em;color:#0f172a}
.bar{width:28px;height:4px;border-radius:999px;background:#ef8233;margin-top:14px}
p{margin:14px 0 0;font-size:14px;font-weight:700;color:#475569;letter-spacing:.04em}
</style></head><body>
<div class="icon"><svg width="84" height="84" viewBox="0 0 100 100">
<rect x="20" y="22" width="60" height="10" rx="2.5" fill="#fff"/>
<rect x="25" y="35" width="50" height="43" rx="3.5" fill="#fff"/>
<rect x="45.5" y="32" width="9" height="8" fill="#0f172a"/>
<path d="M36 57 L46 67 L64 48" fill="none" stroke="#ef8233" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
</svg></div>
<h1>とんやリンク</h1><div class="bar"></div><p>足りない部材を、タップで問屋に。</p>
</body></html>`;

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const tmp = path.join(outDir, '_splash.html');
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const tags = [];
  try {
    for (const [w, h, r] of SIZES) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: r });
      await page.goto('file://' + tmp);
      await page.evaluate(() => document.fonts.ready);
      const name = `splash-${w * r}x${h * r}.png`;
      await page.screenshot({ path: path.join(outDir, name) });
      await page.close();
      tags.push(
        `    <link rel="apple-touch-startup-image" href="./splash/${name}" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)" />`,
      );
    }
  } finally {
    await browser.close();
    fs.unlinkSync(tmp);
  }
  console.log(tags.join('\n'));
})();
