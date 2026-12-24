# Hệ thống quản lý hội thảo (Google Workspace / Gmail)

Nhận bài, phân công phản biện, theo dõi tiến độ và gửi kết quả. Không có máy chủ: mọi thứ chạy trong tài khoản Google của người cài đặt.

Ba Form và các thư gửi đi đều song ngữ Việt / Anh. Menu và các sheet của ban tổ chức là tiếng Việt. Tên hội thảo (`TEN_HOI_THAO`) và tiêu chí chấm (`TIEU_CHI`) bạn tự ghi cả hai thứ tiếng, ví dụ `Tính mới / Novelty`, không dùng dấu phẩy bên trong một tiêu chí.

Cài đặt trên máy hoặc tài khoản mới: xem [Triển khai](#triển-khai-trên-máy-hoặc-tài-khoản-khác).

## Triển khai trên máy hoặc tài khoản khác

Không phải cài phần mềm nào lên máy. Cần:

- Một trình duyệt.
- Một tài khoản Google sẽ đứng tên hội thảo và gửi mail (Gmail riêng hoặc tài khoản trường).
- File `Code.gs` (mở bằng trình soạn thảo văn bản, chọn hết, sao chép).

Mất khoảng 15 đến 30 phút.

### Cài đặt (làm một lần)

1. Dùng tài khoản sẽ gửi mail cho tác giả. Tạo một Google Sheets mới trong **Drive của tôi** (không dùng Bộ nhớ dùng chung).
2. Mở **Tiện ích mở rộng > Apps Script**, xóa nội dung có sẵn, dán toàn bộ `Code.gs`, bấm Lưu.
3. Tải lại trang Sheets. Menu **Hội thảo** xuất hiện.
4. Chọn **Hội thảo > 1. Cài đặt** và cấp quyền. Nếu Google báo "ứng dụng chưa được xác minh", chọn **Nâng cao > Chuyển đến dự án**. Đây là script của chính bạn. Tài khoản trường có thể bị quản trị viên chặn bước này. Lần đầu script chỉ tạo các sheet. Nếu cấp quyền xong mà không thấy thông báo, chọn lại "1. Cài đặt".
   - Điền sheet `CauHinh`: tên hội thảo, hạn nộp, hạn phản biện, số phản biện, tiêu chí chấm.
   - Chọn **1. Cài đặt** lần nữa để tạo ba Form.
   - Script tạo thư mục `<Tên hội thảo> - Hồ sơ` trong Drive và đưa Sheets, Form, file xem vào đó (xem "Cấu trúc thư mục và phân quyền"). Điền `TEN_HOI_THAO` trước khi chạy lần hai vì tên này dùng đặt tên thư mục và Form.
5. Mở link **Sửa Form nộp bài** trong thông báo, thêm một câu hỏi:
   - Tiêu đề: `File bài / Paper file`
   - Loại: **Tải tệp lên**, bắt buộc, tối đa 1 tệp, nên chỉ cho PDF và Word
6. Chọn **Hội thảo > 2. Kiểm tra cài đặt** để xác nhận đã có câu tải file.
7. Sửa nội dung thư ở sheet `MauMail`. Đổi tên hội thảo hoặc hạn nộp sau này thì chạy lại "1. Cài đặt" để Form cập nhật. Đổi tiêu chí chấm thì sửa cả trong phiếu phản biện, tên câu hỏi phải giống hệt `TIEU_CHI`.
8. Gửi link **Đăng ký phản biện** (lấy ở "2. Kiểm tra cài đặt") cho hội đồng để họ tự điền, hoặc nhập tay vào `HoiDong`: email, họ tên, đơn vị. Rà lại danh sách trước khi phân công.

Trong `CauHinh`, `SO_NGAY_SAP_HAN` là số ngày báo trước hạn chấm, các khóa `MAU_...` là màu (`#rrggbb`).

Không đổi tên sheet, tiêu đề cột, hoặc tên các câu hỏi có sẵn trong Form.

### Chạy thử (bắt buộc trước khi mở nhận bài)

Giữ `CHE_DO_THU = CÓ`. Mọi mail chỉ về hộp thư của bạn.

1. Nộp 2 bài giả, **ít nhất 1 bài từ tài khoản ngoài trường** (Gmail cá nhân). Nếu người ngoài không mở hoặc không tải được file, kiểm tra cài đặt của Form. Tài khoản trường có thể bị quản trị viên chặn, khi đó hãy làm lại toàn bộ bằng một Gmail riêng.
2. Kiểm tra `QuanLyBai` có mã HT001, HT002, link **Mở thư mục** và bạn nhận được thư xác nhận.
3. Ở `QuanLyBai`, chọn `Phản biện 1`, `Phản biện 2` theo tên, rồi đổi `Trạng thái` thành **Chốt**. Thư mời **gửi ngay**. Nếu bị trả về `Phân công`, xem cột `Cảnh báo`.
4. Mở thư mời: kiểm tra file đính kèm, link **Tiến độ phản biện**, bấm link chấm, kiểm tra mã đã điền sẵn và nộp phiếu. Mở link tra cứu của tác giả bằng cửa sổ ẩn danh.
5. Kiểm tra cột `Đã chấm`, `Còn chờ`, `Điểm TB`, `Đề xuất`.
6. Thử **Nhắc người chưa chấm** hai lần, thư thứ hai phải ghi "lần 2".
7. Thử sửa điểm ở `PhanBien` (`Điểm sửa` và `Lý do sửa`).
8. Chọn `Quyết định` cho từng bài, rồi **Gửi kết quả cho tác giả**.

### Chuyển sang chạy thật

1. Xóa các dòng thử (giữ dòng tiêu đề) ở `QuanLyBai`, `PhanBien`, và người phản biện giả ở `HoiDong`.
2. Đổi `CHE_DO_THU` thành `KHÔNG`.
3. Gửi link Form nộp bài cho tác giả.
4. Hết hạn thì mở Form, tắt nhận phản hồi.

## Lưu ý khi vận hành

- **Hạn mức mail:** Gmail thường 100 người nhận/ngày, Workspace 1.500. Thư xác nhận, thư mời và thư kết quả dùng chung hạn mức. Hết thì chạy lại hôm sau, thư đã gửi không gửi lại.
- **Ẩn danh:** script chỉ đổi tên file thành mã bài. Tên tác giả trong nội dung hoặc trong thuộc tính file (PDF, Word) vẫn còn. Nhắc tác giả xóa trước khi nộp và lướt qua file trước khi gửi phản biện.
- **Xung đột lợi ích:** script chỉ chặn khi trùng email hoặc tên đơn vị ghi giống nhau. Đồng tác giả, thầy trò, cách viết đơn vị khác nhau thì bạn phải tự xem.
- **Link chấm bài** là riêng cho từng người, ai có link cũng nộp được. Nộp lại thì lấy phiếu mới nhất.
- **"Bài chưa có file ẩn danh":** tạo một bản sao file bài, đặt tên theo mã bài, rồi dán ID của bản sao (đoạn mã trong link Drive) vào cột `File ẩn danh` ở `QuanLyBai`.
- **Chốt là gửi:** khi chạy thật, chọn `Chốt` là thư đi ngay. Kiểm tra tên người phản biện trước khi chọn.
- **Gửi lại một thư:** xóa ô `Ngày mời` (ở `PhanBien`), `Gửi xác nhận` hoặc `Gửi kết quả` (ở `QuanLyBai`) rồi chạy lại.
- **Dung lượng và sao lưu:** file bài tính vào Drive của bạn. Thỉnh thoảng tải Sheets và thư mục bài về máy.

## Kiến trúc

```
Tác giả ──> Form Nộp bài ─────────┐
Người phản biện ──> Form Đăng ký ─┤  trigger     ┌──> Drive (thư mục từng bài)
Người phản biện ──> Phiếu chấm ───┼──> Apps Script ──> MailApp (thư cho tác giả, người phản biện)
Ban tổ chức ──> Sheets quản trị ──┘   (Code.gs)  └──> 2 file chỉ xem (tác giả, người phản biện)
                     ^──────────── dữ liệu ──────┘
```

| Thành phần | Vai trò |
|---|---|
| Google Forms (3 form: nộp bài, phản biện, đăng ký phản biện) | Giao diện cho tác giả và người phản biện, song ngữ Việt / Anh |
| Google Sheets | Cơ sở dữ liệu và màn hình quản trị |
| Apps Script (`Code.gs`) | Toàn bộ xử lý: cấp mã bài, gửi thư, tổng hợp |
| Google Drive | Lưu file bài |
| `MailApp.sendEmail` | Gửi thư qua hạ tầng mail của Google, từ tài khoản đã cấp quyền. Không dùng SMTP riêng |

## 3 file cho 3 đối tượng

| File | Ai xem | Có gì | Không có |
|---|---|---|---|
| **Quản trị** (Sheets gắn script) | Chỉ ban tổ chức | Toàn bộ: tác giả, người phản biện, tiến độ, điểm, mã bài nối với file gốc và file ẩn danh | |
| **Tra cứu bài nộp** | Ai có link, chỉ xem. Link nằm trong Form nộp, trang xác nhận và thư xác nhận | Tên bài, ngày nộp, đã nhận file, trạng thái | Mã bài, tên tác giả, đơn vị, email, người phản biện, điểm, kết quả |
| **Tiến độ phản biện** | Ai có link, chỉ xem. Link nằm cuối thư mời và thư nhắc | Mã bài, người được gán, trạng thái, ngày mời, số lần nhắc, hạn | Tên bài, tác giả, email, điểm |

Thông tin tác giả đã gửi (tên bài, đơn vị, tên file, ngày nộp) được liệt kê trong **thư xác nhận**, không nằm ở file tra cứu.

Hai file xem chỉ chứa giá trị do script ghi, không có công thức hay cột ẩn. Đừng gõ tay vào đó.

Lưu ý: ai có link file tra cứu đều thấy **tên mọi bài và trạng thái**. Muốn đổi thì chỉnh quyền chia sẻ của file trong Drive.

## Màu sắc

`QuanLyBai` tô màu cả dòng theo trạng thái; ô `Quyết định` tô theo Nhận/Loại. Bài chưa chấm xong mà còn không quá `SO_NGAY_SAP_HAN` ngày tới `HAN_PHAN_BIEN` thì dòng tô đỏ nhạt, quá hạn thì đỏ đậm; ô `Trạng thái` vẫn giữ màu trạng thái. Sửa mã màu (`MAU_...`, dạng `#rrggbb`), số ngày hoặc hạn trong `CauHinh` là áp dụng ngay. Script thay toàn bộ quy tắc định dạng có điều kiện của `QuanLyBai`, nên quy tắc bạn tự thêm ở sheet này sẽ mất.

Căn lề, xuống dòng và độ rộng cột được đặt lại mỗi lần chạy **1. Cài đặt** (cả 5 sheet) và mỗi lần cập nhật 2 file xem.

## Đăng ký phản biện

Form **Đăng ký phản biện** thu email, họ tên, đơn vị, chuyên môn và tự thêm vào `HoiDong`; tên xuất hiện ngay trong dropdown ở `QuanLyBai`. Điền lại bằng email cũ thì cập nhật đơn vị và chuyên môn, giữ nguyên họ tên. Link lấy ở **Kiểm tra cài đặt**, chỉ gửi cho hội đồng: ai có link đều đăng ký được, nhưng chỉ nhận bài khi ban tổ chức chọn.

## Sửa điểm khi người chấm nhầm

Ở sheet `PhanBien`, điền `Điểm sửa` (1 đến 5, là điểm trung bình) và/hoặc `Đề xuất sửa`, **bắt buộc** điền `Lý do sửa`. `Ngày sửa` tự ghi; thiếu điều kiện thì cột này báo `CHƯA ÁP DỤNG`. Điểm gốc giữ nguyên. Người chấm nộp lại phiếu thì phiếu mới thay bản sửa, lý do cũ được lưu ở `Chi tiết điểm`.

## Dữ liệu lưu ở đâu

Tất cả nằm trong Drive của tài khoản cài đặt.

| Dữ liệu | Vị trí |
|---|---|
| File bài gốc | `2_Bai_goc/` (script chuyển vào ngay khi nhận) |
| Bản ẩn danh | `3_Bai_an_danh/HT001/HT001.pdf` |
| Câu trả lời thô của 3 Form | Trong chính Form (không tạo thêm sheet) |
| Dữ liệu quản lý | 5 sheet bên dưới |
| 2 file chỉ xem | `4_Xem_tac_gia/`, `5_Xem_phan_bien/` |
| ID Form, ID Sheets, ID thư mục | Script Properties (Apps Script > Project Settings) |
| Nội dung thư đã gửi | Mục "Đã gửi" trong Gmail của tài khoản cài đặt |

## Cấu trúc thư mục và phân quyền

Lần cài đặt đầu tạo thư mục `<Tên hội thảo> - Hồ sơ` trong Drive và đưa mọi thứ vào đó. Script nhớ theo ID nên có thể đổi tên hoặc chuyển thư mục cha đi nơi khác.

| Thư mục con | Chứa | Chia sẻ cho |
|---|---|---|
| `1_Quan_tri` | Sheets quản trị, 3 Form | Ban tổ chức |
| `2_Bai_goc` | File tác giả nộp, còn tên | Ban tổ chức |
| `3_Bai_an_danh` | Một thư mục mỗi bài, file đặt theo mã | Ban tổ chức; có thể chia sẻ từng thư mục bài cho người phản biện |
| `4_Xem_tac_gia` | File tra cứu bài nộp | Ai có link, chỉ xem |
| `5_Xem_phan_bien` | File tiến độ phản biện | Ai có link, chỉ xem |

**Đừng chia sẻ thư mục cha**: quyền sẽ lan xuống cả bài gốc và Sheets quản trị. Chia sẻ từng thư mục con. Thêm đồng quản trị thì chia sẻ quyền sửa `1_Quan_tri`, `2_Bai_goc`, `3_Bai_an_danh`; trigger vẫn chạy bằng tài khoản đã cài.

Google Forms tự tạo thêm thư mục `... (File responses)` cho câu tải file, nằm ngoài cấu trúc này. File trong đó được chuyển đi ngay, thư mục còn lại trống; đừng xóa.

## Dữ liệu gốc của người gửi

Bản gốc nằm ngoài Sheets quản trị, nên sửa nhầm hay xóa dòng trong Sheets không làm mất:

- **Thông tin đã điền:** mở từng Form > **Câu trả lời**; tải về CSV từ menu ở tab này. Áp dụng cho cả 3 Form (nộp bài, phiếu chấm, đăng ký).
- **File bài:** thư mục `2_Bai_goc`.

Đừng xóa Form, xóa câu trả lời hoặc xóa file trong `2_Bai_goc`. Mã bài, phân công và quyết định không có trong Form; khôi phục bằng **Tệp > Nhật ký phiên bản** của Sheets quản trị.

## 5 sheet và liên kết

```
HoiDong (họ tên) ──dropdown──> QuanLyBai (Mã bài) ──Mã bài──> PhanBien (bài x người)
   ^                                  ^                          │
   └──────── tiến độ từng người ──────┴───── tiến độ từng bài ───┘
MauMail, CauHinh: nội dung thư và thiết lập
```

| Sheet | Nội dung | Ai sửa |
|---|---|---|
| `QuanLyBai` | **Màn hình chính**, mỗi bài một dòng: link thư mục, 3 người phản biện, trạng thái, tiến độ, số lần nhắc, cảnh báo, điểm, quyết định, ngày nộp / phân công / gửi mời, tác giả | Ban tổ chức: `Phản biện 1-3`, `Trạng thái`, `Quyết định` |
| `PhanBien` | Mỗi cặp bài x người một dòng: email, link chấm, ngày mời, số lần nhắc, ngày chấm, điểm, nhận xét | Script; ban tổ chức chỉ sửa 3 cột `... sửa` |
| `HoiDong` | Email, họ tên, đơn vị và số bài được giao / đã chấm / còn nợ | Ban tổ chức nhập 3 cột đầu |
| `MauMail` | Tiêu đề và nội dung 5 loại thư | Ban tổ chức |
| `CauHinh` | Tên hội thảo, hạn, số phản biện (tối đa 3), tiêu chí, chế độ thử, tên người gửi, email phản hồi | Ban tổ chức |

`Mã bài` do hệ thống cấp. Sửa một ô mã thì script trả lại giá trị cũ; các cột do script ghi có cảnh báo khi sửa. Chủ file vẫn có thể cố tình ghi đè (dán nhiều ô, xóa dòng), nên đừng xóa hay sắp xếp lại cột.

## Trạng thái bài

| Trạng thái | Ai đặt | Nghĩa |
|---|---|---|
| `Phân công` | Tự động khi chọn người | Đang chọn, chưa gửi gì |
| `Chốt` | Ban tổ chức | Hợp lệ thì **thư mời gửi ngay**, không hỏi lại. Còn ở `Chốt` nghĩa là chưa gửi được, xem `Cảnh báo` |
| `Đã gửi` | Script | Mọi người được chọn đã nhận thư mời |
| `Đã nhắc` | Script | Đã nhắc ít nhất một lần |
| `Đã review xong` | Script | Đủ phiếu |

Khi chọn `Chốt`, script kiểm tra đủ người, không trùng, không phải tác giả, không cùng đơn vị, bài có file. Không đạt thì trả về `Phân công` và ghi lý do ở `Cảnh báo`. Đạt thì thư đi ngay và không thu hồi được. Thư chưa gửi được (hết hạn mức, lỗi file) thì dùng menu **Gửi nốt thư mời còn thiếu**.

Đổi người sau khi đã gửi: bài về `Phân công`, chọn `Chốt` lại, chỉ người mới nhận thư. Người bị thay được đánh dấu `Hủy`: không nhắc, không tính điểm. Sửa email trong `HoiDong` thì cũng phải chọn `Chốt` lại: người chưa chấm nhận link mới, link cũ hết tác dụng.

## Sửa nội dung thư tự động

Sửa trực tiếp cột `Tiêu đề` và `Nội dung` ở sheet `MauMail`, có hiệu lực từ lần gửi kế tiếp. Cột `Biến dùng được` liệt kê biến của từng mẫu.

| Loại | Gửi khi nào |
|---|---|
| `XAC_NHAN` | Ngay khi tác giả nộp bài |
| `MOI_PHAN_BIEN` | Khi chọn `Chốt`, hoặc menu **Gửi nốt thư mời còn thiếu** |
| `NHAC` | Menu **Nhắc người chưa chấm**, tiêu đề và nội dung ghi số lần nhắc `{{lan_nhac}}` |
| `NHAN`, `LOAI` | Menu **Gửi kết quả cho tác giả** |

## Theo dõi tiến độ

- Xem ngay ở `QuanLyBai`: `Đã chấm` (1/2), `Còn chờ`, `Số lần nhắc`. Theo từng người thì xem `HoiDong`.
- **Hội thảo > Nhắc người chưa chấm** gửi mỗi người một thư cho mỗi bài còn nợ, tiêu đề ghi lần nhắc. Không có lịch nhắc tự động.
- Ở **chế độ thử**, thư chỉ về hộp thư của bạn, ngày gửi được ghi kèm chữ `THỬ`. Chuyển sang chạy thật thì các dấu `THỬ` được coi là chưa gửi.
- Không đổi tên người trong `HoiDong` sau khi đã phân công, vì `QuanLyBai` liên kết theo họ tên. Hai người trùng tên thì ghi phân biệt.

## Nâng cấp từ bản cũ

Bản này dùng `QuanLyBai` và `PhanBien` thay cho `BaiNop`, `PhanCong`, `DiemReview`, `TienDo`, `NhatKy`. Script **không tự chuyển dữ liệu**. Hội thảo đang có dữ liệu thật thì đừng nâng cấp giữa chừng; hội thảo mới thì cài trên một Google Sheets mới.

## Bàn giao và triển khai sang tài khoản khác

### Cần bàn giao gì

| Tệp | Dùng để |
|---|---|
| `Code.gs` | Toàn bộ chương trình. Không chứa mật khẩu, ID hay email nào của người cài trước |
| `README.md` | Cài đặt, chạy thử, cấu trúc, dữ liệu, vận hành |

### Cách 1 (nên dùng): cài mới trên tài khoản nhận

Mỗi hội thảo hoặc mỗi người phụ trách cài một bộ riêng theo các bước ở mục "Triển khai" phía trên. Tóm tắt ai làm gì:

| Việc | Ai làm |
|---|---|
| Tạo Google Sheets mới, dán `Code.gs`, chạy **1. Cài đặt** hai lần | Người nhận |
| Cấp quyền cho script (Sheets, Forms, Drive, gửi mail, trigger) | Người nhận, bằng tài khoản sẽ gửi mail |
| Script tự tạo: 5 sheet, 3 Form, 2 file chỉ xem, thư mục Drive, trigger | Tự động |
| Thêm câu **Tải tệp lên** vào Form nộp bài (Apps Script không tạo được loại câu này) | Người nhận |
| Điền `CauHinh`, sửa `MauMail` | Người nhận |
| Gửi link đăng ký cho hội đồng, link nộp bài cho tác giả | Người nhận |

Muốn giữ mẫu thư và danh sách hội đồng cũ: sao chép **giá trị** các dòng của `MauMail` và 3 cột đầu của `HoiDong` sang Sheets mới.

### Cách 2: chuyển quyền sở hữu khi hội thảo đang chạy

Chưa được thử. Chỉ dùng khi không thể cài mới, và nên tập trước với dữ liệu giả.

1. Tài khoản **cũ** xóa hết trigger (Apps Script > Triggers). Trigger chạy bằng tài khoản đã tạo ra nó, tài khoản mới không xóa được, để lại sẽ xử lý hai lần.
2. Chuyển quyền sở hữu: thư mục cha `... - Hồ sơ` cùng toàn bộ file bên trong (đổi chủ thư mục không tự đổi chủ các file) và thư mục file tải lên của Form. Tài khoản Workspace thường chỉ chuyển được trong cùng tổ chức.
3. Tài khoản mới mở Sheets, chạy **1. Cài đặt** để cấp quyền và tạo lại trigger, rồi **Kiểm tra cài đặt**.
4. Nộp một bài thử và một phiếu thử.

Không dùng **Tạo bản sao** để bàn giao: bản sao không mang theo Script Properties và trigger, nên script tạo Form mới trong khi dữ liệu cũ vẫn trỏ tới file của tài khoản cũ.

### Kiểm tra sau khi triển khai

- [ ] **Kiểm tra cài đặt** không còn dòng `THIẾU`
- [ ] Nộp bài bằng một Gmail ngoài tổ chức: có dòng ở `QuanLyBai`, có thư xác nhận
- [ ] Mở 2 link file xem bằng cửa sổ ẩn danh: xem được, không sửa được
- [ ] Chọn `Chốt` một bài: nhận thư mời kèm file, link chấm điền sẵn mã
- [ ] Nộp phiếu: `Đã chấm` tăng
- [ ] Đổi `CHE_DO_THU` thành `KHÔNG` sau khi xóa dữ liệu thử

Tài khoản trường có thể bị quản trị viên chặn: chạy Apps Script, cho người ngoài nộp file, hoặc chia sẻ "ai có link". Khi đó dùng một Gmail riêng cho hội thảo.

### Kết thúc hội thảo

Tắt nhận phản hồi ở 3 Form, tắt chia sẻ 2 file xem, xóa trigger, rồi tải thư mục `... - Hồ sơ` về lưu trữ.

### Sự cố thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Không thấy menu **Hội thảo** | Tải lại trang Sheets |
| Nộp bài nhưng không có dòng mới | Apps Script > **Executions** xem lỗi; chạy lại **1. Cài đặt** để tạo lại trigger |
| Chọn `Chốt` mà thư không đi | Xem cột `Cảnh báo` |
| Thiếu thư vì hết hạn mức | Hôm sau dùng **Gửi nốt thư mời còn thiếu** hoặc menu gửi tương ứng |
| Lỡ xóa hoặc đổi tên sheet, cột | Khôi phục bằng **Tệp > Nhật ký phiên bản** |

## Giới hạn

- Gmail thường gửi tối đa 100 người nhận/ngày, Workspace 1.500.
- Ai có link chấm đều nộp được phiếu đó.
- Người phản biện nhận bản ẩn danh. Ẩn danh chỉ ở tên file, không xử lý nội dung và thuộc tính bên trong file.
- Phù hợp quy mô nhỏ và vừa. Hội thảo vài trăm bài trở lên nên dùng CMT hoặc EasyChair.
