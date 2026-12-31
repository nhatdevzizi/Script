// Dự án Apps Script riêng. Chạy setupAdmin_ trong trình soạn thảo trước khi triển khai.
const BOOK_ID = '1FAXvxuOblnSv4o33SGLamyhYhYKM7JR8s0sI8rzsMxw';
const FIRST_TEMPLATE = 'Mau_IDEA_2026';
const LOG_TAB = 'Admin_Log';
const LIMIT = 3;
const LOG_HEADER = ['Thời gian', 'ID trang mẫu', 'Email', 'Đơn vị', 'Trạng thái', 'Ghi chú', 'Admin', 'Tiêu đề'];

// Cột A là khóa cố định. Được phép bổ sung biến ở cuối bảng.
const FIELDS = [
  ['TIEU_DE', 'Tiêu đề email', '[{{TEN_SU_KIEN}}] Thư ngỏ hỗ trợ truyền thông'],
  ['NOI_DUNG', 'Nội dung thư', `Kính gửi {{TEN_DON_VI}},

{{BAN_TO_CHUC}} trân trọng mời Quý Đơn vị đồng hành cùng {{TEN_SU_KIEN}} – {{MO_TA}}.

Với chủ đề “{{CHU_DE}}”, cuộc thi khuyến khích sinh viên phát triển ý tưởng kinh doanh có tính ứng dụng.

Chúng tôi mong Quý Đơn vị **hỗ trợ truyền thông cho chương trình** bằng cách chia sẻ thông tin cuộc thi tới cộng đồng sinh viên.

{{KHUNG_THOI_GIAN}}
{{NUT_TAI_LIEU}}

Cảm ơn Quý Đơn vị đã dành thời gian xem thư. Chúng tôi mong nhận được phản hồi từ Quý Đơn vị.

Trân trọng,
Ban Tổ chức {{TEN_SU_KIEN}}`],
  ['TEN_SU_KIEN', 'Tên sự kiện', 'IDEA HUNTING 2026'],
  ['BAN_TO_CHUC', 'Ban tổ chức', 'CLB Kinh doanh và Khởi nghiệp Dynamic HANU'],
  ['MO_TA', 'Mô tả sự kiện', 'Cuộc thi tìm kiếm ý tưởng khởi nghiệp'],
  ['CHU_DE', 'Chủ đề', 'KHỞI VIỆT – Khởi nghiệp từ tâm – Nâng tầm giá trị Việt'],
  ['NHAN_THOI_GIAN', 'Tiêu đề khung thời gian', 'Thời gian triển khai truyền thông dự kiến'],
  ['THOI_GIAN', 'Thời gian', '25/12/2026 – 08/01/2027'],
  ['NHAN_TAI_LIEU', 'Tiêu đề khung tài liệu', 'Bộ ấn phẩm và thông tin chương trình'],
  ['TEN_NUT', 'Chữ trên nút', 'Xem tài liệu'],
  ['LINK_TAI_LIEU', 'Liên kết tài liệu (HTTPS)', 'https://drive.google.com/drive/folders/1FSqGkj63J8Stc-Jq84G55UXhm0chRzpz'],
  ['THUONG_HIEU', 'Tên hiển thị trên đầu thư', 'DYNAMIC HANU'],
  ['NGUOI_GUI', 'Tên người gửi', 'Dynamic HANU'],
  ['EMAIL_LIEN_HE', 'Email liên hệ', 'dynamichanu@gmail.com'],
  ['TRANG_CHU', 'Trang liên hệ (HTTPS)', 'https://www.facebook.com/dynamichanu/'],
  ['LOGO', 'Đường dẫn logo (HTTPS)', 'https://lh3.googleusercontent.com/d/1kfECQLn17spqObL9V_MBdEogj-0whBUI'],
  ['KHOA', 'Đơn vị trực thuộc', 'Faculty of Management and Tourism'],
  ['DIA_CHI', 'Địa chỉ', 'Hanoi University, km9 Nguyen Trai st, Hanoi'],
  ['KHAU_HIEU', 'Khẩu hiệu', 'Spark ideas, Start here'],
  ['SHEET_LIEN_HE', 'Tên trang danh sách người nhận', 'Tong_hop_Email']
];

