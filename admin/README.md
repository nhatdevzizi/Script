# Dynamic Mail · Hướng dẫn soạn và gửi thư

Dành cho thành viên phụ trách gửi thư sự kiện. Mở đường dẫn Dynamic Mail do người phụ trách kỹ thuật cung cấp. Đăng nhập bằng tài khoản Google đã được cấp quyền.

**Muốn tập trước?** Mở [bản demo](../admin-preview.html) bằng trình duyệt. Bản này dùng danh sách mẫu, không gửi email thật và mất thay đổi khi tải lại trang.

> **Trước khi gửi**, kiểm tra tài khoản Google đang đăng nhập. Đây là tài khoản gửi thư. Việc sửa tên người gửi hoặc địa chỉ trong chữ ký không đổi tài khoản gửi.

## Chọn đúng công việc

```text
Dynamic Mail
├── Soạn thư     Viết nội dung, sửa thông tin sự kiện và chữ ký
├── Người nhận   Chọn danh sách, kiểm tra từng thư và gửi
└── Lịch sử      Xem kết quả từng lượt gửi thật
```

Nếu danh sách đã đúng, bạn có thể chuyển thẳng đến [Soạn và xem trước](#soạn-và-xem-trước).

## Chọn sự kiện và danh sách

1. Nhấn mũi tên cạnh tên sự kiện ở đầu trang. Chọn đúng mẫu. Nếu chưa có mẫu cho sự kiện mới, liên hệ người phụ trách kỹ thuật.
2. Mở **Người nhận**. Kiểm tra tên trang, số người nhận và vài địa chỉ đầu danh sách.
3. Nếu cần đổi nguồn, mở Google Sheets và chọn đúng trang ở thanh dưới cùng. Sao chép đường dẫn trên thanh địa chỉ.
4. Dán vào **Liên kết Google Sheets**. Nếu dùng chung bảng tính với mẫu thư, để trống ô này.
5. Điền **Tên trang danh sách người nhận** theo tên ở thanh dưới cùng, ví dụ `Khach_moi_2027`. Nếu link có `gid=`, bạn có thể để trống tên. Tên nhập tay được ưu tiên.
6. Chọn **Lưu mẫu**. Kiểm tra lại danh sách sau khi tải xong. Trước khi lưu, bảng vẫn hiển thị danh sách cũ.

**Lưu mẫu** lưu cả danh sách nguồn và nội dung đang sửa cho mọi người dùng mẫu này. Hãy báo cho đồng đội nếu cùng làm một sự kiện.

### Chuẩn bị Google Sheets

Đặt tiêu đề ở dòng đầu tiên. Mỗi dòng tiếp theo dành cho một người nhận. Có thể đổi thứ tự các cột. Ví dụ dưới đây dùng địa chỉ minh họa.

| Email | Tên đơn vị | Mã nhóm | Người phụ trách |
|---|---|---|---|
| clb@example.org | CLB Truyền thông | 01 | Minh Anh |
| ban@example.org | Ban Đối ngoại | 02 | Hoàng Nam |

- **Email** là cột bắt buộc. Dùng đúng một cột email. Mỗi ô chỉ chứa một địa chỉ. Dòng có dữ liệu nhưng thiếu email sẽ báo lỗi. Dòng hoàn toàn trống được bỏ qua.
- **Tên đơn vị** dùng cho lời chào. Nếu gửi cho cá nhân, có thể dùng **Họ và tên**. Nếu thiếu tên, thư sẽ ghi “Quý đơn vị”.
- **Cột bổ sung** có thể đặt theo nhu cầu. Đặt tên riêng cho từng cột. Tránh dùng đồng thời “Mã nhóm” và “Ma_nhom”. Định dạng mã như `01` dưới dạng văn bản để giữ số 0.
- Sau khi sửa Sheets, lưu phần thư đang soạn rồi nhấn **Tải lại từ Sheets** trên dashboard. Nếu không mở được danh sách, nhờ chủ tệp cấp quyền xem cho tài khoản đang dùng.

## Soạn và xem trước

1. Mở **Soạn thư → Sự kiện**. Kiểm tra tên chương trình, thời gian và đường dẫn tài liệu. Để trống thời gian hoặc đường dẫn nếu muốn ẩn khung tương ứng.
2. Mở **Chữ ký**. Kiểm tra tên hiển thị, email liên hệ, logo và trang liên hệ.
3. Mở **Nội dung**. Đặt con trỏ trong tiêu đề hoặc thân thư rồi chọn **Chèn biến**. Biến là phần được tự động thay theo sự kiện hoặc từng người nhận.
4. Muốn in đậm, in nghiêng hoặc gắn liên kết, bôi đen phần chữ rồi chọn nút tương ứng trên thanh công cụ.
5. Trong **Xem trước**, đổi qua ít nhất hai người nhận nếu có. Kiểm tra lời chào, tiêu đề và bố cục trên điện thoại. Chọn **Lưu mẫu**.

Ví dụ cùng một lời chào sẽ thay đổi theo cột **Tên đơn vị**.

```text
Kính gửi {{TEN_DON_VI}},
├── Dòng 2 → Kính gửi CLB Truyền thông,
└── Dòng 3 → Kính gửi Ban Đối ngoại,
```

| Muốn hiển thị | Biến cần chèn |
|---|---|
| Tên sự kiện | `{{TEN_SU_KIEN}}` |
| Địa chỉ người nhận | `{{EMAIL}}` |
| Người phụ trách trong bảng ví dụ | `{{COT_NGUOI_PHU_TRACH}}` |
| Khung thời gian | `{{KHUNG_THOI_GIAN}}` |
| Nút mở tài liệu | `{{NUT_TAI_LIEU}}` |

Đặt khung thời gian và nút tài liệu trên hai dòng riêng trong thân thư. Nếu dùng một cột bổ sung, điền đủ giá trị cho từng người được chọn.

Trong **Sự kiện → Gạch đầu dòng trong khung tài liệu**, nhập mỗi mục trên một dòng. Thư tự thêm dấu đầu dòng giữa tiêu đề tài liệu và nút mở tài liệu. Để trống danh sách để ẩn các gạch đầu dòng. Để trống liên kết để ẩn cả phần tài liệu.

## Kiểm tra trước khi gửi

Trong **Người nhận**, chọn một ô thống kê để lọc bảng. Chọn **Tổng cộng** để xem lại mọi nhóm. Ô tìm kiếm vẫn áp dụng khi đổi nhóm. Kết quả dựa trên mẫu đã lưu. Sau khi sửa Sheets, chọn **Kiểm tra lại** để nạp lại dữ liệu và xóa lựa chọn cũ. Lưu bản nháp trước nếu muốn giữ thay đổi.

| Kết quả | Thao tác |
|---|---|
| Hợp lệ | Có thể chọn gửi. Hệ thống chưa xác minh hộp thư có tồn tại. |
| Cảnh báo | Kiểm tra tên thay thế, tên miền gợi ý hoặc lần gửi lỗi trước. Địa chỉ không tự đổi. |
| Lỗi | Sửa dữ liệu hoặc nội dung mẫu theo hướng dẫn ở từng dòng. |
| Trùng lặp | Đối chiếu các dòng cùng địa chỉ, chọn một dòng và xác nhận cảnh báo. |
| Loại trừ | Kiểm tra lịch sử. Địa chỉ đã gửi hoặc đang xử lý bị khóa. |

Chọn số dòng để mở trang nguồn trong Sheets. **Xuất báo cáo CSV** tải toàn bộ danh sách đã kiểm tra, kể cả dòng bị ẩn bởi bộ lọc. Tệp có dữ liệu cá nhân, chỉ chia sẻ với người có quyền.

Cột **Trạng thái gửi** cho biết kết quả gửi riêng với kết quả kiểm tra. Hạn mức hiển thị được cập nhật khi tải danh sách. Hệ thống kiểm tra lại hạn mức và dữ liệu trước khi gửi.

## Gửi thử rồi gửi thật

**Gửi thử** chỉ gửi đến tài khoản của bạn. Thư dùng bản đang soạn, kể cả thay đổi chưa lưu, và dữ liệu của người đang xem trước. Tìm thư có chữ `[THỬ]` trong hộp thư. Kiểm tra đường dẫn tài liệu bằng tài khoản có quyền tương đương người nhận.

**Gửi thật** dùng mẫu đã lưu.

1. Sau khi sửa lần cuối, chọn **Lưu mẫu** và gửi thử lại nếu nội dung đã đổi.
2. Mở **Người nhận**. Nhấn **Xem thư** để kiểm tra từng bản nếu cần.
3. Đánh dấu tối đa **3 địa chỉ mỗi lượt**. Chọn **Gửi đã chọn**.
4. Đọc lại toàn bộ địa chỉ trong hộp xác nhận, kể cả khi đang lọc danh sách. Nếu có cảnh báo, kiểm tra từng dòng rồi đánh dấu xác nhận. Nếu đúng, chọn **Gửi ngay**.
5. Mở **Lịch sử** và kiểm tra kết quả trước khi gửi lượt tiếp theo.

## Khi gặp vấn đề

| Bạn thấy | Cách xử lý |
|---|---|
| Chưa có quyền quản trị | Kiểm tra tài khoản Google. Nếu đã đúng, nhờ người phụ trách cấp quyền. |
| Không tìm thấy trang hoặc cột Email | Kiểm tra tên trang ở thanh dưới cùng, link đã dán và hàng tiêu đề. |
| Thiếu giá trị cho một biến | Điền ô còn thiếu trong Sheets hoặc bỏ biến khỏi thư. |
| Mẫu đã thay đổi | Sao chép phần vừa sửa ra ngoài trước khi tải lại. Đối chiếu với người cùng sửa mẫu. |
| Sai email | Sửa địa chỉ trong Sheets rồi tải lại danh sách. |
| Đang gửi hoặc trang bị ngắt | **Không bấm gửi lại.** Kiểm tra Lịch sử và nhờ người phụ trách đối chiếu. |
| Lỗi | Xem cột Ghi chú trong Lịch sử. Chỉ thử lại sau khi đã xác nhận thư chưa đi. |
| Đã gửi | Hệ thống đã thực hiện lệnh gửi. Trạng thái này chưa xác nhận thư vào hộp thư đến. |

Khi cần hỗ trợ, gửi tên mẫu, thời điểm thao tác, số dòng và thông báo lỗi. Che địa chỉ và dữ liệu cá nhân không liên quan trong ảnh chụp.

Người triển khai và bảo trì xem [Sổ tay kỹ thuật](README-Obsidian.md).
