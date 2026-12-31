// node tests/admin.cjs [--demo] — không dùng mạng, không gửi thư.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, 'admin', name), 'utf8');
const code = read('Code.gs');
const html = read('Admin.html');
new Function(html.split('<script>')[1].split('</script>')[0]);
assert.equal(JSON.parse(read('appsscript.json')).webapp.access,'MYSELF');

function mock() {
  const sheets = new Map(), properties = new Map(), sent = [];
  const book = {
    getSheetByName: name => sheets.get(name),
    getUrl: () => 'about:blank',
    getSheets: () => [...sheets.values()],
    insertSheet(name) {
      const id = sheets.size + 1;
      const rows = [], formulas = new Map();
      const sheet = {
        rows, formulas,
        getName: () => name, getSheetId: () => id,
        getDataRange: () => ({ getDisplayValues: () => rows.map(r => r.map(String)) }),
        getLastRow: () => rows.length,
        appendRow: row => rows.push(row),
        setFrozenRows() {}, setColumnWidth() {},
        getRange(r, c, height = 1) {
          return {
            setNumberFormat() {return this;}, setWrap() {}, setBackground(){return this;}, setFontColor(){},
            getFormulas: () => Array.from({length:height}, (_,i) => [formulas.get(r+i) || '']),
            setValue(value) {this.setValues([[value]]);},
            setValues(values) {
              values.forEach((row,i) => {
                const target = rows[r+i-1] ||= [];
                row.forEach((v,j) => target[c+j-1] = v);
              });
              return this;
            }
          };
        }
      };
      sheets.set(name,sheet);
      return sheet;
    }
  };
  const env = {
    Session:{ getActiveUser: () => ({getEmail: () => 'admin@example.org'}) },
    SpreadsheetApp:{openById: id => {
      if (id === 'demo') return {getUrl: () => 'https://docs.google.com/spreadsheets/d/demo/edit', getSheets: () => [external],getSheetByName: n => n === 'Khách mời' ? external : null};
      if (id === 'denied') throw new Error('denied');
      return book;
    },flush(){}},
    PropertiesService:{getScriptProperties: () => ({
      getProperty: k => properties.get(k), setProperty: (k,v) => properties.set(k,v)
    })},
    MailApp:{getRemainingDailyQuota: () => 50, sendEmail: mail => sent.push(mail)},
    LockService:{getScriptLock: () => ({tryLock: () => true,releaseLock(){}})},
    Logger:{log(){}}
  };
  book.insertSheet('Tong_hop_Email').rows.push(
    ['Tên CLB / Ban / Khoa','Email','Mã nhóm','Trạng thái gửi'],
    ['Ban Chủ nhiệm CLB','clb@example.org','01',''],
    ['CLB Truyền thông','media@example.org','02',''],
    ['Ban Đối ngoại','partner@example.org','03',''],
    ['CLB Kinh doanh','business@example.org','04','']
  );
  const external = {
    getSheetId: () => 0, getName: () => 'Khách mời',
    getDataRange: () => ({getDisplayValues: () => [
      ['Danh sách mẫu'],['Mã nhóm','Họ và tên','Địa chỉ email'],['07','Minh Anh','anh@example.org']
    ]})
  };
  return {env,book,properties,sent};
}

