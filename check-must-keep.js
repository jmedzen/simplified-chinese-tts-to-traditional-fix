#!/usr/bin/env node
// 檢查 data/tts-lexicon-must-keep.txt 的每一條：
//   1. 仍在詞表裡，且「改讀為」沒有被改掉；
//   2. 實際跑過整個轉換（詞表＋罕見字表）後，真的變成「改讀為」——用來抓「規則被後面的規則再轉一次」的順序問題。
//   node check-must-keep.js
'use strict';
const fs = require('fs');
const path = require('path');
const { convert, loadLexicon, loadRare } = require('./apply');

const lexicon = loadLexicon();
const rare = loadRare();
const table = new Map(lexicon);
const keep = fs.readFileSync(path.join(__dirname, 'data', 'tts-lexicon-must-keep.txt'), 'utf8')
  .split(/\r?\n/).map((l) => l.trim()).filter((l) => l && l[0] !== '#')
  .map((l) => l.split('｜').map((x) => x.trim()));

let bad = 0;
for (const [word, want] of keep) {
  if (table.get(word) !== want) { bad++; console.log(`表中不符：${word}｜${want}（表中為 ${table.get(word) ?? '無'}）`); continue; }
  const got = convert(word, lexicon, rare);
  const expect = convert(want, [], rare); // 改讀為若含罕見字，罕見字表仍會套
  if (got !== expect) { bad++; console.log(`實際念法不符：${word} → ${got}（應為 ${expect}）`); }
}
console.log(`${keep.length} 條，${bad} 條不符`);
process.exit(bad ? 1 : 0);
