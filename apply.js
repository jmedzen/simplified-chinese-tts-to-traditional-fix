#!/usr/bin/env node
// 參考實作：把一段繁體經文轉成送給大陸簡體 TTS 模型的文字。
// 與 mdWebview（tts-segment.js 的 oralize、lib/tts-lexicon.js）相同的套用順序，不依賴任何套件。
//
//   node apply.js "南無阿彌陀佛"          → 拿摩阿弥陀佛 ……
//   echo "摩訶般若波羅蜜" | node apply.js
//
// 套用順序：
//   1. 詞表 data/tts-lexicon-buddhist.txt：長的詞先；長度相同照檔案由上到下（穩定排序）。
//      每條都對「前一條改完的文字」做整串取代（split/join，無 lookahead），全部只跑一輪。
//   2. 罕見字表 data/tts-lexicon-rare.txt：逐字查表（只看擴充區、相容字、部首等罕見字），「-」＝刪掉不念。
//   3. 「」換成“”（引號會讓模型改變讀音）。
'use strict';
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, 'data');
const RARE_CHAR_RE = /[⺀-⿟㇀-㇯㐀-䶿豈-﫿\u{20000}-\u{3FFFF}]/gu;

function rows(file) {
  return fs.readFileSync(path.join(DIR, file), 'utf8').split(/\r?\n/)
    .map((l) => l.trim()).filter((l) => l && l[0] !== '#')
    .map((l) => l.split(/[｜|]/).map((x) => (x || '').trim()));
}

function loadLexicon() {
  return rows('tts-lexicon-buddhist.txt').filter(([w, to]) => w && to)
    .map(([w, to]) => [w, to])
    .sort((x, y) => y[0].length - x[0].length); // Array.prototype.sort 是穩定排序
}

function loadRare() {
  const map = Object.create(null);
  for (const [ch, to] of rows('tts-lexicon-rare.txt')) {
    if (!ch || Array.from(ch).length !== 1 || !to) continue;
    map[ch] = to === '-' ? '' : to;
  }
  return map;
}

function convert(text, lexicon = loadLexicon(), rare = loadRare()) {
  let s = text;
  for (const [w, r] of lexicon) if (s.indexOf(w) >= 0) s = s.split(w).join(r);
  s = s.replace(RARE_CHAR_RE, (c) => (Object.prototype.hasOwnProperty.call(rare, c) ? rare[c] : c));
  return s.replace(/[「」]/g, (c) => (c === '「' ? '“' : '”'));
}

module.exports = { convert, loadLexicon, loadRare };

if (require.main === module) {
  const arg = process.argv.slice(2).join(' ');
  const input = arg || fs.readFileSync(0, 'utf8');
  process.stdout.write(convert(input) + (arg ? '\n' : ''));
}
