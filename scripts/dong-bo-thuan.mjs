// dong-bo-thuan.mjs — chép NGUYÊN VĂN các module thuần dùng chung từ gas/thuan/*.gs sang web/js/thuan/*.js
// để trình duyệt chạy cùng một mã kiểm tra với máy chủ. Chạy lại sau mỗi lần sửa module gốc:
//   npm run dong-bo-thuan
// Test gas/test/NhiemVuThuan.test.js báo đỏ nếu bản chép khác bản gốc.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MODULE = ['NhiemVuThuan', 'BaoCaoThuan', 'NhacHanThuan', 'SoLieuThuan', 'MinhChungThuan'];

fs.mkdirSync(path.join(GOC, 'web', 'js', 'thuan'), { recursive: true });
for (const ten of MODULE) {
  const nguon = path.join(GOC, 'gas', 'thuan', ten + '.gs');
  const dich = path.join(GOC, 'web', 'js', 'thuan', ten + '.js');
  const noiDung = fs.readFileSync(nguon, 'utf8');
  const cu = fs.existsSync(dich) ? fs.readFileSync(dich, 'utf8') : null;
  if (cu === noiDung) { console.log('Không đổi: ' + path.relative(GOC, dich)); continue; }
  fs.writeFileSync(dich, noiDung);
  console.log('Đã chép: ' + path.relative(GOC, nguon) + ' → ' + path.relative(GOC, dich));
}