function setupAdmin_() {
  const user = Session.getActiveUser().getEmail();
  if (!user) throw new Error('Không xác định được tài khoản Google.');
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ADMIN_EMAILS')) props.setProperty('ADMIN_EMAILS', user);
  const book = SpreadsheetApp.openById(BOOK_ID);
  if (!book.getSheetByName(FIRST_TEMPLATE)) {
    const s = book.insertSheet(FIRST_TEMPLATE);
    const data = [['Mã biến', 'Giá trị', 'Nhãn trên dashboard']].concat(FIELDS.map(([key, label, value]) => [key, value, label]));
    s.getRange(1, 1, data.length, 3).setNumberFormat('@').setValues(data).setWrap(true);
    s.setFrozenRows(1);
    s.setColumnWidth(1, 190);
    s.setColumnWidth(2, 540);
    s.setColumnWidth(3, 260);
    s.getRange('A1:C1').setBackground('#1755d9').setFontColor('#ffffff');
  }
  if (!book.getSheetByName(LOG_TAB)) {
    const log = book.insertSheet(LOG_TAB);
    log.appendRow(LOG_HEADER);
    log.setFrozenRows(1);
  }
  Logger.log('Đã khởi tạo. Hạn mức gửi còn lại: ' + MailApp.getRemainingDailyQuota());
}

function admin_() {
  const user = Session.getActiveUser().getEmail().trim().toLowerCase();
  const list = PropertiesService.getScriptProperties().getProperty('ADMIN_EMAILS') || '';
  if (!user || !list.toLowerCase().split(/[\s,;]+/).includes(user)) {
    throw new Error('Tài khoản chưa có quyền quản trị. Kiểm tra ADMIN_EMAILS.');
  }
  return user;
}

function doGet() {
  admin_();
  return HtmlService.createHtmlOutputFromFile('Admin').setTitle('Dynamic Mail · Quản trị email')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function locked_(action) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) throw new Error('Có thao tác khác đang chạy. Vui lòng thử lại.');
  try { return action(); }
  finally {
    try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  }
}

