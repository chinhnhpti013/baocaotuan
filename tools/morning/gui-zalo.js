#!/usr/bin/env node
/* tools/morning/gui-zalo.js — gửi các bản tóm tắt trong out/ qua Zalo Bot API.
 *
 *   node tools/morning/gui-zalo.js --dry-run     # xem sẽ gửi gì, KHÔNG gọi mạng
 *   node tools/morning/gui-zalo.js               # gửi thật
 *   node tools/morning/gui-zalo.js --only HUONGNV
 *
 * Cấu hình bằng BIẾN MÔI TRƯỜNG (GitHub Secrets) — tuyệt đối không ghi vào repo:
 *   ZALO_BOT_TOKEN       token của bot, dạng "12345689:abc-xyz"   (bắt buộc)
 *   ZALO_GROUP_CHAT_ID   chat_id của nhóm GĐV → gửi cả 7 bản vào nhóm
 *   ZALO_CHAT_IDS        gửi riêng 1-1: 'TUNGHX=abc,HUONGNV=xyz' hoặc JSON
 *   ZALO_SEND_SUMMARY=1  gửi thêm bảng tổng hợp nhanh trước 7 bản
 *   ZALO_API_BASE        đổi host (chỉ dùng khi kiểm thử bằng server giả lập)
 *
 * Đặt cả ZALO_GROUP_CHAT_ID và ZALO_CHAT_IDS thì gửi cả hai đường.
 *
 * API: POST {base}/bot{token}/sendMessage  body {chat_id, text}
 *      → {"ok":true,"result":{"message_id":"…","date":…}}
 *      Tài liệu: https://docs.zaloplatforms.com/docs/BOT/apis/sendMessage
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { loadCore } = require('./extract-core');

const argv = process.argv.slice(2);
const has = f => argv.includes(f);
const argOf = (n, d) => { const i = argv.indexOf(n); return (i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--')) ? argv[i + 1] : d; };

const DRY = has('--dry-run');
const ONLY = argOf('--only', '').toUpperCase();
const DIR = path.resolve(argOf('--dir', path.join(__dirname, 'out')));

const TOKEN = (process.env.ZALO_BOT_TOKEN || '').trim();
const API_BASE = (process.env.ZALO_API_BASE || 'https://bot-api.zaloplatforms.com').replace(/\/+$/, '');
const GROUP_ID = (process.env.ZALO_GROUP_CHAT_ID || '').trim();
const SEND_SUMMARY = /^(1|true|yes)$/i.test(process.env.ZALO_SEND_SUMMARY || '');

/* Giới hạn CỨNG của API: text 1–2000 ký tự. Để 1900 làm trần an toàn vì phần
   nhiều tin còn phải cộng nhãn "[2/3] " ở đầu, và ký tự ngoài BMP đếm theo UTF-16. */
const ZALO_MAX = 2000;
const CHUNK = 1900;
const GAP_MS = 1200;        // nghỉ giữa 2 tin — tài liệu không công bố rate limit, đừng dồn

function parseChatIds(raw) {
  const s = (raw || '').trim();
  if (!s) return {};
  if (s.startsWith('{')) {
    try { return JSON.parse(s); } catch (e) { throw new Error('ZALO_CHAT_IDS là JSON nhưng không đọc được: ' + e.message); }
  }
  const map = {};
  s.split(/[,;\n]+/).forEach(pair => {
    const i = pair.indexOf('=');
    if (i <= 0) return;
    const k = pair.slice(0, i).trim().toUpperCase(), v = pair.slice(i + 1).trim();
    if (k && v) map[k] = v;
  });
  return map;
}

/* Chia tin dài theo RANH GIỚI DÒNG để không cắt ngang một hồ sơ.
   Dòng đơn lẻ dài quá trần (không xảy ra với bản tóm tắt hiện tại, nhưng cứ chặn)
   thì cắt theo khoảng trắng. */
function splitForZalo(text, limit = CHUNK) {
  const lines = String(text).replace(/\r/g, '').split('\n');
  const parts = [];
  let cur = '';
  const push = () => { if (cur.trim()) parts.push(cur.replace(/\n+$/, '')); cur = ''; };
  for (let line of lines) {
    while (line.length > limit) {
      const cut = line.lastIndexOf(' ', limit);
      const at = cut > limit * 0.6 ? cut : limit;
      push();
      parts.push(line.slice(0, at));
      line = line.slice(at).trimStart();
    }
    if (cur.length + line.length + 1 > limit) push();
    cur += line + '\n';
  }
  push();
  if (!parts.length) return [];
  if (parts.length === 1) return parts;
  /* Nhắc lại tiêu đề ở mỗi phần tiếp: trong nhóm 7 người, một tin mở đầu bằng
     "[2/2] 4) 14A-725.90 …" thì không ai biết là hồ sơ của ai. */
  const head = (lines[0] || '').trim().slice(0, 60);
  return parts.map((p, i) => {
    const tag = `[${i + 1}/${parts.length}]`;
    const out = (i === 0 ? p + '\n' + tag + ' còn tiếp…' : `${tag} ${head} — tiếp\n` + p);
    return out.length > ZALO_MAX ? out.slice(0, ZALO_MAX - 1) + '…' : out;
  });
}

