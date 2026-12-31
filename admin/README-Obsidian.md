---
aliases:
  - Dynamic Mail Admin
  - Dynamic Mail Operations
tags:
  - dynamic-mail
  - apps-script
  - operations
---

# Dynamic Mail · Vận hành kỹ thuật và cải tiến

Dành cho người quản lý Apps Script, dữ liệu và phiên bản triển khai. Khi bàn giao cho người gửi thư, chia sẻ [hướng dẫn sử dụng](README.md) cùng URL sản xuất.

## Mục lục

- [[#Kiến trúc và phạm vi]]
- [[#Triển khai lần đầu]]
- [[#Quản lý tài khoản]]
- [[#Cấu trúc dữ liệu]]
  - [[#Nguồn người nhận]]
  - [[#Trang mẫu]]
  - [[#Nhật ký gửi]]
- [[#Vận hành và xử lý sự cố]]
- [[#Kiểm thử và phát hành]]
- [[#Hướng cải tiến]]

## Kiến trúc và phạm vi

```text
Script/
├── admin/
│   ├── Code.gs             API, kiểm tra quyền, Sheets, kết xuất thư, MailApp
│   ├── Admin.html          Dashboard và các lệnh google.script.run
│   └── appsscript.json     V8, múi giờ, OAuth và quyền Web App
├── tests/
│   ├── admin.cjs           Kiểm thử logic và tạo bản demo
│   └── ui.cjs              Kiểm thử trình duyệt bằng Playwright
└── admin-preview.html      Bản demo sinh từ mã nguồn và dịch vụ giả lập
```

Chỉ triển khai [Code.gs](Code.gs), [Admin.html](Admin.html) và [appsscript.json](appsscript.json) trong dự án admin riêng. Các tệp `ma.gs.txt`, `index.html` và `appscript.json` ở thư mục gốc thuộc ứng dụng cũ. Hai ứng dụng có `doGet` riêng và không dùng chung cơ chế chống gửi trùng.

```mermaid
flowchart TD
    UI[Admin.html] -->|Mỗi yêu cầu| Auth[admin_]
    Auth -->|Đọc và lưu| Config[(BOOK_ID / Mau_*)]
    Auth -->|Xem trước hoặc gửi thử| Draft[Bản nháp và dữ liệu đang xem]
    Auth -->|Gửi thật| Send[sendSelected]
    Config -->|Mẫu đã lưu| Send
    Contacts[(Trang người nhận)] -->|Đọc lại từng dòng| Send
    Log[(Admin_Log)] -->|Trạng thái gần nhất| Send
    Draft --> Render[renderMail_]
    Send --> Render
    Render --> Preview[Xem trước]
    Render --> Mail[MailApp]
    Send -->|Ghi trước và sau khi gọi MailApp| Log
```

## Triển khai lần đầu

1. Tạo dự án riêng tại [Apps Script](https://script.google.com/). Đặt tên dễ phân biệt môi trường thử nghiệm và sản xuất.
2. Chép ba tệp triển khai. Tạo tệp HTML tên `Admin` đúng chữ hoa. Trong **Project Settings**, bật hiển thị `appsscript.json` để thay manifest.
3. Kiểm tra `BOOK_ID` trong `Code.gs`. Giá trị mặc định trỏ đến bảng tính của ứng dụng cũ. Tạo hoặc kiểm tra trang `Tong_hop_Email` theo [mẫu danh sách người nhận](#nguồn-người-nhận). Khi thử nghiệm, dùng bảng tính riêng và địa chỉ do đội vận hành kiểm soát.
4. Chạy `setupAdmin_` bằng tài khoản quản trị trong trình soạn thảo. Cấp quyền Sheets, gửi email và nhận diện tài khoản. Hàm tạo `Mau_IDEA_2026` và `Admin_Log` nếu thiếu, đặt `ADMIN_EMAILS` nếu chưa có giá trị và đọc hạn mức gửi. Hàm không gửi thư, không tạo danh sách người nhận và không nâng cấp cấu trúc trang đã tồn tại.
5. Kiểm tra **Project Settings → Script properties**. Xác nhận `ADMIN_EMAILS` chứa địa chỉ của tài khoản triển khai. Kiểm tra quyền theo mục tiếp theo.
6. Chọn **Deploy → New deployment → Web app**. Chọn chạy bằng tài khoản truy cập. Ban đầu giới hạn quyền cho chính mình. Ghi lại URL `/exec`, phiên bản, người triển khai và bảng tính đang dùng.
7. Mở URL bằng tài khoản được phép. Trong **Người nhận**, kiểm tra nguồn, sau đó lưu và thử gửi về chính mình. Kiểm tra tên hiển thị, địa chỉ gửi thực tế, logo và quyền mở tài liệu.
8. Trước khi bàn giao, kiểm tra tài khoản ngoài danh sách bị từ chối. Nếu cần thử luồng gửi thật, dùng mẫu thử tách biệt và chỉ chọn địa chỉ nội bộ đã được phép.

Mẫu ban đầu lấy nội dung minh họa từ `email-preview.html` và liên kết Drive của ứng dụng cũ. Script không nhập nội dung đã lưu ở `Cau_hinh_Email!B3`. Kiểm tra lại ngày, tài liệu và chữ ký trước chiến dịch đầu tiên.

## Quản lý tài khoản

| Phạm vi | `webapp.access` | `webapp.executeAs` |
|---|---|---|
| Một người vận hành, mặc định trong mã | `MYSELF` | `USER_ACCESSING` |
| Nhiều admin cùng miền Workspace | `DOMAIN` | `USER_ACCESSING` |
| Admin thuộc nhiều miền, nếu chính sách cho phép | `ANYONE` | `USER_ACCESSING` |

Cấu hình triển khai phải cho phép tài khoản truy cập trước khi `admin_()` kiểm tra `ADMIN_EMAILS`. Chỉ thêm email vào thuộc tính khi vẫn giữ `MYSELF` sẽ không cấp quyền cho người thứ hai. Không bật truy cập ẩn danh. Đối chiếu [quyền Web App](https://developers.google.com/apps-script/manifest/web-app-api-executable) và [Session.getActiveUser](https://developers.google.com/apps-script/reference/base/session).

- **Thêm admin**. Cập nhật `ADMIN_EMAILS` trong Script properties, ví dụ `admin1@example.org,admin2@example.org`. Cấp quyền sửa bảng tính chính và quyền xem bảng tính ngoài. Không cần cấp quyền sửa mã cho người chỉ gửi thư.
- **Thu hồi quyền**. Xóa địa chỉ khỏi `ADMIN_EMAILS`. Kiểm tra và thu hồi riêng quyền trực tiếp trên Sheets, Drive và dự án Apps Script nếu không còn cần.
- **Danh tính gửi**. MailApp dùng tài khoản truy cập và hạn mức của tài khoản đó. B14 chỉ đổi tên hiển thị. B15 là địa chỉ trong chữ ký. Nếu cần hộp thư chung, thiết kế và kiểm thử lại xác thực trước khi đổi danh tính thực thi.
- **Dữ liệu**. Admin có quyền sửa bảng tính chính có thể sửa trực tiếp mẫu và nhật ký. `contacts_` đưa cả các cột bổ sung về trình duyệt. Chỉ dùng trang chứa dữ liệu cần cho chiến dịch.

## Cấu trúc dữ liệu

Theo cấu hình mặc định, bảng tính chính (`BOOK_ID`) có ba trang. Bạn chỉ cần chuẩn bị danh sách người nhận rồi chạy `setupAdmin_()` một lần trong Apps Script.

| Tên trang | Dữ liệu | Ai tạo và cập nhật |
|---|---|---|
| `Tong_hop_Email` | Mỗi dòng tương ứng với một người nhận | Nhóm phụ trách danh sách nhập và cập nhật |
| `Mau_IDEA_2026` | Tiêu đề, nội dung, chữ ký và nguồn người nhận | `setupAdmin_()` tạo nếu thiếu. Admin chỉnh trên dashboard hoặc trong cột B |
| `Admin_Log` | Lịch sử gửi thật và trạng thái dùng để ngăn gửi trùng | `setupAdmin_()` tạo nếu thiếu. `sendSelected` ghi kết quả |

### Nguồn người nhận

Đặt tiêu đề ở dòng 1 của `Tong_hop_Email`. Chỉ **Email** là bắt buộc. Nên có thêm **Tên đơn vị** để cá nhân hóa lời chào. Có thể đổi thứ tự các cột.

| Tên đơn vị | Email |
|---|---|
| CLB Truyền thông HANU | media@example.org |
| Đoàn Thanh niên | youth@example.org |

Nếu cần phân nhóm hoặc theo dõi người phụ trách, có thể mở rộng cùng trang như sau.

| STT | Tên đơn vị | Email | Người phụ trách | Phân loại | Ghi chú |
|---|---|---|---|---|---|
| 1 | CLB Truyền thông HANU | media@example.org | Minh Anh | CLB | Liên hệ buổi sáng |
| 2 | Đoàn Thanh niên | youth@example.org | Hoàng Nam | Đoàn | |

| Cột | Biến trong tiêu đề hoặc nội dung thư | Cách điền |
|---|---|---|
| Email | `{{EMAIL}}` | Một địa chỉ mỗi ô, chỉ dùng một cột email |
| Tên đơn vị | `{{TEN_DON_VI}}` | Nếu thiếu tên, hệ thống cảnh báo và dùng “Quý đơn vị” |
| STT | `{{COT_STT}}` | Tùy chọn |
| Người phụ trách | `{{COT_NGUOI_PHU_TRACH}}` | Tùy chọn |
| Phân loại | `{{COT_PHAN_LOAI}}` | Tùy chọn |
| Ghi chú | `{{COT_GHI_CHU}}` | Tùy chọn |

Điền đủ giá trị cho các biến dùng trong thư. Ví dụ, nếu mẫu có `{{COT_GHI_CHU}}`, dòng của Đoàn Thanh niên ở trên sẽ báo lỗi vì ô **Ghi chú** trống. Không cần tạo cột **Trạng thái gửi**. Script ghi kết quả vào `Admin_Log`.

**Cách script đọc danh sách**

- Nếu `LINK_SHEET` trống, dùng `BOOK_ID`. Nếu có link, lấy ID từ đường dẫn Google Sheets và mở bằng `SpreadsheetApp.openById`. `SHEET_LIEN_HE` được ưu tiên hơn `gid`. Muốn chọn trang theo `gid` trong liên kết, để trống `SHEET_LIEN_HE`. Khi cả hai thiếu, script từ chối đọc. Không dùng trang `Mau_*` hoặc `Admin_Log` làm nguồn.
- `contacts_` tìm hàng đầu tiên chứa `Email`, `E-mail` hoặc `Địa chỉ email` trong 10 dòng đầu. Chỉ bỏ dòng hoàn toàn trống. Dòng có dữ liệu nhưng thiếu email được giữ để báo lỗi.
- Thứ tự ưu tiên tên là `Tên đơn vị` → `Tên CLB / Ban / Khoa` → `Tên CLB` → `Họ và tên` → `Họ tên` → `Tên`.
- `key_` bỏ dấu, đổi Đ thành D, viết hoa, thay chuỗi ký tự ngoài A–Z và 0–9 bằng dấu gạch dưới, rồi bỏ gạch dưới ở hai đầu. Ví dụ `Mã nhóm` thành `{{COT_MA_NHOM}}`. Cột trống tiêu đề bị bỏ qua. Hai cột bổ sung tạo cùng khóa sẽ gây lỗi.
- Xem [bảng mẫu dành cho người nhập liệu](README.md#chuẩn-bị-google-sheets). Đổi nguồn không xóa lịch sử của mẫu. Việc lưu nguồn cũng kiểm tra các biến đang dùng trong nội dung.

### Trang mẫu

Mỗi sự kiện dùng một trang bắt đầu bằng `Mau_`. Ví dụ, nhân bản `Mau_IDEA_2026` thành `Mau_IDEA_2027` hoặc `Mau_Workshop_2027`. Các mẫu có thể dùng chung `Tong_hop_Email` hoặc chọn danh sách riêng trong **Người nhận**. Mỗi bản sao có ID trang mới nên địa chỉ đã gửi ở mẫu gốc vẫn có thể nhận thư từ bản sao. Kiểm tra lại nội dung và danh sách trước khi gửi.

Cột A chứa mã, B chứa giá trị, C chứa nhãn. Giữ đúng thứ tự các khóa `FIELDS` từ dòng 2 đến 21. `template_` đọc giá trị hiển thị và đánh dấu ô B có công thức là chỉ đọc. `saveTemplate` chỉ ghi giá trị đổi, từ chối chuỗi bắt đầu bằng dấu `=` sau khoảng trắng hoặc dài hơn 49.000 ký tự.

Dòng 1 chứa ba tiêu đề `Mã biến`, `Giá trị` và `Nhãn trên dashboard`. Bảng dưới minh họa giá trị ở cột B. Cột **Dòng** chỉ dùng để đối chiếu vị trí trong Sheets.

| Dòng | A — Mã biến | B — Giá trị | C — Nhãn trên dashboard |
|---|---|---|---|
| 2 | `TIEU_DE` | `[{{TEN_SU_KIEN}}] Thư ngỏ` | Tiêu đề email |
| 3 | `NOI_DUNG` | `Kính gửi {{TEN_DON_VI}}, trân trọng mời Quý đơn vị tham dự {{TEN_SU_KIEN}}.` | Nội dung thư |
| 4 | `TEN_SU_KIEN` | IDEA HUNTING 2026 | Tên sự kiện |
| 5 | `BAN_TO_CHUC` | Dynamic HANU | Ban tổ chức |
| 6 | `MO_TA` | Cuộc thi tìm kiếm ý tưởng khởi nghiệp | Mô tả sự kiện |
| 7 | `CHU_DE` | KHỞI VIỆT | Chủ đề |
| 8 | `NHAN_THOI_GIAN` | Thời gian triển khai | Tiêu đề khung thời gian |
| 9 | `THOI_GIAN` | 25/12/2026 – 08/01/2027 | Thời gian |
| 10 | `NHAN_TAI_LIEU` | Bộ ấn phẩm | Tiêu đề khung tài liệu |
| 11 | `TEN_NUT` | Xem tài liệu | Chữ trên nút |
| 12 | `LINK_TAI_LIEU` | `https://example.org/tai-lieu` | Liên kết tài liệu (HTTPS) |
| 13 | `THUONG_HIEU` | DYNAMIC HANU | Tên hiển thị trên đầu thư |
| 14 | `NGUOI_GUI` | Dynamic HANU | Tên người gửi |
| 15 | `EMAIL_LIEN_HE` | contact@example.org | Email liên hệ |
| 16 | `TRANG_CHU` | `https://example.org/` | Trang liên hệ (HTTPS) |
| 17 | `LOGO` | `https://example.org/logo.png` | Đường dẫn logo (HTTPS) |
| 18 | `KHOA` | Faculty of Management and Tourism | Đơn vị trực thuộc |
| 19 | `DIA_CHI` | Hanoi University | Địa chỉ |
| 20 | `KHAU_HIEU` | Spark ideas, Start here | Khẩu hiệu |
| 21 | `SHEET_LIEN_HE` | Tong_hop_Email | Tên trang danh sách người nhận |

Khi lưu lần đầu một liên kết bảng tính ngoài (`LINK_SHEET`) hoặc danh sách tài liệu (`DANH_SACH_TAI_LIEU`), dashboard thêm khóa tương ứng vào cuối trang nếu thiếu. Tra theo mã ở cột A vì dòng 22 có thể đã chứa biến riêng.

Thêm biến chung ở dòng trống kế tiếp, không chừa dòng giữa các khóa. Ví dụ `DIA_DIEM`, `=Su_kien!B5`, `Địa điểm` ở ba cột A, B, C. Dùng `{{DIA_DIEM}}` trong thư. Nếu Sheets đang định dạng ô là văn bản, đổi sang tự động trước khi nhập công thức và xác nhận ô hiển thị kết quả.

Mã phải khớp `^[A-Z][A-Z0-9_]*$` và duy nhất. Tránh tiền tố `COT_` dành cho cột liên hệ. Các khóa `EMAIL`, `TEN_DON_VI`, `KHUNG_THOI_GIAN` và `NUT_TAI_LIEU` được dành riêng.

### Nội dung thư

`renderMail_` dùng chung cho xem trước, gửi thử và gửi thật. Giá trị biến được thay một lần. HTML nhập trực tiếp được mã hóa thành văn bản. Hỗ trợ `**đậm**`, `*nghiêng*` và `[nhãn](https://example.org)`. Hai khối thời gian và tài liệu phải nằm trên dòng riêng. B9 hoặc B12 trống sẽ ẩn khối tương ứng. Tiêu đề sau khi thay biến tối đa 240 ký tự.

Mỗi dòng trong `DANH_SACH_TAI_LIEU` tạo một mục trong danh sách. `renderMail_` gộp hai biến khối tại vị trí biến đầu tiên. Chỉ hiện đường phân cách khi có cả thời gian và tài liệu.

### Nhật ký gửi

`Admin_Log` dùng đúng tám tiêu đề ở dòng 1 theo thứ tự dưới đây. Hai dòng dữ liệu chỉ để minh họa.

| Thời gian | ID trang mẫu | Email | Đơn vị | Trạng thái | Ghi chú | Admin | Tiêu đề |
|---|---|---|---|---|---|---|---|
| 31/12/2026 09:00 | 123456 | media@example.org | CLB Truyền thông HANU | Đã gửi | | admin@example.org | [IDEA HUNTING 2026] Thư ngỏ |
| 31/12/2026 09:01 | 123456 | youth@example.org | Đoàn Thanh niên | Lỗi | Vượt hạn mức gửi | admin@example.org | [IDEA HUNTING 2026] Thư ngỏ |

`history_` đọc từ cuối bảng để tìm trạng thái gần nhất theo ID trang và email viết thường. Giao diện chỉ hiển thị 100 dòng gần nhất của mẫu. **Giữ nguyên thứ tự vật lý của nhật ký.** Dùng bản sao để phân tích hoặc sắp xếp.

## Vận hành và xử lý sự cố

`validator_` nhóm email đã cắt khoảng trắng, không phân biệt hoa thường. Khi tải, mỗi dòng được dựng thư để kiểm tra biến và nội dung. Thứ tự ưu tiên là loại trừ, lỗi, trùng lặp, cảnh báo rồi hợp lệ. `validation` và `detail` được tính lại khi gửi. Nếu kết quả thay đổi, cần tải lại. Cảnh báo và dòng trùng cần `reviewed === true`. Không ghi kết quả kiểm tra vào Sheets. Không kiểm tra DNS hay hộp thư.

`sendTest` gửi bản nháp có tiền tố `[THỬ]` đến admin hiện tại. Thao tác này dùng hạn mức nhưng không ghi `Admin_Log`.

`saveTemplate` và `sendSelected` dùng khóa cấp dự án với thời gian chờ tối đa 5 giây. Khóa không chặn người sửa trực tiếp Sheets hoặc ứng dụng cũ. Lượt gửi thật kiểm tra mẫu đã lưu, dữ liệu từng dòng, trùng địa chỉ, trạng thái, nội dung và hạn mức trước khi gửi. `LIMIT = 3` là giới hạn mỗi lượt của ứng dụng.

```text
Chờ gửi ──► Đang gửi ──► Đã gửi
                │
                └──────► Lỗi ──► Có thể chọn lại sau khi xác minh
```

Script ghi `Đang gửi` và gọi `flush()` trước MailApp. Nếu tiến trình bị ngắt giữa lúc gửi và cập nhật nhật ký, trạng thái có thể chưa phản ánh kết quả thực tế. `Đã gửi` cho biết lệnh gửi đã hoàn tất, không xác nhận phát đến hộp thư.

| Hiện tượng | Kiểm tra và xử lý |
|---|---|
| Tài khoản bị từ chối | Kiểm tra tài khoản đang đăng nhập, phạm vi triển khai, `ADMIN_EMAILS` và quyền trên từng tệp. |
| Không tải được danh sách | Kiểm tra ID tệp, quyền xem, tên trang ưu tiên, `gid`, tiêu đề và khóa trùng. |
| Mẫu hoặc danh sách đã đổi | Sao chép bản nháp trước khi tải lại. Đối chiếu dữ liệu mới, chọn lại người nhận và xem trước. |
| Không đủ hạn mức | Kiểm tra tài khoản gửi và số người còn lại qua `MailApp.getRemainingDailyQuota()`. Hoãn lượt gửi nếu chưa đủ. |
| Một phần lượt gửi lỗi | Đọc cột F theo từng địa chỉ và kiểm tra mục **Executions** trong Apps Script. Chỉ chọn lại địa chỉ đã xác nhận chưa gửi. |
| Kẹt ở `Đang gửi` | Dừng gửi lại. Đối chiếu thời gian, tài khoản, địa chỉ, tiêu đề, lịch sử thực thi và bằng chứng từ tài khoản gửi. Nếu chưa đủ bằng chứng, giữ nguyên trạng thái. |

Khi đã xác minh lượt gửi bị ngắt, sao lưu dòng liên quan. Chỉ sửa cột E của đúng dòng thành `Đã gửi` nếu thư đã đi hoặc `Lỗi` nếu chưa đi. Ghi lý do vào F. Không xóa nhật ký để mở khóa gửi.

Riêng `Mau_IDEA_2026` còn bỏ qua địa chỉ có trạng thái cũ `ĐÃ GỬI THÀNH CÔNG`. Dashboard cũ không đọc `Admin_Log`. Dừng gửi từ ứng dụng cũ trước khi chuyển chiến dịch.

## Kiểm thử và phát hành

Chạy từ thư mục gốc với Node.js. Lệnh cuối cần Playwright và Edge trên Windows hoặc Chromium trên hệ điều hành khác.

```sh
node tests/admin.cjs
node tests/admin.cjs --demo
node tests/ui.cjs
```

Lệnh thứ hai tạo lại `admin-preview.html`. Sửa nguồn trong `admin/` và bộ giả lập trong `tests/admin.cjs`. Không chỉnh riêng tệp demo vì lần tạo tiếp theo sẽ ghi đè.

**Trước khi phát hành**

- [ ] Kiểm tra hai bộ test. Thử mở mẫu cũ đã có biến ở dòng 22 và đổi nguồn bằng link có `gid=0`.
- [ ] Trong dự án thử nghiệm, kiểm tra OAuth, quyền Sheets và Drive, tài khoản được phép và tài khoản bị từ chối. Bộ giả lập không kiểm chứng các quyền này.
- [ ] Kiểm tra gửi thử và trạng thái từng dòng bằng địa chỉ thử nghiệm được phép. Không dùng danh sách sản xuất cho bước này.
- [ ] Lưu mã nguồn phiên bản trước, ID triển khai và bản sao bảng tính nếu thay đổi cấu trúc dữ liệu.

**Cập nhật giữ nguyên URL**. Chép mã đã kiểm tra vào dự án sản xuất. Chọn **Deploy → Manage deployments → Edit → New version → Deploy** trên đúng bản đang chạy. Mở lại URL `/exec` và kiểm tra quyền, nguồn, xem trước và lịch sử. Xem [hướng dẫn quản lý phiên bản của Google](https://developers.google.com/apps-script/concepts/deployments).

**Quay lui**. Tạm ngừng gửi. Chỉnh cùng deployment để dùng phiên bản ổn định trước đó. Kiểm tra tính tương thích với dữ liệu hiện tại. Quay lui mã không thu hồi email hoặc hoàn tác thay đổi trên Sheets. Không khôi phục đè nhật ký vừa phát sinh.

## Hướng cải tiến

Các mục dưới đây là đề xuất cho lần phát triển tiếp theo.

| Mục tiêu | Vị trí cần sửa | Điều kiện nghiệm thu |
|---|---|---|
| Thêm trường cấu hình | `template_`, `saveTemplate`, `Admin.html` | Mẫu cũ vẫn mở được, biến tự thêm và công thức còn nguyên. Tránh nối thẳng khóa bắt buộc vào `FIELDS` khi chưa có bước chuyển đổi. |
| Thêm khối nội dung | `renderMail_`, danh sách **Chèn biến**, kiểm thử logic | Xem trước và gửi dùng cùng dữ liệu. Bản văn bản thuần giữ được liên kết. |
| Giảm dữ liệu chuyển về trình duyệt | `contacts_`, `loadAdmin`, giao diện tìm kiếm | Chỉ tải các cột cần dùng. Kiểm tra lại dòng trên máy chủ trước khi gửi. |
| Xử lý lượt gửi gián đoạn | `sendSelected`, `history_`, cấu trúc nhật ký | Có mã đối chiếu từng lượt và thử nghiệm ngắt trước, sau MailApp. Không tự gửi lại khi kết quả chưa rõ. |