function key_(v) {
  return String(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase().replace(/Đ/g, 'D').replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

function validEmail_(v) {
  const [local, domain, extra] = v.split('@');
  return v.length <= 254 && local.length <= 64 && extra === undefined &&
    /^[a-z0-9!#$%&'*+/=?^_{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_{|}~-]+)*$/i.test(local) &&
    validDomain_(domain || '');
}

function validDomain_(domain) {
  return domain.length <= 253 && /\.[a-z]{2,}$/i.test(domain) &&
    domain.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}

function template_(name) {
  const book = SpreadsheetApp.openById(BOOK_ID);
  const names = book.getSheets().map(s => s.getName()).filter(n => n.startsWith('Mau_'));
  name = name || (names.includes(FIRST_TEMPLATE) ? FIRST_TEMPLATE : names[0]);
  if (!names.includes(name)) throw new Error('Không tìm thấy trang mẫu. Chạy setupAdmin_ hoặc kiểm tra tiền tố Mau_.');
  const sheet = book.getSheetByName(name);
  const data = sheet.getDataRange().getDisplayValues().slice(1);
  if (data.length < FIELDS.length) throw new Error('Trang mẫu thiếu dòng cấu hình.');
  const formulas = sheet.getRange(2, 2, data.length, 1).getFormulas();
  const fields = {}, labels = {}, fixed = [];
  data.forEach(([k, v, label], i) => {
    if (!/^[A-Z][A-Z0-9_]*$/.test(k) || k in fields ||
        ['TEN_DON_VI', 'EMAIL', 'KHUNG_THOI_GIAN', 'NUT_TAI_LIEU'].includes(k) ||
        (i < FIELDS.length && k !== FIELDS[i][0])) {
      throw new Error('Kiểm tra khóa tại ' + name + '!A' + (i + 2) + '. Cần khóa riêng, đúng thứ tự và viết hoa.');
    }
    fields[k] = v || '';
    labels[k] = label || k;
    if (formulas[i][0]) fixed.push(k);
  });
  // Mẫu cũ có thể đã dùng dòng 22 cho biến riêng.
  const optional = { LINK_SHEET: 'Liên kết Google Sheets', DANH_SACH_TAI_LIEU: 'Danh sách tài liệu' };
  for (const k of Object.keys(optional)) {
    if (!(k in fields)) fields[k] = '';
    if (!labels[k]) labels[k] = optional[k];
  }
  return { book, sheet, names, name, fields, labels, fixed, lastRow: data.length + 1, id: String(sheet.getSheetId()) };
}

function contacts_(tpl, fields) {
  const link = fields.LINK_SHEET.trim();
  const name = fields.SHEET_LIEN_HE.trim();
  let source = tpl.book;
  if (link) {
    const match = link.match(/^https:\/\/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)(?:[/?#]\S*)?$/);
    if (!match) throw new Error('Dán liên kết Google Sheets dạng https://docs.google.com/spreadsheets/d/…/edit.');
    try { source = SpreadsheetApp.openById(match[1]); }
    catch (err) { throw new Error('Không mở được bảng tính người nhận. Kiểm tra link và quyền xem của tài khoản admin.'); }
  }
  const gid = link.match(/[?#&]gid=(\d+)(?:[&#]|$)/);
  if (!name && !gid) throw new Error('Nhập tên trang hoặc dán liên kết có gid trong mục Người nhận.');
  const sheet = name ? source.getSheetByName(name) : source.getSheets().find(s => s.getSheetId() === Number(gid[1]));
  if (!sheet || sheet.getName().startsWith('Mau_') || sheet.getName() === LOG_TAB) {
    throw new Error('Kiểm tra tên trang hoặc gid trong mục Người nhận.');
  }
  const tab = sheet.getName();
  const rows = sheet.getDataRange().getDisplayValues();
  const emailKeys = ['EMAIL', 'E_MAIL', 'DIA_CHI_EMAIL'];
  const header = rows.slice(0, 10).findIndex(r => r.some(v => emailKeys.includes(key_(v))));
  if (header < 0) throw new Error('Cần cột Email trong 10 dòng đầu của ' + tab + '.');
  const keys = rows[header].map(key_);
  if (keys.filter(k => emailKeys.includes(k)).length !== 1) throw new Error('Chỉ dùng một cột Email trong ' + tab + '.');
  const emailCol = keys.findIndex(k => emailKeys.includes(k));
  const nameCol = ['TEN_DON_VI', 'TEN_CLB_BAN_KHOA', 'TEN_CLB', 'HO_VA_TEN', 'HO_TEN', 'TEN']
    .map(k => keys.indexOf(k)).find(i => i >= 0);
  const statusCol = keys.findIndex(k => k.startsWith('TRANG_THAI_GUI'));
  const columns = ['TEN_DON_VI', 'EMAIL'];
  const indices = [];
  keys.forEach((k, i) => {
    if (!k || i === nameCol || i === emailCol || i === statusCol) return;
    const alias = 'COT_' + k;
    if (columns.includes(alias) || alias in fields) throw new Error('Trùng biến ' + alias + '. Hãy đổi tên cột hoặc biến.');
    columns.push(alias);
    indices.push(i);
  });
  const list = [], legacySent = new Set();
  rows.slice(header + 1).forEach((r, i) => {
    const email = r[emailCol].trim();
    if (!r.some(value => value.trim())) return;
    const vars = { TEN_DON_VI: (r[nameCol] || '').trim() || 'Quý đơn vị', EMAIL: email };
    indices.forEach((j, n) => vars[columns[n + 2]] = r[j].trim());
    if (tpl.name === FIRST_TEMPLATE && key_(r[statusCol]) === 'DA_GUI_THANH_CONG') {
      legacySent.add(email.toLowerCase());
    }
    list.push({ row: header + i + 2, vars, missingName: !(r[nameCol] || '').trim(), status: '' });
  });
  list.forEach(c => {
    if (legacySent.has(c.vars.EMAIL.toLowerCase())) c.status = 'Đã gửi';
  });
  return { list, columns, tab, sourceUrl: source.getUrl() + '#gid=' + sheet.getSheetId() };
}

// Chỉ lưu kết quả kiểm tra. Khi gửi, dựng lại thư từ dữ liệu mới nhất.
function validator_(list, fields, statuses) {
  const rows = new Map();
  for (const c of list) {
    const email = c.vars.EMAIL.toLowerCase();
    if (!rows.has(email)) rows.set(email, []);
    rows.get(email).push(c.row);
  }
  const suggestions = new Map([
    ['gmial.com','gmail.com'], ['gmai.com','gmail.com'], ['gmal.com','gmail.com'],
    ['gmail.con','gmail.com'], ['hotmial.com','hotmail.com'], ['outlok.com','outlook.com'],
    ['yaho.com','yahoo.com']
  ]);
  return c => {
    const email = c.vars.EMAIL.toLowerCase();
    const status = c.status || statuses.get(email);
    c.status = status || 'Chờ gửi';
    const errors = [], warnings = [];
    let mail;
    if (!email) errors.push('Thiếu email.');
    else if (/[,;]/.test(email) || email.split('@').length > 2) errors.push('Chỉ nhập một địa chỉ mỗi ô.');
    else if (!validEmail_(email)) errors.push('Địa chỉ email sai định dạng.');
    else {
      const suggestion = suggestions.get(email.split('@')[1]);
      if (suggestion) warnings.push('Kiểm tra tên miền. Có phải ' + suggestion + '?');
    }
    try { mail = renderMail_(fields, c.vars); }
    catch (err) { errors.push(err.message); }
    if (c.missingName) warnings.push('Thiếu tên, dùng “Quý đơn vị”.');
    if (status === 'Lỗi') warnings.push('Lần gửi trước bị lỗi. Xác minh thư chưa đi trước khi gửi lại.');
    const excluded = status && status !== 'Lỗi';
    const matches = rows.get(email);
    const duplicate = email && matches.length > 1;
    if (duplicate) {
      const others = matches.slice(0, 6).filter(row => row !== c.row).slice(0, 5);
      const more = matches.length > 6 ? ' và ' + (matches.length - 6) + ' dòng khác' : '';
      warnings.push('Trùng email với dòng ' + others.join(', ') + more + '. Chỉ chọn một dòng.');
    }
    if (excluded) warnings.unshift('Đã xử lý hoặc chưa xác định kết quả. Kiểm tra lịch sử.');
    c.validation = excluded ? 'excluded' : errors.length ? 'invalid' : duplicate ? 'duplicate' : warnings.length ? 'warning' : 'valid';
    c.detail = errors.concat(warnings).join(' ');
    return mail;
  };
}

function history_(tpl) {
  const log = tpl.book.getSheetByName(LOG_TAB);
  if (!log) throw new Error('Thiếu Admin_Log. Chạy lại setupAdmin_.');
  const rows = log.getDataRange().getDisplayValues();
  if (LOG_HEADER.some((v, i) => rows[0][i] !== v)) throw new Error('Sai tiêu đề Admin_Log.');
  const entries = rows.slice(1).filter(r => r[1] === tpl.id).reverse();
  const statuses = new Map();
  entries.forEach(r => {
    const email = r[2].toLowerCase();
    if (!statuses.has(email)) statuses.set(email, r[4]);
  });
  return { log, entries, statuses };
}

function loadAdmin(name) {
  const user = admin_();
  const tpl = template_(name);
  const { names, fields, labels, fixed, sheet, book } = tpl;
  const { entries, statuses } = history_(tpl);
  let contacts = { list: [], columns: ['TEN_DON_VI', 'EMAIL'] }, warning = '';
  try { contacts = contacts_(tpl, fields); }
  catch (err) { warning = err.message; }
  contacts.list.forEach(validator_(contacts.list, fields, statuses));
  return {
    user, names, name: tpl.name, fields, labels, fixed, warning, limit: LIMIT, quota: MailApp.getRemainingDailyQuota(), sourceUrl: contacts.sourceUrl || '',
    url: book.getUrl() + '#gid=' + sheet.getSheetId(),
    contacts: contacts.list, columns: contacts.columns, sourceTab: contacts.tab || '', logs: entries.slice(0, 100)
  };
}

function checkVersion_(tpl, saved) {
  const keys = Object.keys(tpl.fields);
  if (!saved || keys.length !== Object.keys(saved).length || keys.some(k => saved[k] !== tpl.fields[k])) {
    throw new Error('Mẫu trên Sheets đã thay đổi. Hãy sao chép phần đang sửa rồi tải lại.');
  }
}

function saveTemplate(name, saved, draft) {
  admin_();
  return locked_(() => {
    const tpl = template_(name);
    checkVersion_(tpl, saved);
    const changes = [];
    Object.keys(tpl.fields).forEach((k, i) => {
      if (typeof draft[k] !== 'string') throw new Error('Thiếu trường ' + k);
      if (tpl.fields[k] === draft[k]) return;
      if (tpl.fixed.includes(k)) throw new Error(k + ' do công thức trên Sheets quản lý.');
      if (draft[k].length > 49000 || /^\s*=/.test(draft[k])) throw new Error('Kiểm tra độ dài hoặc dấu = đầu trường ' + k);
      tpl.fields[k] = draft[k];
      changes.push([i + 2, k, draft[k]]);
    });
    const { columns } = contacts_(tpl, tpl.fields);
    const sample = {};
    columns.forEach(k => sample[k] = 'Mẫu');
    sample.EMAIL = 'admin@example.org';
    renderMail_(tpl.fields, sample);
    let nextRow = tpl.lastRow + 1;
    changes.forEach(([row, key, value]) => {
      if (row > tpl.lastRow) {
        tpl.sheet.getRange(nextRow++, 1, 1, 3).setNumberFormat('@').setValues([[key, value, tpl.labels[key]]]);
      } else tpl.sheet.getRange(row, 2).setNumberFormat('@').setValue(value);
    });
    SpreadsheetApp.flush();
    return loadAdmin(name);
  });
}

function previewDraft(fields, vars) {
  admin_();
  return renderMail_(fields, vars);
}

function sendTest(draft, vars) {
  const user = admin_();
  const mail = renderMail_(draft, vars);
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Đã hết hạn mức gửi.');
  MailApp.sendEmail({ to: user, name: draft.NGUOI_GUI, subject: '[THỬ] ' + mail.subject, body: mail.text, htmlBody: mail.html });
  return 'Đã gửi bản thử tới ' + user;
}

// Kiểm tra lại nội dung, hàng và trạng thái trong khóa trước khi gửi.
function sendSelected(name, saved, selected, reviewed) {
  const user = admin_();
  return locked_(() => {
    if (!Array.isArray(selected) || !selected.length || selected.length > LIMIT) throw new Error('Số người nhận không hợp lệ.');
    const tpl = template_(name);
    checkVersion_(tpl, saved);
    const { list } = contacts_(tpl, tpl.fields);
    const { log, statuses } = history_(tpl);
    const validate = validator_(list, tpl.fields, statuses);
    const seen = new Set();
    const jobs = selected.map(item => {
      const c = list.find(v => v.row === item.row);
      if (!c || Object.keys(c.vars).some(k => c.vars[k] !== item.vars[k])) throw new Error('Danh sách đã đổi. Hãy tải lại.');
      const email = c.vars.EMAIL.toLowerCase();
      const mail = validate(c);
      if (seen.has(email) || ['invalid','excluded'].includes(c.validation)) {
        throw new Error('Địa chỉ trùng hoặc không thể gửi ở dòng ' + c.row + '. ' + c.detail);
      }
      if (c.validation !== item.validation || c.detail !== item.detail) {
        throw new Error('Kết quả kiểm tra đã đổi. Hãy tải lại.');
      }
      if (c.validation !== 'valid' && reviewed !== true) throw new Error('Hãy xác nhận cảnh báo trước khi gửi.');
      seen.add(email);
      return { vars: c.vars, mail };
    });
    if (MailApp.getRemainingDailyQuota() < jobs.length) throw new Error('Hạn mức gửi còn lại không đủ cho lượt này.');
    let sent = 0;
    for (const { vars, mail } of jobs) {
      const literal = s => /^\s*=/.test(s) ? "'" + s : s;
      log.appendRow([new Date(), tpl.id, literal(vars.EMAIL), literal(vars.TEN_DON_VI),
        'Đang gửi', '', user, literal(mail.subject)]);
      SpreadsheetApp.flush();
      const state = log.getRange(log.getLastRow(), 5, 1, 2);
      try {
        MailApp.sendEmail({ to: vars.EMAIL, name: tpl.fields.NGUOI_GUI, subject: mail.subject, body: mail.text, htmlBody: mail.html });
      } catch (err) {
        state.setValues([['Lỗi', literal(String(err.message || err))]]);
        continue;
      }
      state.setValues([['Đã gửi', '']]);
      sent++;
    }
    return 'Đã gửi ' + sent + '/' + jobs.length + ' email.' + (sent < jobs.length ? ' Kiểm tra mục Lịch sử.' : '');
  });
}

// Chỉ xử lý định dạng của mẫu. Giá trị từ Sheets luôn là văn bản thuần.
function renderMail_(f, vars) {
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  function url(s) {
    const match = s.match(/^https:\/\/([a-z0-9.-]+)(?::(\d+))?(?:[/?#][^\s<>"'\\]*)?$/i);
    if (!match || !validDomain_(match[1]) || Number(match[2]) > 65535) {
      throw new Error('Liên kết phải dùng HTTPS và không có khoảng trắng.');
    }
    return esc(s);
  }
  for (const k of ['TIEU_DE','NOI_DUNG','TEN_SU_KIEN','NGUOI_GUI','EMAIL_LIEN_HE']) {
    if (!f[k].trim()) throw new Error('Vui lòng điền ' + k + '.');
  }
  if (!validEmail_(f.EMAIL_LIEN_HE)) throw new Error('Email liên hệ chưa hợp lệ.');
  [f.LOGO, f.TRANG_CHU, f.LINK_TAI_LIEU].filter(Boolean).forEach(url);
  const values = Object.assign({}, f, vars);
  ['TIEU_DE','NOI_DUNG','SHEET_LIEN_HE','LINK_SHEET'].forEach(k => delete values[k]);
  function merge(s, html) {
    const pattern = /\{\{\s*([a-z][a-z0-9_]*)\s*\}\}/gi;
    if (/\{\{|\}\}/.test(s.replace(pattern, ''))) throw new Error('Kiểm tra cú pháp {{TEN_BIEN}}.');
    return (html ? esc(s) : s).replace(pattern, (_, raw) => {
      const k = raw.toUpperCase();
      if (!Object.prototype.hasOwnProperty.call(values, k)) {
        throw new Error('Không tìm thấy biến {{' + k + '}}. Hai khối thời gian và tài liệu cần nằm trên dòng riêng.');
      }
      const v = values[k];
      if (!String(v).trim()) throw new Error('Thiếu giá trị cho {{' + k + '}}.');
      if (!html) return v;
      const text = esc(v).replace(/\r?\n/g, '<br>');
      if (k === 'BAN_TO_CHUC') return '<strong style="color:#182639;">' + text + '</strong>';
      return '<strong style="color:#00639e;">' + text + '</strong>';
    });
  }
  const subject = merge(f.TIEU_DE, false).trim();
  if (/[\r\n]/.test(subject + f.NGUOI_GUI) || subject.length > 240) throw new Error('Kiểm tra xuống dòng hoặc độ dài tiêu đề (tối đa 240 ký tự).');
  const prefix = '[' + f.TEN_SU_KIEN + ']';
  const title = subject.startsWith(prefix) ? subject.slice(prefix.length).trim() : subject;
  const brand = f.THUONG_HIEU.trim().split(/\s+/);
  const eventHeading = f.TEN_SU_KIEN.trim().split(/\s+/).map((word, i) =>
    i === 1 ? '<span style="color:#00639e;">' + esc(word) + '</span>' : esc(word)).join(' ');
  function inline(line) {
    const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/gi;
    let result = '', last = 0, part;
    while ((part = re.exec(line))) {
      result += merge(line.slice(last, part.index), true);
      if (part[1]) result += '<strong style="color:#00639e;">' + merge(part[1], true) + '</strong>';
      else if (part[2]) result += '<em>' + merge(part[2], true) + '</em>';
      else result += '<a href="' + url(merge(part[4], false)) + '">' + merge(part[3], true) + '</a>';
      last = re.lastIndex;
    }
    return result + merge(line.slice(last), true);
  }
  const lines = f.NOI_DUNG.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const timeTag = /^\{\{\s*KHUNG_THOI_GIAN\s*\}\}$/i;
  const docsTag = /^\{\{\s*NUT_TAI_LIEU\s*\}\}$/i;
  const showTime = f.THOI_GIAN.trim() && lines.some(line => timeTag.test(line));
  const showDocs = f.LINK_TAI_LIEU && lines.some(line => docsTag.test(line));
  function detailsCard() {
    if (!showTime && !showDocs) return '';
    const time = showTime ? `<div style="color:#00639e;font-size:13px;font-weight:bold;letter-spacing:0.7px;text-transform:uppercase;">${esc(f.NHAN_THOI_GIAN)}</div>
        <div style="margin-top:8px;color:#17243b;font-size:22px;font-weight:bold;line-height:1.4;">${esc(f.THOI_GIAN)}</div>` : '';
    const items = (f.DANH_SACH_TAI_LIEU || '').split(/\r?\n/)
      .map(line => line.trim().replace(/^(?:[•–-]\s*|\d+[.)]\s+)/, '').trim()).filter(Boolean);
    const list = items.length ? '<ul style="margin:10px 0 18px;padding-left:21px;color:#354155;font-size:16px;line-height:1.6;">' +
      items.map(item => '<li style="margin:4px 0;">' + esc(item) + '</li>').join('') + '</ul>' : '';
    const divider = showTime ? 'margin-top:18px;padding-top:18px;border-top:1px solid #cce3ef;' : '';
    const docs = showDocs ? `<div style="font-size:18px;font-weight:bold;color:#17243b;${divider}">${esc(f.NHAN_TAI_LIEU)}</div>${list}
        <div style="margin-top:12px;"><a href="${url(f.LINK_TAI_LIEU)}" style="display:inline-block;background-color:#00639e;color:#fff;text-decoration:none;border-radius:32px;padding:12px 24px;font-size:16px;font-weight:bold;line-height:22px;">${esc(f.TEN_NUT || 'Xem tài liệu')}</a></div>` : '';
    return `<div class="hanu-details" style="text-align:left;margin:24px 0;padding:22px 5%;background-color:#f3f9fc;border:1px solid #cce3ef;border-left:4px solid #FFA100;border-radius:16px;">${time}${docs}</div>`;
  }
  // Các mẫu cũ vẫn dùng hai biến. Chỉ hiển thị một khung ở vị trí đầu tiên.
  let inserted = false;
  const content = lines.map(line => {
    if (timeTag.test(line) || docsTag.test(line)) {
      if (inserted) return '';
      inserted = true;
      return detailsCard();
    }
    return '<p style="margin:0 0 16px;">' + inline(line) + '</p>';
  }).join('');
  if (!content) throw new Error('Nội dung sau khi thay biến đang trống.');
  const signature = `
    <table class="hanu-signature" role="presentation" cellpadding="0" cellspacing="0" border="0"
      width="100%" style="width:100%;max-width:620px;table-layout:fixed;border-collapse:collapse;margin-top:12px;font-family:'Times New Roman',Times,serif;">
      <tr>
        <td width="26%" align="center" valign="top" style="font-family:'Times New Roman',Times,serif;padding:0 4px 6px;font-size:21px;line-height:28px;color:#00639e;font-weight:bold;">${esc(brand[0])}</td>
        <td valign="top" style="font-family:'Times New Roman',Times,serif;padding:0 0 6px 2px;font-size:20px;line-height:28px;color:#222;">
          Email: <a href="mailto:${esc(f.EMAIL_LIEN_HE)}" style="font-family:'Times New Roman',Times,serif;font-size:18px;color:#00639e;text-decoration:underline;overflow-wrap:anywhere;word-break:break-word;">${esc(f.EMAIL_LIEN_HE)}</a>
        </td>
      </tr>
      <tr>
        <td width="26%" align="center" valign="top" style="font-family:'Times New Roman',Times,serif;padding:0 4px 28px;font-size:21px;line-height:28px;color:#00639e;font-weight:bold;">${esc(brand.slice(1).join(' '))}</td>
        <td valign="top" style="font-family:'Times New Roman',Times,serif;padding:0 0 28px 2px;font-size:20px;line-height:28px;color:#222;">
          ${f.TRANG_CHU ? `Page: <a href="${esc(f.TRANG_CHU)}" style="font-family:'Times New Roman',Times,serif;font-size:18px;color:#00639e;text-decoration:underline;overflow-wrap:anywhere;word-break:break-word;">${esc(f.TRANG_CHU)}</a>` : ''}
        </td>
      </tr>
      <tr>
        <td width="26%" valign="middle" align="center" style="font-family:'Times New Roman',Times,serif;padding:0 4px;">
          ${f.LOGO ? `<img src="${esc(f.LOGO)}" width="110" alt="${esc(f.THUONG_HIEU)}"
            style="display:block;width:110px;max-width:100%;height:auto;border:0;">` : ''}
        </td>
        <td valign="middle" style="font-family:'Times New Roman',Times,serif;vertical-align:middle;border-left:3px solid #FFA100;padding:6px 0 6px 10px;">
          <div style="font-size:20px;line-height:24px;font-weight:bold;color:#000;">${esc(f.KHOA)}</div>
          <div style="font-size:16px;line-height:22px;color:#444;">${esc(f.DIA_CHI)}</div>
          <div style="font-size:20px;line-height:24px;font-weight:bold;color:#00639e;padding-top:20px;">${esc(f.KHAU_HIEU)}</div>
        </td>
      </tr>
    </table>`;

  const html = `<div style="width:100%;background:#f4f7fb;">
    <style>
      .hanu-body p{margin:0 0 16px;padding:0;}
      .hanu-body a{color:#00639e;}
      @media screen and (max-width:520px){
        .hanu-outer{padding:10px 4px!important;}
        .hanu-main{padding:26px 16px!important;}
        .hanu-title{font-size:23px!important;}
        .hanu-signature td:first-child{width:32%!important;font-size:14px!important;}
        .hanu-signature a{font-size:15px!important;word-break:break-all!important;}
      }
    </style>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f4f7fb">
      <tr><td class="hanu-outer" align="center" style="padding:32px 12px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#ffffff"
          style="width:100%;max-width:708px;margin:0 auto;border:1px solid #e2e7ef;border-radius:20px;border-spacing:0;table-layout:fixed;">
          <tr><td style="height:6px;line-height:6px;font-size:1px;background-color:#00639e;background-image:linear-gradient(90deg,#00639e,#00639e 58%,#FFA100 100%);border-radius:20px 20px 0 0;">&nbsp;</td></tr>
          <tr><td class="hanu-main" align="left" style="padding:40px 6%;font-family:Arial,Helvetica,sans-serif;overflow-wrap:anywhere;word-wrap:break-word;">
            <div style="text-align:center;margin:0 0 34px;">
              <div style="font-size:12px;line-height:18px;font-weight:bold;letter-spacing:2.5px;color:#00639e;">${esc(f.THUONG_HIEU)}</div>
              <div style="font-size:32px;line-height:1.2;font-weight:bold;letter-spacing:-1px;color:#142440;margin:8px 0;">${eventHeading}</div>
            </div>
            ${title ? '<h1 class="hanu-title" style="margin:0 0 22px;font-size:27px;line-height:1.3;color:#172134;">' + esc(title) + '</h1>' : ''}
            <div class="hanu-body" style="font-size:16px;line-height:1.65;color:#354155;">${content}</div>
            <div style="margin-top:30px;padding-top:12px;border-top:1px solid #e0e6f0;">${signature}</div>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </div>`;
  const text = html.replace(/<style>[\s\S]*?<\/style>/gi, '')
    .replace(/<li\b[^>]*>/gi, '\n• ').replace(/<\/ul>/gi, '\n')
    .replace(/<a href="(https:[^"]+)"[^>]*>(.*?)<\/a>/gi, (_, link, label) => label === link ? label : label + ' (' + link + ')')
    .replace(/<\/(?:p|h1|tr|div)>|<br>/gi, '\n').replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
    .replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (/\{\{|\}\}/.test(subject + '\n' + html)) throw new Error('Thư còn biến chưa thay thế.');
  return { html, subject, text };
}