const {env,book,properties,sent} = mock();
const api = new Function(...Object.keys(env), code + '\nreturn {setupAdmin_,loadAdmin,previewDraft,saveTemplate,sendTest,sendSelected}')(...Object.values(env));
const {setupAdmin_,loadAdmin,previewDraft,saveTemplate,sendTest,sendSelected} = api;
assert.throws(() => loadAdmin(), /quyền/);
setupAdmin_();
setupAdmin_();
const original = loadAdmin();
const {name,fields,contacts} = original;
assert.equal(contacts.length,4);
assert.equal(contacts[0].vars.COT_MA_NHOM,'01');
const mail = previewDraft(fields,contacts[0].vars);
assert.match(mail.html,/IDEA <span style="color:#00639e;">HUNTING/);
assert.match(mail.html,/border-left:4px solid #FFA100/);
const details = {...fields,DANH_SACH_TAI_LIEU:'- Thể lệ\n\n• Ảnh & <logo>\n3. Lịch'};
const combined = previewDraft(details,contacts[0].vars);
assert.equal(combined.html.match(/class="hanu-details"/g).length,1);
assert.match(combined.html,/border-top:1px solid #cce3ef/);
assert.equal(combined.html.match(/<li /g).length,3);
assert.match(combined.text,/• Thể lệ\n• Ảnh & <logo>\n• Lịch/);
for (const key of ['THOI_GIAN','LINK_TAI_LIEU']) {
  const single = previewDraft({...details,[key]:''},contacts[0].vars);
  assert.match(single.html,/class="hanu-details"/);
  assert.doesNotMatch(single.html,/border-top:1px solid #cce3ef/);
}
assert.doesNotMatch(previewDraft({...details,THOI_GIAN:'',LINK_TAI_LIEU:''},contacts[0].vars).html,/hanu-details/);
assert.match(mail.text,/Xem tài liệu \(https:\/\/drive.google.com/);
assert.doesNotMatch(mail.html,/\{\{/);
assert.doesNotMatch(previewDraft({...fields,LINK_TAI_LIEU:''},contacts[0].vars).html,/Xem tài liệu/);
const edited = {...fields,TIEU_DE:'Mời {{ten_don_vi}}',NOI_DUNG:'{{COT_MA_NHOM}} {{TEN_DON_VI}} <i> & **đậm** *nghiêng* [Xem](https://example.org)'};
const unsafe = previewDraft(edited,{TEN_DON_VI:'<img src=x> $&',COT_MA_NHOM:'01'});
assert.equal(unsafe.subject,'Mời <img src=x> $&');
assert.match(unsafe.html,/&lt;img src=x&gt;/);
assert.doesNotMatch(unsafe.html,/<img src=x>/);
assert.throws(() => previewDraft(edited,{TEN_DON_VI:'{{EMAIL}}',COT_MA_NHOM:'01'}),/chưa thay/);
assert.throws(() => previewDraft({...fields,NOI_DUNG:'{{SAI}}'},{}),/Không tìm/);
assert.throws(() => previewDraft({...fields,LOGO:'javascript:void(0)'},{}),/HTTPS/);
assert.throws(() => saveTemplate(name,fields,{...fields,TIEU_DE:'=1+1'}),/dấu/);
const tab = book.getSheetByName(name);
tab.formulas.set(4,'=Other!B4');
assert.throws(() => saveTemplate(name,fields,{...fields,TEN_SU_KIEN:'new'}),/công thức/);
saveTemplate(name,fields,edited);
assert.throws(() => saveTemplate(name,fields,fields),/đã thay đổi/);
sendTest(edited,contacts[0].vars);
assert.equal(sent[0].to,'admin@example.org');
assert.equal(sent[0].subject,'[THỬ] Mời Ban Chủ nhiệm CLB');
assert.equal(loadAdmin().logs.length,0);
assert.throws(() => sendSelected(name,edited,contacts),/Số người/);
assert.throws(() => sendSelected(name,edited,[contacts[0],contacts[0]]),/trùng/);
assert.throws(() => sendSelected(name,edited,[{row:2,vars:{}}]),/đã đổi/);
sendSelected(name,edited,contacts.slice(0,2));
assert.equal(sent[2].to,'media@example.org');
assert.equal(loadAdmin().contacts[0].status,'Đã gửi');
assert.throws(() => sendSelected(name,edited,[contacts[0]]),/trùng/);
env.MailApp.sendEmail = () => {throw new Error('quota');};
sendSelected(name,edited,[contacts[2]]);
assert.equal(loadAdmin().contacts[2].status,'Lỗi');
const next = book.insertSheet('Mau_2');
next.rows.push(...structuredClone(tab.rows),['DIA_DIEM','Hội trường','Địa điểm']);
assert.equal(loadAdmin('Mau_2').contacts[0].status,'Chờ gửi');
assert.equal(loadAdmin('Mau_2').fields.DIA_DIEM,'Hội trường');
const old = loadAdmin('Mau_2').fields;
const link = 'https://docs.google.com/spreadsheets/d/demo/edit#gid=0';
const changed = {...old,LINK_SHEET:link,SHEET_LIEN_HE:''};
for (const bad of ['https://example.org',link.replace('demo','denied'),link.split('#')[0]]) {
  assert.throws(() => saveTemplate('Mau_2',old,{...changed,LINK_SHEET:bad}));
  assert.equal(loadAdmin('Mau_2').fields.LINK_SHEET,'');
}
const external = saveTemplate('Mau_2',old,changed);
assert.equal(external.sourceTab,'Khách mời');
assert.equal(external.contacts[0].vars.TEN_DON_VI,'Minh Anh');
assert.equal(external.contacts[0].vars.COT_MA_NHOM,'07');
assert.equal(external.fields.DIA_DIEM,'Hội trường');
assert.equal(external.fields.LINK_SHEET,link);
assert.throws(() => saveTemplate('Mau_2',changed,{...changed,SHEET_LIEN_HE:'Sai tên'}));
assert.equal(saveTemplate('Mau_2',changed,old).contacts.length,4);
book.getSheetByName('Tong_hop_Email').rows[4][3]='ĐÃ GỬI THÀNH CÔNG';
assert.throws(() => sendSelected(name,edited,[contacts[3]]),/trùng/);
const source = book.getSheetByName('Tong_hop_Email').rows;
const initial = loadAdmin('Mau_2');
source.push(['Other',' CLB@EXAMPLE.ORG ','11'],['Empty','','12'],['','',''],
  ['Bad','a@-bad.org','13'],['','test@gmial.com','14'],['Missing','missing@example.org',''],
  ['List','a@example.org; b@example.org','15'],['Stale','stale@example.org','16']);
book.getSheetByName('Admin_Log').appendRow(['',String(next.getSheetId()),'stale@example.org','','Đang gửi']);
const report = loadAdmin('Mau_2');
const checked = report.contacts;
assert.equal(report.quota,50);
assert.equal(external.sourceUrl, 'https://docs.google.com/spreadsheets/d/demo/edit#gid=0');
assert.deepEqual(checked.map(c => c.validation), ['duplicate','valid','valid','valid','duplicate',
  'invalid','invalid','warning','invalid','invalid','excluded']);
assert.match(checked[0].detail,/dòng 6/);
assert.match(checked[7].detail,/gmail.com.*Quý đơn vị/);
assert.match(checked[8].detail,/COT_MA_NHOM/);
assert.match(checked[9].detail,/một địa chỉ/);
assert.equal(loadAdmin().contacts[2].validation,'warning');
assert.equal(loadAdmin().contacts[3].validation,'excluded');
assert.throws(() => sendSelected('Mau_2',old,[initial.contacts[0]],true),/đã đổi/);
assert.throws(() => sendSelected('Mau_2',old,[checked[0],checked[4]],true),/trùng/);
for (const c of checked.filter(c => ['invalid','excluded'].includes(c.validation))) {
  assert.throws(() => sendSelected('Mau_2',old,[checked[1],{...c,validation:'valid',detail:''}],true),/không thể gửi/);
}
for (const c of [checked[0],checked[7]]) assert.throws(() => sendSelected('Mau_2',old,[c]),/cảnh báo/);
env.MailApp.getRemainingDailyQuota = () => 1;
assert.throws(() => sendSelected('Mau_2',old,[checked[1],checked[2]]),/Hạn mức/);
assert.equal(loadAdmin('Mau_2').logs.length,1);
env.MailApp.sendEmail = mail => sent.push(mail);
sendSelected('Mau_2',old,[checked[4]],true);
assert.equal(loadAdmin('Mau_2').contacts[0].validation,'excluded');
assert.throws(() => previewDraft({...fields,LINK_TAI_LIEU:'https://bad..org'},{}),/HTTPS/);
properties.clear();
for (const fn of [loadAdmin,previewDraft,saveTemplate,sendTest,sendSelected]) assert.throws(() => fn(),/quyền/);
console.log('Admin tests passed');

if (process.argv.includes('--demo')) {
  const script = `<script>
  // Bản demo được tạo bằng node tests/admin.cjs --demo. Dữ liệu chỉ nằm trong bộ nhớ.
  (() => {
    ${mock.toString()}
    const {env,book} = mock();
    const {Session,SpreadsheetApp,PropertiesService,LockService,MailApp,Logger} = env;
    ${code.replace(/const BOOK_ID = '[^']+';/, "const BOOK_ID = '';")}
    setupAdmin_();
    book.getSheetByName('Tong_hop_Email').rows.push(
      ['', 'guest@gmial.com', '05', ''],
      ['CLB Âm nhạc','music@','06',''],
      ['Đội Sáng tạo','team@example.org','07',''],
      ['Đội Sáng tạo (cũ)','TEAM@example.org','08',''],
      ['CLB Mỹ thuật','art@example.org','09','ĐÃ GỬI THÀNH CÔNG']
    );
    const first = book.getSheetByName(FIRST_TEMPLATE);
    const copy = book.insertSheet('Mau_Su_kien_moi');
    copy.rows.push(...structuredClone(first.rows));
    copy.rows[3][1] = 'Sự kiện mới';
    copy.rows[1][1] = 'Thư mời tham dự {{TEN_SU_KIEN}}';
    copy.rows[2][1] = [
      'Kính gửi {{TEN_DON_VI}},',
      '{{BAN_TO_CHUC}} trân trọng kính mời Quý Đơn vị tham dự {{TEN_SU_KIEN}}.',
      '{{MO_TA}}',
      'Chủ đề: {{CHU_DE}}',
      '{{KHUNG_THOI_GIAN}}',
      '{{NUT_TAI_LIEU}}',
      'Trân trọng.'
    ].join('\\n\\n');
    window.demoApi = async (method,...args) => {
      const result = {loadAdmin,saveTemplate,previewDraft,sendTest,sendSelected}[method](...args);
      return method.startsWith('send') ? 'Đã mô phỏng thao tác. Không gửi email thật.' : result;
    };
  })();
  </script>`;
  fs.writeFileSync(path.join(root,'admin-preview.html'), html.replace('<!-- demo -->', () => script));
}
