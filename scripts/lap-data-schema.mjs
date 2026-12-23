// lap-data-schema.mjs — sinh DATA_SCHEMA.md từ sơ đồ bảng gas/thuan/SoDo.gs, để tài liệu không lệch với mã.
// Chạy: npm run lap-data-schema      Kiểm (test dùng): node scripts/lap-data-schema.mjs --kiem
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const goc = join(dirname(fileURLToPath(import.meta.url)), '..');
const { taiThuan } = createRequire(import.meta.url)(join(goc, 'gas/test/_moiTruong.js'));
const { SoDo } = taiThuan();
const o = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const CHUNG = ['taoLuc', 'taoBoi', 'capNhatLuc', 'capNhatBoi', 'tinhTrang'];

export function lap() {
  const d = ['# DATA_SCHEMA — cấu trúc dữ liệu HTTD 3.0', '',
    '> File này do máy sinh từ `gas/thuan/SoDo.gs` bằng lệnh `npm run lap-data-schema`. Không sửa tay; đổi sơ đồ xong thì chạy lại lệnh.', '',
    '## Quy ước chung', '',
    '- Mỗi bảng là một sheet. Dòng 1 là khóa cột (tên máy đọc), dòng 2 là tên tiếng Việt, dữ liệu từ dòng 3. Không chèn, xóa, đổi tên cột bằng tay.',
    '- Ngày lưu dạng chữ `yyyy-MM-dd`, ngày giờ `yyyy-MM-ddTHH:mm:ss+07:00`. Danh sách nhiều giá trị lưu dạng JSON.',
    '- Năm cột chung ở cuối hầu hết các bảng: ' + CHUNG.map((c) => '`' + c + '`').join(', ') + '. Xóa là xóa mềm: `tinhTrang` = "Xóa mềm".',
    '- Mã bản ghi do `BoDem` cấp, không dùng lại. Cột "ẩn" (băm mật khẩu, muối) không bao giờ trả ra giao diện hay ghi vào nhật ký.',
    '- Thêm cột: sửa `SoDo.gs`, đẩy mã, chạy lại `chayThietLapLanDau`; hệ thống chèn cột mới và giữ nguyên dữ liệu.', ''];
  for (const file of SoDo.FILE) {
    d.push('## File `' + file + '`', '', '| Bảng | Tên | Tiền tố mã | Số cột |', '|---|---|---|---|');
    const ds = SoDo.danhSachBang().filter((t) => SoDo.BANG[t].file === file);
    ds.forEach((t) => d.push(`| [${t}](#${t.toLowerCase()}) | ${o(SoDo.BANG[t].ten)} | ${o(SoDo.BANG[t].tienToMa)} | ${SoDo.BANG[t].cot.length} |`));
    d.push('');
    for (const t of ds) {
      const cot = SoDo.BANG[t].cot.filter((c) => !CHUNG.includes(c.khoa));
      d.push('### ' + t, '', o(SoDo.BANG[t].ten) + '.', '', '| Cột | Tên | Kiểu | Ghi chú |', '|---|---|---|---|');
      cot.forEach((c) => {
        const g = [c.khoaChinh && '**khóa chính**', c.batBuoc && !c.khoaChinh && 'bắt buộc', c.thamChieu && '→ `' + c.thamChieu + '`', c.an && 'ẩn', c.chiDoc && 'chỉ đọc', c.macDinh !== undefined && c.macDinh !== '' && 'mặc định: ' + o(JSON.stringify(c.macDinh))].filter(Boolean);
        d.push(`| \`${c.khoa}\` | ${o(c.ten)} | ${o(c.kieu)} | ${g.join('; ')} |`);
      });
      d.push('');
    }
  }
  return d.join('\n').trimEnd() + '\n';
}

const dich = join(goc, 'DATA_SCHEMA.md');
if (process.argv.includes('--kiem')) {
  let cu = ''; try { cu = readFileSync(dich, 'utf8'); } catch { /* chưa có */ }
  if (cu !== lap()) { console.error('DATA_SCHEMA.md lệch với SoDo.gs: chạy npm run lap-data-schema'); process.exit(1); }
} else { writeFileSync(dich, lap()); console.log('Đã ghi DATA_SCHEMA.md'); }
