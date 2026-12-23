// Tài liệu sinh từ mã phải khớp mã: DATA_SCHEMA.md theo SoDo.gs; phiên bản thống nhất ở các nơi.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const { spawnSync } = require('node:child_process');
const { taiThuan } = require('./_moiTruong.js');
const goc = path.join(__dirname, '..', '..');

test('DATA_SCHEMA.md khớp sơ đồ bảng trong SoDo.gs', () => {
  const r = spawnSync(process.execPath, [path.join(goc, 'scripts/lap-data-schema.mjs'), '--kiem'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});

test('phiên bản giống nhau ở package.json, máy chủ, dữ liệu gieo và CHANGELOG', () => {
  const pb = JSON.parse(fs.readFileSync(path.join(goc, 'package.json'), 'utf8')).version;
  const gieo = taiThuan().DuLieuGieo.BANG.CauHinh.find((c) => c.khoa === 'phienBan').giaTri;
  const mayChu = /phienBan: '([^']+)'/.exec(fs.readFileSync(path.join(goc, 'gas/ketnoi/XacThuc.gs'), 'utf8'))[1];
  const nhatKy = /^## (\d+\.\d+\.\d+)/m.exec(fs.readFileSync(path.join(goc, 'CHANGELOG.md'), 'utf8'))[1];
  assert.deepEqual([gieo, mayChu, nhatKy], [pb, pb, pb]);
});
