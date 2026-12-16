/**
 * 오수욱 ♥ 김지현 청첩장 접수처 (구글 앱스 스크립트)
 *  - 참석 여부  → 시트 「참석여부」
 *  - 축하 메시지 → 시트 「축하메시지」 (「숨김」 칸에 아무 글자나 쓰면 청첩장에서 안 보임)
 *  - 게스트 스냅 → 구글 드라이브 「청첩장 게스트 스냅」 폴더 + 시트 「게스트스냅」
 * 설정 방법은 저장소의 README.md 「참석 여부 · 게스트 스냅 · 축하 메시지 받기」를 보세요.
 */

var FOLDER_NAME = '청첩장 게스트 스냅';
var SHEETS = {
  rsvp: { name: '참석여부',   head: ['받은 시각', '구분', '참석', '성함', '인원'] },
  book: { name: '축하메시지', head: ['받은 시각', '이름', '메시지', '숨김'] },
  snap: { name: '게스트스냅', head: ['받은 시각', '보낸 분', '사진 수', '사진 폴더'] }
};

/* 청첩장이 축하 메시지 목록을 불러갈 때 */
function doGet() {
  var sh = sheet_('book'), n = sh.getLastRow() - 1, list = [];
  if (n > 0) {
    var rows = sh.getRange(2, 1, n, 4).getValues();
    for (var i = rows.length - 1; i >= 0 && list.length < 200; i--) {
      var r = rows[i];
      if (!String(r[3]).trim() && r[1] && r[2]) list.push({ name: String(r[1]), msg: String(r[2]) });
    }
  }
  return json_(list);
}

/* 하객이 보낼 때 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var d = JSON.parse(e.postData.contents), now = new Date();
    lock.waitLock(20000);
    if (d.type === 'rsvp') {
      var cnt = Math.max(1, Math.min(20, parseInt(d.count, 10) || 1));
      sheet_('rsvp').appendRow([now, cut_(d.side, 10), cut_(d.attend, 20), cut_(d.name, 20), d.attend === '참석할게요' ? cnt : 0]);
    } else if (d.type === 'book') {
      if (!clean_(d.name) || !clean_(d.msg)) throw new Error('빈 값');
      sheet_('book').appendRow([now, cut_(d.name, 20), cut_(d.msg, 300), '']);
    } else if (d.type === 'snap') {
      var files = (d.files || []).slice(0, 5), name = clean_(d.name).slice(0, 20) || '이름없음';
      if (!files.length) throw new Error('사진 없음');
      var folder = folder_(), stamp = Utilities.formatDate(now, 'Asia/Seoul', 'MMdd_HHmmss');
      files.forEach(function (u, i) {
        var m = String(u).match(/^data:(image\/[\w.+-]+);base64,(.+)$/);
        if (!m) return;
        folder.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], stamp + '_' + name + '_' + (i + 1) + '.jpg'));
      });
      sheet_('snap').appendRow([now, cut_(name, 20), files.length, folder.getUrl()]);
    } else {
      throw new Error('알 수 없는 종류');
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/* ---------- 도우미 ---------- */
function sheet_(k) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), c = SHEETS[k], sh = ss.getSheetByName(c.name);
  if (!sh) {
    sh = ss.insertSheet(c.name);
    sh.appendRow(c.head);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, c.head.length).setFontWeight('bold').setBackground('#eef1f7');
  }
  return sh;
}
function folder_() {
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}
function clean_(v) { return String(v == null ? '' : v).trim(); }
/* 길이 제한 + 시트 수식으로 읽히지 않게 */
function cut_(v, n) { var s = clean_(v).slice(0, n); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* 처음 한 번 실행 : 시트 3개와 드라이브 폴더를 미리 만들고 권한을 승인합니다 */
function setup() { sheet_('rsvp'); sheet_('book'); sheet_('snap'); folder_(); }

/* 시트를 못 찾을 때 실행 : 탭 3개를 맨 앞으로 옮기고 「축하메시지」를 열어 둔 뒤, 실행 로그에 시트 주소를 보여 줍니다 */
function 시트찾기() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) { Logger.log('이 스크립트가 스프레드시트에 연결돼 있지 않습니다. 스프레드시트의 「확장 프로그램 → Apps Script」에서 만든 것인지 확인하세요.'); return; }
  ['snap', 'book', 'rsvp'].forEach(function (k) { ss.setActiveSheet(sheet_(k)); ss.moveActiveSheet(1); });
  ss.setActiveSheet(sheet_('book'));
  Logger.log('접수 시트 주소 : ' + ss.getUrl());
}