async function sendOne(chatId, text, label) {
  if (text.length > ZALO_MAX) throw new Error(`${label}: tin ${text.length} ký tự, vượt trần ${ZALO_MAX}`);
  if (DRY) { console.log(`  [thử] ${label}: ${text.length} ký tự → chat ***${chatId.slice(-4)}`); return { ok: true, dry: true }; }
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(`${API_BASE}/bot${TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text })
      });
      const body = await res.text();
      let json = null;
      try { json = JSON.parse(body); } catch (e) { /* để nguyên, báo ở dưới */ }
      if (!res.ok) throw new Error(`HTTP ${res.status} — ${body.slice(0, 200)}`);
      if (!json || json.ok !== true) throw new Error('API trả về không ok — ' + body.slice(0, 200));
      console.log(`  ✓ ${label}: ${text.length} ký tự · message_id ${json.result && json.result.message_id}`);
      return json;
    } catch (e) {
      lastErr = e;
      console.error(`  ! ${label} lần ${attempt}/3: ${e.message}`);
      if (attempt < 3) await new Promise(r => setTimeout(r, attempt * 3000));
    }
  }
  throw new Error(`${label}: ${(lastErr && lastErr.message) || lastErr}`);
}

async function sendText(chatId, text, label) {
  const parts = splitForZalo(text);
  if (!parts.length) { console.log(`  – ${label}: rỗng, bỏ qua`); return 0; }
  let n = 0;
  for (let i = 0; i < parts.length; i++) {
    await sendOne(chatId, parts[i], parts.length > 1 ? `${label} (${i + 1}/${parts.length})` : label);
    n++;
    if (i < parts.length - 1 && !DRY) await new Promise(r => setTimeout(r, GAP_MS));
  }
  return n;
}

(async function main() {
  const chatIds = parseChatIds(process.env.ZALO_CHAT_IDS);
  const perGdv = Object.keys(chatIds).length;

  if (!TOKEN && !DRY) throw new Error('Thiếu ZALO_BOT_TOKEN. Lấy token trong Zalo Bot Creator (OA "Zalo Bot Manager").');
  if (!GROUP_ID && !perGdv) {
    throw new Error('Chưa có nơi gửi: đặt ZALO_GROUP_CHAT_ID (nhóm GĐV) và/hoặc ZALO_CHAT_IDS (gửi 1-1).\n'
      + 'Lấy chat_id bằng: node tools/morning/zalo-chat-ids.js');
  }
  if (!fs.existsSync(DIR)) throw new Error('Chưa có thư mục ' + DIR + ' — chạy tomtat-ton-sang.js trước.');

  const C = loadCore();
  const codes = Object.keys(C.GDV_NAMES).filter(c => !ONLY || c === ONLY);
  const read = f => { const p = path.join(DIR, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim() : ''; };

  console.log(DRY ? '— CHẾ ĐỘ THỬ: không gọi mạng —' : `— Gửi qua Zalo Bot (${API_BASE}) —`);
  let sent = 0;
  const failed = [];

  // 1) Gửi vào nhóm GĐV: cả 7 bản, theo đúng thứ tự GDV_NAMES
  if (GROUP_ID) {
    console.log(`Nhóm GĐV (chat ***${GROUP_ID.slice(-4)}):`);
    if (SEND_SUMMARY) {
      const sum = read('_TONG-HOP.txt');
      if (sum) { try { sent += await sendText(GROUP_ID, sum, 'tổng hợp'); } catch (e) { failed.push(e.message); } }
    }
    for (const code of codes) {
      const txt = read(code + '.txt');
      if (!txt) { console.log(`  – ${code}: không có file`); continue; }
      try { sent += await sendText(GROUP_ID, txt, code); } catch (e) { failed.push(e.message); }
      if (!DRY) await new Promise(r => setTimeout(r, GAP_MS));
    }
  }

  // 2) Gửi riêng 1-1 cho GĐV nào đã có chat_id
  if (perGdv) {
    console.log('Gửi riêng 1-1:');
    for (const code of codes) {
      const id = chatIds[code];
      if (!id) { console.log(`  – ${code}: chưa có chat_id, bỏ qua`); continue; }
      const txt = read(code + '.txt');
      if (!txt) { console.log(`  – ${code}: không có file`); continue; }
      try { sent += await sendText(id, txt, code + ' (riêng)'); } catch (e) { failed.push(e.message); }
      if (!DRY) await new Promise(r => setTimeout(r, GAP_MS));
    }
  }

  console.log(`\n${DRY ? 'Sẽ gửi' : 'Đã gửi'} ${sent} tin.`);
  if (failed.length) {
    console.error('✖ ' + failed.length + ' tin lỗi:\n  - ' + failed.join('\n  - '));
    process.exit(1);
  }
})().catch(e => {
  // Không in token/chat_id ra log — log của GitHub Actions ở repo công khai ai cũng đọc được
  console.error('\n✖ KHÔNG GỬI ĐƯỢC: ' + ((e && e.message) || e).replace(TOKEN || '\0', '***'));
  process.exit(1);
});

module.exports = { splitForZalo, parseChatIds };
