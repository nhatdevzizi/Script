// Chạy sau node tests/admin.cjs --demo. Cần Playwright và Edge hoặc Chromium.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const os = require('node:os');
(async () => {
  const browser = await chromium.launch(process.platform === 'win32' ? {channel:'msedge'} : {});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    await page.route('https://**/*',route => route.abort());
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(4000);
    await page.goto(pathToFileURL(path.join(__dirname,'../admin-preview.html')).href);
    const frame = page.frameLocator('#frame');
    await frame.getByText('Ban Chủ nhiệm CLB',{exact:true}).waitFor();
    const screenshot = async name => {
      await page.waitForTimeout(450);
      const file = path.join(os.tmpdir(),name+'.png');
      await page.screenshot({path:file,fullPage:true});
      console.log(file);
    };
    await screenshot('admin-wide');
    await page.selectOption('#person',{index:1});
    await frame.getByText('CLB Truyền thông',{exact:true}).waitFor();
    await page.click('[data-tab=event]');
    assert.equal(await page.locator('#SHEET_LIEN_HE').isVisible(),false);
    await page.fill('#field-TEN_SU_KIEN','DYNAMIC 2027');
    await frame.getByText('2027',{exact:true}).waitFor();
    await page.click('[data-tab=body]');
    await page.fill('#TIEU_DE','Thư mời ');
    await page.click('#variables');
    await page.click('#choices button');
    await frame.locator('h1').getByText('Thư mời CLB Truyền thông').waitFor();
    await page.click('#save');
    await page.click('#phone');
    await page.click('#test');
    await page.click('#ok');
    await page.click('[data-view=contacts]');
    await page.fill('#LINK_SHEET','https://docs.google.com/spreadsheets/d/demo/edit#gid=0');
    assert.equal(await page.inputValue('#SHEET_LIEN_HE'),'');
    await page.click('#save');
    await page.getByText('Minh Anh',{exact:true}).waitFor();
    await page.fill('#LINK_SHEET','');
    await page.click('#save');
    await page.check('#rows input[aria-label="clb@example.org"]');
    await page.click('#send');
    await page.click('#ok');
    await page.click('[data-view=history]');
    await page.getByText('Đã gửi',{exact:true}).waitFor();
    await page.click('[data-view=editor]');
    await page.selectOption('#event',{index:1});
    await page.locator('#title').getByText('Sự kiện mới',{exact:true}).waitFor();
    await page.click('[data-tab=event]');
    const edits = {MO_TA:'Ngày hội sáng tạo',CHU_DE:'Cùng phát triển',NHAN_THOI_GIAN:'Giờ mở cửa',
      THOI_GIAN:'08h30',NHAN_TAI_LIEU:'Lịch chương trình',DANH_SACH_TAI_LIEU:'Thể lệ',TEN_NUT:'Xem lịch',LINK_TAI_LIEU:'https://example.org/lich'};
    for (const [key,value] of Object.entries(edits)) await page.fill('#field-'+key,value);
    const button = frame.locator('.hanu-body a[href="https://example.org/lich"]');
    await button.waitFor();
    for (const text of Object.values(edits).slice(0,-1)) assert.ok((await frame.locator('.hanu-body').textContent()).includes(text),text);
    await page.click('#save');
    await page.click('#refresh');
    await button.waitFor();
    await frame.locator('.hanu-details li').getByText('Thể lệ',{exact:true}).waitFor();
    assert.equal(await frame.locator('.hanu-details').count(),1);
    assert.equal(await page.inputValue('#field-DANH_SACH_TAI_LIEU'),'Thể lệ');
    const bullets = page.getByLabel('Gạch đầu dòng trong khung tài liệu');
    assert.equal(await bullets.inputValue(),'Thể lệ');
    const items = ['Thể lệ','Bộ nhận diện','Lịch truyền thông'];
    await bullets.fill(items.join('\n'));
    await frame.locator('.hanu-details ul + div a').waitFor();
    await frame.getByText('Lịch truyền thông',{exact:true}).waitFor();
    assert.deepEqual(await frame.locator('.hanu-details li').allTextContents(),items);
    await page.click('#save');
    await page.click('#refresh');
    assert.equal(await bullets.inputValue(),items.join('\n'));
    await page.click('[data-tab=body]');
    assert.equal(await bullets.isVisible(),false);
    assert.ok((await page.inputValue('#NOI_DUNG')).includes('{{NUT_TAI_LIEU}}'));
    await page.fill('#NOI_DUNG','Kính gửi {{TEN_DON_VI}},\n\nTrân trọng.');
    await page.click('[data-tab=event]');
    await page.locator('.field').filter({has:page.locator('#field-TEN_NUT')}).getByRole('button').click();
    await button.waitFor();
    await page.click('[data-tab=body]');
    assert.equal(await page.inputValue('#NOI_DUNG'),'Kính gửi {{TEN_DON_VI}},\n\n{{NUT_TAI_LIEU}}\n\nTrân trọng.');
    await page.locator('#NOI_DUNG').press('Control+End');
    await page.locator('#shortcuts button').first().click({clickCount:2});
    assert.equal((await page.inputValue('#NOI_DUNG')).split('{{TEN_DON_VI}}').length,3);
    await page.click('#save');
    await page.reload();
    await frame.getByText('Ban Chủ nhiệm CLB',{exact:true}).waitFor();
    for (const width of [1024,768,390,320]) {
      await page.setViewportSize({width,height:820});
      const overflow = await page.evaluate(() => document.body.scrollWidth - innerWidth);
      assert.equal(overflow,0,'overflow at '+width);
      if (width === 390) {
        await page.locator('#frame').scrollIntoViewIfNeeded();
        await frame.getByText('Ban Chủ nhiệm CLB',{exact:true}).waitFor();
        await screenshot('admin-mobile');
      }
    }
    assert.deepEqual(errors,[]);
    console.log('UI tests passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(e);process.exitCode=1; });
