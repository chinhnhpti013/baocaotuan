#!/usr/bin/env node
/* tools/morning/zalo-chat-ids.js — lấy chat_id để dán vào GitHub Secrets.
 *
 *   set ZALO_BOT_TOKEN=12345689:abc-xyz        (PowerShell: $env:ZALO_BOT_TOKEN='…')
 *   node tools/morning/zalo-chat-ids.js
 *   node tools/morning/zalo-chat-ids.js --raw   # in cả JSON thô
 *
 * Bot KHÔNG gửi được cho người/nhóm chưa từng tương tác với nó. Trước khi chạy:
 *   • Gửi riêng 1-1: mỗi GĐV mở chat với bot và nhắn một tin bất kỳ (vd "hi").
 *   • Gửi vào nhóm : thêm bot vào nhóm GĐV rồi nhắn trong nhóm có @tên-bot.
 * Sau đó chạy script này — mọi cuộc trò chuyện vừa có tin sẽ hiện ra kèm chat_id.
 *
 * ⚠ chat_id là định danh người dùng Zalo. Script này chỉ chạy ở MÁY BẠN,
 *   đừng chạy trong GitHub Actions (log của repo công khai ai cũng đọc được).
 */
'use strict';
const TOKEN = (process.env.ZALO_BOT_TOKEN || '').trim();
const API_BASE = (process.env.ZALO_API_BASE || 'https://bot-api.zaloplatforms.com').replace(/\/+$/, '');
const RAW = process.argv.includes('--raw');

/* Hình dạng chính xác của getUpdates không được tài liệu hoá đầy đủ, nên thay vì
   bám vào một đường dẫn cố định, duyệt đệ quy tìm MỌI object có dạng chat {id,…}.
   Cách này vẫn chạy nếu Zalo bọc thêm một lớp mới vào phản hồi. */
function harvest(node, found, seen = new Set()) {
  if (!node || typeof node !== 'object' || seen.has(node)) return found;
  seen.add(node);
  const c = node.chat;
  if (c && typeof c === 'object' && c.id) {
    const key = String(c.id);
    if (!found.has(key)) {
      found.set(key, {
        id: key,
        type: c.chat_type || c.type || '(không rõ)',
        name: c.name || c.title || c.chat_name || '',
        from: (node.from && (node.from.display_name || node.from.name || node.from.id)) || '',
        text: String(node.text || (node.message && node.message.text) || '').slice(0, 60)
      });
    }
  }
  for (const k of Object.keys(node)) harvest(node[k], found, seen);
  return found;
}

(async function main() {
  if (!TOKEN) throw new Error('Thiếu ZALO_BOT_TOKEN. Lấy token trong Zalo Bot Creator (OA "Zalo Bot Manager").');
  const res = await fetch(`${API_BASE}/bot${TOKEN}/getUpdates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ timeout: 10 })
  });
  const body = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} — ${body.slice(0, 300)}\n`
      + 'Nếu bot đang đặt webhook thì getUpdates không dùng được: phải gọi deleteWebhook trước.');
  }
  let json;
  try { json = JSON.parse(body); } catch (e) { throw new Error('Phản hồi không phải JSON: ' + body.slice(0, 200)); }
  if (RAW) console.log(JSON.stringify(json, null, 2));
  if (json.ok !== true) throw new Error('API trả về không ok: ' + body.slice(0, 300));

  const found = harvest(json, new Map());
  if (!found.size) {
    console.log('Không thấy cuộc trò chuyện nào.\n'
      + '• Gửi 1-1: nhờ từng GĐV nhắn cho bot một tin rồi chạy lại.\n'
      + '• Gửi nhóm: thêm bot vào nhóm GĐV, nhắn trong nhóm có @tên-bot rồi chạy lại.\n'
      + '• getUpdates chỉ trả các tin CHƯA đọc và chỉ giữ một thời gian ngắn — chạy ngay sau khi nhắn.');
    return;
  }

  const rows = [...found.values()];
  const groups = rows.filter(r => /GROUP/i.test(r.type));
  const privates = rows.filter(r => !/GROUP/i.test(r.type));

  console.log(`Tìm thấy ${rows.length} cuộc trò chuyện:\n`);
  if (groups.length) {
    console.log('── NHÓM (dùng cho ZALO_GROUP_CHAT_ID) ──');
    groups.forEach(r => console.log(`  ${r.id}   ${r.name || '(không tên)'}${r.text ? '   · tin: ' + r.text : ''}`));
    console.log('');
  }
  if (privates.length) {
    console.log('── CHAT RIÊNG (dùng cho ZALO_CHAT_IDS) ──');
    privates.forEach(r => console.log(`  ${r.id}   ${r.from || r.name || '(không rõ)'}${r.text ? '   · tin: ' + r.text : ''}`));
    console.log('');
  }
  console.log('Cách dùng:');
  if (groups.length) console.log(`  ZALO_GROUP_CHAT_ID = ${groups[0].id}`);
  if (privates.length) {
    console.log('  ZALO_CHAT_IDS      = MAGDV1=' + privates[0].id
      + (privates[1] ? ',MAGDV2=' + privates[1].id : '') + '   (thay MAGDV bằng mã GĐV tương ứng)');
  }
  console.log('\nDán vào Settings ▸ Secrets and variables ▸ Actions ▸ New repository secret.');
})().catch(e => {
  console.error('\n✖ ' + ((e && e.message) || e).replace(TOKEN || '\0', '***'));
  process.exit(1);
});
