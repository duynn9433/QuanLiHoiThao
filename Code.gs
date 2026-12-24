/**
 * Quản lý hội thảo trên Google: nhận bài -> phân công phản biện -> gửi kết quả.
 * Gắn script này vào một Google Sheets MỚI (Tiện ích mở rộng > Apps Script).
 * Cài đặt, vận hành và cấu trúc dữ liệu: README.md.
 */

const SHEETS = {
  // Sheet chính: mỗi bài một dòng. Ban tổ chức chỉ sửa Phản biện 1-3, Trạng thái, Quyết định.
  QuanLyBai: ['Mã bài', 'Tên bài', 'Thư mục', 'Phản biện 1', 'Phản biện 2', 'Phản biện 3', 'Trạng thái',
    'Đã chấm', 'Còn chờ', 'Số lần nhắc', 'Nhắc gần nhất', 'Cảnh báo', 'Điểm TB', 'Đề xuất', 'Quyết định',
    'Gửi kết quả', 'Ngày nộp', 'Ngày phân công', 'Ngày gửi mời', 'Tác giả', 'Đơn vị', 'Email tác giả',
    'Gửi xác nhận', 'File ẩn danh', 'File gốc', 'Tên file gốc'],
  // Script ghi: mỗi cặp bài x người phản biện một dòng.
  PhanBien: ['Mã bài', 'Phản biện', 'Email', 'Mã phản biện', 'Link chấm', 'Ngày phân công', 'Ngày mời',
    'Số lần nhắc', 'Nhắc gần nhất', 'Ngày chấm', 'Điểm TB', 'Đề xuất', 'Nhận xét cho tác giả',
    'Nhận xét cho ban tổ chức', 'Chi tiết điểm', 'Hủy',
    // Ban tổ chức sửa khi người chấm nhầm; điểm gốc ở trên được giữ nguyên.
    'Điểm sửa', 'Đề xuất sửa', 'Lý do sửa', 'Ngày sửa'],
  HoiDong: ['Email', 'Họ tên', 'Đơn vị', 'Được giao', 'Đã chấm', 'Còn nợ', 'Bài còn nợ', 'Chuyên môn', 'Ngày đăng ký'],
  MauMail: ['Loại', 'Tiêu đề', 'Nội dung', 'Biến dùng được'],
  CauHinh: ['Khóa', 'Giá trị', 'Giải thích'],
};

// Mọi file nằm trong một thư mục cha; mỗi thư mục con là một mức chia sẻ.
const THU_MUC_CON = {
  quanTri: '1_Quan_tri (chỉ ban tổ chức)',
  goc: '2_Bai_goc (chỉ ban tổ chức)',
  anDanh: '3_Bai_an_danh',
  xemTG: '4_Xem_tac_gia',
  xemPB: '5_Xem_phan_bien',
};

// Hai file chỉ xem, script ghi giá trị vào. Không có điểm, không có email.
const BAN_XEM = {
  XEM_TG: { ten: 'Tra cứu bài nộp / Submission status',
    cot: ['Tên bài / Title', 'Ngày nộp / Submitted', 'File đã nhận / File received', 'Trạng thái / Status'] },
  XEM_PB: { ten: 'Tiến độ phản biện / Review progress',
    cot: ['Mã bài', 'Người phản biện', 'Trạng thái', 'Ngày mời', 'Số lần nhắc', 'Nhắc gần nhất', 'Hạn'] },
};

const O_PHAN_BIEN = ['Phản biện 1', 'Phản biện 2', 'Phản biện 3'];
const TRANG_THAI = ['Phân công', 'Chốt', 'Đã gửi', 'Đã nhắc', 'Đã review xong'];
const COT_NGAY = {
  HoiDong: ['Ngày đăng ký'],
  QuanLyBai: ['Nhắc gần nhất', 'Gửi kết quả', 'Ngày nộp', 'Ngày phân công', 'Ngày gửi mời', 'Gửi xác nhận'],
  PhanBien: ['Ngày phân công', 'Ngày mời', 'Nhắc gần nhất', 'Ngày chấm', 'Ngày sửa'],
};

// Độ rộng theo từng cột (đúng thứ tự trong SHEETS và BAN_XEM).
const DO_RONG = {
  QuanLyBai: [70, 260, 100, 160, 160, 160, 130, 80, 200, 90, 140, 240, 80, 130, 100, 140, 120, 140, 140, 160, 160, 210, 140, 120, 100, 200],
  PhanBien: [70, 160, 200, 120, 180, 140, 140, 90, 140, 140, 80, 110, 320, 260, 260, 50, 90, 110, 220, 140],
  HoiDong: [220, 180, 180, 90, 90, 80, 160, 220, 140],
  MauMail: [130, 320, 560, 220],
  CauHinh: [170, 320, 420],
  XEM_TG: [360, 160, 180, 320],
  XEM_PB: [80, 200, 130, 170, 100, 170, 110],
};
const CAT_GON = ['Link chấm', 'Mã phản biện', 'File ẩn danh', 'Chi tiết điểm'];
const CAN_GIUA = ['Mã bài', 'Thư mục', 'Trạng thái', 'Đã chấm', 'Số lần nhắc', 'Điểm TB', 'Quyết định', 'Được giao',
  'Còn nợ', 'Hủy', 'Điểm sửa', 'File gốc', 'Hạn', 'Ngày nộp / Submitted', 'File đã nhận / File received'];

// Cột "Biến dùng được" của từng mẫu thư. {{ten_hoi_thao}} dùng được ở mọi mẫu.
const BIEN_MAU = {
  XAC_NHAN: '{{ho_ten}} {{ten_bai}} {{don_vi}} {{ten_file}} {{ngay_nop}}',
  MOI_PHAN_BIEN: '{{ho_ten}} {{ten_bai}} {{ma_bai}} {{link}} {{file}} {{han_phan_bien}}',
  NHAC: '{{ho_ten}} {{ten_bai}} {{ma_bai}} {{link}} {{han_phan_bien}} {{lan_nhac}} {{ngay_moi}}',
  NHAN: '{{ho_ten}} {{ten_bai}} {{nhan_xet}}',
  LOAI: '{{ho_ten}} {{ten_bai}} {{nhan_xet}}',
};

const CAU_HINH_MAC_DINH = [
  ['TEN_HOI_THAO', 'Hội thảo khoa học 2027', 'Hiện trong Form và email'],
  ['HAN_NOP', '31/03/2027', 'Chỉ để hiển thị. Hết hạn bạn phải tự tắt nhận phản hồi trong Form'],
  ['HAN_PHAN_BIEN', '30/04/2027', 'Ghi trong thư mời phản biện'],
  ['SO_PHAN_BIEN', 2, 'Số người phản biện mỗi bài'],
  ['TIEU_CHI', 'Tính mới / Novelty, Phương pháp / Methodology, Trình bày / Presentation', 'Cách nhau bằng dấu phẩy. Điền trước lần chạy Cài đặt thứ hai'],
  ['CHE_DO_THU', 'CÓ', 'CÓ = mọi mail chỉ gửi về bạn. KHÔNG = gửi thật'],
  ['TEN_NGUOI_GUI', '', 'Tên người gửi trong thư. Để trống = dùng tên hội thảo'],
  ['EMAIL_PHAN_HOI', '', 'Người nhận bấm Trả lời sẽ gửi tới địa chỉ này. Để trống = tài khoản gửi'],
  ['SO_NGAY_SAP_HAN', 7, 'Còn bằng này ngày tới HAN_PHAN_BIEN thì tô đỏ bài chưa chấm xong'],
  ['MAU_SAP_HAN', '#f4c7c3', 'Mã màu #rrggbb. Dòng sắp đến hạn chấm'],
  ['MAU_QUA_HAN', '#e06666', 'Dòng đã quá hạn chấm'],
  ['MAU_PHAN_CONG', '#ffffff', 'Màu dòng theo trạng thái: Phân công'],
  ['MAU_CHOT', '#fff2cc', 'Chốt'],
  ['MAU_DA_GUI', '#cfe2f3', 'Đã gửi'],
  ['MAU_DA_NHAC', '#fce5cd', 'Đã nhắc'],
  ['MAU_REVIEW_XONG', '#d9ead3', 'Đã review xong'],
  ['MAU_NHAN', '#93c47d', 'Ô Quyết định = Nhận'],
  ['MAU_LOAI', '#b7b7b7', 'Ô Quyết định = Loại'],
];

// Mọi thứ tác giả và người phản biện nhìn thấy đều song ngữ Việt / Anh.
const MAU_MAIL_MAC_DINH = [
  ['XAC_NHAN', '[{{ten_hoi_thao}}] Đã nhận bài / Submission received: {{ten_bai}}',
    'Chào {{ho_ten}},\n\nBan tổ chức đã nhận bài của bạn với thông tin sau:\n- Tên bài: {{ten_bai}}\n- Đơn vị: {{don_vi}}\n- File: {{ten_file}}\n- Ngày nộp: {{ngay_nop}}\n\nTrân trọng,\nBan tổ chức' +
    '\n\n----------\n\nDear {{ho_ten}},\n\nWe have received your paper with the following details:\n- Title: {{ten_bai}}\n- Affiliation: {{don_vi}}\n- File: {{ten_file}}\n- Submitted (dd/mm/yyyy): {{ngay_nop}}\n\nBest regards,\nThe Organizing Committee'],
  ['MOI_PHAN_BIEN', '[{{ten_hoi_thao}}] Mời phản biện / Review invitation: {{ma_bai}}',
    'Kính gửi {{ho_ten}},\n\nMời thầy/cô phản biện bài {{ma_bai}}: "{{ten_bai}}".\n{{file}}\n\nPhiếu chấm: {{link}}\nHạn: {{han_phan_bien}}\n\nTrân trọng,\nBan tổ chức' +
    '\n\n----------\n\nDear {{ho_ten}},\n\nYou are invited to review paper {{ma_bai}}: "{{ten_bai}}".\n{{file}}\n\nReview form: {{link}}\nDeadline (dd/mm/yyyy): {{han_phan_bien}}\n\nBest regards,\nThe Organizing Committee'],
  ['NHAC', '[{{ten_hoi_thao}}] Nhắc phản biện lần {{lan_nhac}} / Review reminder #{{lan_nhac}}: {{ma_bai}}',
    'Kính gửi {{ho_ten}},\n\nĐây là lần nhắc thứ {{lan_nhac}}. Ban tổ chức chưa nhận được phiếu chấm bài {{ma_bai}}: "{{ten_bai}}".\n\nPhiếu chấm: {{link}}\nHạn: {{han_phan_bien}}\nNgày mời: {{ngay_moi}}\nFile bài nằm trong thư mời.\n\nTrân trọng,\nBan tổ chức' +
    '\n\n----------\n\nDear {{ho_ten}},\n\nThis is reminder #{{lan_nhac}}. We have not yet received your review of paper {{ma_bai}}: "{{ten_bai}}".\n\nReview form: {{link}}\nDeadline (dd/mm/yyyy): {{han_phan_bien}}\nInvited on: {{ngay_moi}}\nThe paper is attached to the invitation email.\n\nBest regards,\nThe Organizing Committee'],
  ['NHAN', '[{{ten_hoi_thao}}] Được chấp nhận / Accepted: {{ten_bai}}',
    'Chào {{ho_ten}},\n\nBài "{{ten_bai}}" ĐƯỢC CHẤP NHẬN.\n\nTrân trọng,\nBan tổ chức' +
    '\n\n----------\n\nDear {{ho_ten}},\n\nYour paper "{{ten_bai}}" has been ACCEPTED.\n\nBest regards,\nThe Organizing Committee' +
    '\n\n----------\n\nNhận xét của phản biện / Reviewer comments:\n{{nhan_xet}}'],
  ['LOAI', '[{{ten_hoi_thao}}] Kết quả / Decision: {{ten_bai}}',
    'Chào {{ho_ten}},\n\nRất tiếc, bài "{{ten_bai}}" chưa được chọn. Cảm ơn bạn đã gửi bài.\n\nBan tổ chức' +
    '\n\n----------\n\nDear {{ho_ten}},\n\nWe regret to inform you that your paper "{{ten_bai}}" was not accepted. Thank you for your submission.\n\nThe Organizing Committee' +
    '\n\n----------\n\nNhận xét của phản biện / Reviewer comments:\n{{nhan_xet}}'],
];

const CAU = {
  hoTen: 'Họ và tên / Full name',
  donVi: 'Đơn vị công tác / Affiliation',
  tenBai: 'Tên bài / Paper title',
  chuyenMon: 'Chuyên môn / Expertise',
  token: 'Mã phản biện (không sửa) / Review code (do not edit)',
  deXuat: 'Đề xuất / Recommendation',
  nxTacGia: 'Nhận xét gửi tác giả / Comments to the author',
  nxBtc: 'Nhận xét riêng cho ban tổ chức / Confidential comments to the organizers',
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Hội thảo')
    .addItem('1. Cài đặt', 'caiDat')
    .addItem('2. Kiểm tra cài đặt', 'kiemTra')
    .addSeparator()
    .addItem('Gửi nốt thư mời còn thiếu', 'guiThuMoi')
    .addItem('Nhắc người chưa chấm', 'guiThuNhac')
    .addItem('Gửi kết quả cho tác giả', 'guiKetQua')
    .addSeparator()
    .addItem('Cập nhật tiến độ', 'capNhatTienDo')
    .addItem('Gửi bù thư xác nhận', 'guiBuXacNhan')
    .addToUi();
}

// ---------- Cài đặt ----------

function caiDat() {
  const ss = SpreadsheetApp.getActive();
  const props = PropertiesService.getScriptProperties();
  props.setProperty('SS_ID', ss.getId());
  const lanDau = !ss.getSheetByName('CauHinh');
  taoSheet_(ss);
  if (lanDau) {
    return thongBao_('Đã tạo các sheet.\nHãy điền sheet CauHinh (tên hội thảo, hạn, tiêu chí), ' +
      'rồi chạy "1. Cài đặt" lần nữa để tạo Form.');
  }
  const cfg = docCauHinh_();
  const tieuDeNop = cfg.TEN_HOI_THAO + ' - Nộp bài / Paper submission';
  const tieuDeReview = cfg.TEN_HOI_THAO + ' - Phiếu phản biện / Review form';
  const moTaNop = 'Hạn nộp: ' + cfg.HAN_NOP + '. Hãy xóa tên tác giả và đơn vị khỏi file bài trước khi nộp.\n' +
    'Deadline (dd/mm/yyyy): ' + cfg.HAN_NOP + '. Please remove author names and affiliations from your file before submitting.';

  // Không nối Form vào Sheets, để không sinh thêm sheet "Form Responses".
  if (!props.getProperty('FORM_NOP')) {
    const f = FormApp.create(tieuDeNop);
    f.setCollectEmail(true);
    [CAU.hoTen, CAU.donVi, CAU.tenBai].forEach(function (t) { f.addTextItem().setTitle(t).setRequired(true); });
    choPhepNguoiNgoai_(f);
    xuatBan_(f);
    props.setProperty('FORM_NOP', f.getId());
  }
  if (!props.getProperty('FORM_REVIEW')) {
    const f = FormApp.create(tieuDeReview);
    f.addTextItem().setTitle(CAU.token).setRequired(true);
    tachTieuChi_(cfg.TIEU_CHI).forEach(function (t) {
      f.addScaleItem().setTitle(t).setBounds(1, 5).setLabels('Yếu / Poor', 'Tốt / Good').setRequired(true);
    });
    f.addMultipleChoiceItem().setTitle(CAU.deXuat).setChoiceValues(['Nhận / Accept', 'Loại / Reject']).setRequired(true);
    f.addParagraphTextItem().setTitle(CAU.nxTacGia).setRequired(true);
    f.addParagraphTextItem().setTitle(CAU.nxBtc);
    choPhepNguoiNgoai_(f);
    xuatBan_(f);
    props.setProperty('FORM_REVIEW', f.getId());
  }
  if (!props.getProperty('FORM_PB')) {
    const f = FormApp.create(cfg.TEN_HOI_THAO + ' - Đăng ký phản biện / Reviewer registration');
    f.setCollectEmail(true);
    [CAU.hoTen, CAU.donVi].forEach(function (t) { f.addTextItem().setTitle(t).setRequired(true); });
    f.addParagraphTextItem().setTitle(CAU.chuyenMon);
    choPhepNguoiNgoai_(f);
    xuatBan_(f);
    props.setProperty('FORM_PB', f.getId());
  }
  FormApp.openById(props.getProperty('FORM_PB'))
    .setTitle(cfg.TEN_HOI_THAO + ' - Đăng ký phản biện / Reviewer registration')
    .setConfirmationMessage('Đã ghi nhận thông tin. / Your information has been recorded.');
  taoBanXem_(props);
  sapXepThuMuc_(ss, props);
  const linkTraCuu = linkXem_('XEM_TG');
  FormApp.openById(props.getProperty('FORM_NOP')).setTitle(tieuDeNop)
    .setDescription(moTaNop + '\nTra cứu trạng thái bài / Check submission status: ' + linkTraCuu)
    .setConfirmationMessage('Đã nhận bài. / Submission received.\nTra cứu trạng thái / Check status: ' + linkTraCuu);
  FormApp.openById(props.getProperty('FORM_REVIEW')).setTitle(tieuDeReview);

  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('khiNopBai').forForm(props.getProperty('FORM_NOP')).onFormSubmit().create();
  ScriptApp.newTrigger('khiChamBai').forForm(props.getProperty('FORM_REVIEW')).onFormSubmit().create();
  ScriptApp.newTrigger('khiDangKy').forForm(props.getProperty('FORM_PB')).onFormSubmit().create();
  // Trigger cài đặt: onEdit đơn giản không được gửi mail.
  ScriptApp.newTrigger('khiSua').forSpreadsheet(ss).onEdit().create();

  toMau_();
  capNhat_();
  kiemTra();
}

function taoBanXem_(props) {
  Object.keys(BAN_XEM).forEach(function (khoa) {
    if (props.getProperty(khoa)) return;
    const f = SpreadsheetApp.create(BAN_XEM[khoa].ten);
    props.setProperty(khoa, f.getId());
    try {
      DriveApp.getFileById(f.getId()).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e) {
      Logger.log('Không bật được chia sẻ "ai có link đều xem" cho ' + BAN_XEM[khoa].ten + ': ' + e.message);
    }
  });
}

function linkXem_(khoa) {
  const id = PropertiesService.getScriptProperties().getProperty(khoa);
  return id ? 'https://docs.google.com/spreadsheets/d/' + id + '/view' : '';
}

/** Tạo sheet còn thiếu, dropdown, vùng khóa. Không ghi đè cấu hình và mẫu thư đã sửa. */
function taoSheet_(ss) {
  Object.keys(SHEETS).forEach(function (ten) {
    const sh = ss.getSheetByName(ten) || ss.insertSheet(ten);
    sh.getRange(1, 1, 1, SHEETS[ten].length).setValues([SHEETS[ten]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  // Định dạng chữ trước khi ghi, để Sheets không đảo ngày và tháng.
  ss.getSheetByName('CauHinh').getRange('B:B').setNumberFormat('@');
  themDongThieu_(ss.getSheetByName('CauHinh'), CAU_HINH_MAC_DINH);
  themDongThieu_(ss.getSheetByName('MauMail'), MAU_MAIL_MAC_DINH.map(function (r) {
    return r.concat(BIEN_MAU[r[0]]);
  }));
  Object.keys(COT_NGAY).forEach(function (ten) {
    COT_NGAY[ten].forEach(function (cot) {
      const c = chuCot_(ten, cot);
      ss.getSheetByName(ten).getRange(c + '2:' + c).setNumberFormat('dd/MM/yyyy HH:mm');
    });
  });

  const bai = ss.getSheetByName('QuanLyBai');
  const rule = function () { return SpreadsheetApp.newDataValidation(); };
  const tenPb = ss.getRange('HoiDong!B2:B');
  const vung = function (cot) { const c = chuCot_('QuanLyBai', cot); return bai.getRange(c + '2:' + c + '1000'); };
  O_PHAN_BIEN.forEach(function (cot) { vung(cot).setDataValidation(rule().requireValueInRange(tenPb, true).build()); });
  vung('Trạng thái').setDataValidation(rule().requireValueInList(TRANG_THAI, true).build());
  vung('Quyết định').setDataValidation(rule().requireValueInList(['Nhận', 'Loại'], true).build());
  bai.setFrozenColumns(2);

  // Khóa kiểu cảnh báo (chủ file luôn sửa được); riêng Mã bài còn được onEdit trả lại.
  bai.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) {
    if (p.getDescription() === 'hoithao') p.remove();
  });
  const pb = ss.getSheetByName('PhanBien');
  const cDe = chuCot_('PhanBien', 'Đề xuất sửa');
  pb.getRange(cDe + '2:' + cDe + '1000').setDataValidation(rule().requireValueInList(['Nhận / Accept', 'Loại / Reject'], true).build());

  [['Mã bài', 'Thư mục'], ['Đã chấm', 'Đề xuất'], ['Gửi kết quả', 'Tên file gốc']].forEach(function (k) {
    bai.getRange(chuCot_('QuanLyBai', k[0]) + '1:' + chuCot_('QuanLyBai', k[1])).protect()
      .setDescription('hoithao').setWarningOnly(true);
  });

  Object.keys(SHEETS).forEach(function (ten) { dinhDang_(ss.getSheetByName(ten), ten, SHEETS[ten]); });

  const thua = ss.getSheetByName('Sheet1') || ss.getSheetByName('Trang tính1');
  if (thua && thua.getLastRow() === 0) ss.deleteSheet(thua);
}

/** Căn lề, xuống dòng, độ rộng cột. Áp cho cả 1000 dòng để dòng mới cũng đúng kiểu. */
function dinhDang_(sh, khoa, cot) {
  const soDong = Math.max(sh.getLastRow(), 1000);
  if (sh.getMaxRows() < soDong) sh.insertRowsAfter(sh.getMaxRows(), soDong - sh.getMaxRows());
  sh.getRange(1, 1, soDong, cot.length).setVerticalAlignment('middle').setWrap(true);
  sh.getRange(1, 1, 1, cot.length).setFontWeight('bold').setHorizontalAlignment('center')
    .setBackground('#1f4e78').setFontColor('#ffffff');
  cot.forEach(function (ten, i) {
    sh.setColumnWidth(i + 1, DO_RONG[khoa][i]);
    if (CAN_GIUA.indexOf(ten) >= 0) sh.getRange(2, i + 1, soDong - 1, 1).setHorizontalAlignment('center');
    // Chuỗi máy sinh rất dài: cắt gọn để hàng không cao lên.
    if (CAT_GON.indexOf(ten) >= 0) sh.getRange(2, i + 1, soDong - 1, 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  });
  sh.setFrozenRows(1);
}

/** Tô màu QuanLyBai. Quy tắc đứng trước được ưu tiên; TODAY() tự đổi màu theo ngày. */
function toMau_() {
  const ss = ss_();
  const bai = ss.getSheetByName('QuanLyBai');
  const cfg = docCauHinh_();
  const macDinh = {};
  CAU_HINH_MAC_DINH.forEach(function (r) { macDinh[r[0]] = r[1]; });
  const mau = function (khoa) {
    const v = String(cfg[khoa] || '').trim();
    return /^#[0-9a-fA-F]{6}$/.test(v) ? v : macDinh[khoa];
  };
  const tt = '$' + chuCot_('QuanLyBai', 'Trạng thái') + '2';
  const caDong = bai.getRange('A2:' + chuCot_('QuanLyBai', SHEETS.QuanLyBai[SHEETS.QuanLyBai.length - 1]) + '1000');
  const quyTac = function (vung, congThuc, khoa) {
    return SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(congThuc)
      .setBackground(mau(khoa)).setRanges([vung]).build();
  };
  const cQd = chuCot_('QuanLyBai', 'Quyết định');
  const oQd = bai.getRange(cQd + '2:' + cQd + '1000');
  const cTt = chuCot_('QuanLyBai', 'Trạng thái');
  const oTt = bai.getRange(cTt + '2:' + cTt + '1000');
  const MAU_TT = ['MAU_PHAN_CONG', 'MAU_CHOT', 'MAU_DA_GUI', 'MAU_DA_NHAC', 'MAU_REVIEW_XONG'];
  const luat = [
    quyTac(oQd, '=$' + cQd + '2="Nhận"', 'MAU_NHAN'),
    quyTac(oQd, '=$' + cQd + '2="Loại"', 'MAU_LOAI'),
  ];
  // Ô Trạng thái giữ màu trạng thái, kể cả khi cả dòng bị tô đỏ.
  TRANG_THAI.forEach(function (t, i) { luat.push(quyTac(oTt, '=' + tt + '="' + t + '"', MAU_TT[i])); });

  const han = String(cfg.HAN_PHAN_BIEN || '').match(/^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/);
  if (han) {
    const ngayHan = 'DATE(' + Number(han[3]) + ',' + Number(han[2]) + ',' + Number(han[1]) + ')';
    const soNgay = cfg.SO_NGAY_SAP_HAN === '' || isNaN(Number(cfg.SO_NGAY_SAP_HAN)) ? 7 : Number(cfg.SO_NGAY_SAP_HAN);
    const chuaXong = '$A2<>"",' + tt + '<>"Đã review xong",$' + chuCot_('QuanLyBai', 'Gửi kết quả') + '2=""';
    luat.push(quyTac(caDong, '=AND(' + chuaXong + ',TODAY()>' + ngayHan + ')', 'MAU_QUA_HAN'));
    luat.push(quyTac(caDong, '=AND(' + chuaXong + ',TODAY()>=' + ngayHan + '-' + soNgay + ')', 'MAU_SAP_HAN'));
  }
  TRANG_THAI.forEach(function (t, i) { luat.push(quyTac(caDong, '=' + tt + '="' + t + '"', MAU_TT[i])); });
  bai.setConditionalFormatRules(luat);

  // Xem trước màu ngay tại ô cấu hình.
  const ch = ss.getSheetByName('CauHinh');
  ch.getDataRange().getValues().forEach(function (r, i) {
    if (i && String(r[0]).indexOf('MAU_') === 0) ch.getRange(i + 1, 2).setBackground(mau(r[0]));
  });
}

/** Cột đầu là khóa: chỉ thêm những khóa chưa có. */
function themDongThieu_(sh, macDinh) {
  const daCo = sh.getDataRange().getValues().map(function (r) { return r[0]; });
  const thieu = macDinh.filter(function (r) { return daCo.indexOf(r[0]) < 0; });
  if (thieu.length) sh.getRange(daCo.length + 1, 1, thieu.length, thieu[0].length).setValues(thieu);
}

function xuatBan_(form) {
  if (form.supportsAdvancedResponderPermissions()) form.setPublished(true);
}

/** Chỉ tài khoản Workspace mới có tùy chọn này; Gmail thường sẽ báo lỗi và bỏ qua. */
function choPhepNguoiNgoai_(form) {
  try { form.setRequireLogin(false); } catch (e) { /* Gmail thường */ }
}

function kiemTra() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('FORM_NOP')) return thongBao_('Chưa chạy "1. Cài đặt".');
  const nop = FormApp.openById(props.getProperty('FORM_NOP'));
  const review = FormApp.openById(props.getProperty('FORM_REVIEW'));
  const dangKy = FormApp.openById(props.getProperty('FORM_PB'));
  const coFile = nop.getItems(FormApp.ItemType.FILE_UPLOAD).length > 0;
  const xuatBan = [nop, review, dangKy].every(function (f) {
    return !f.supportsAdvancedResponderPermissions() || f.isPublished();
  });
  const cfg = docCauHinh_();
  const thieu = docBang_('QuanLyBai').filter(function (b) {
    return b['Mã bài'] && daChon_(b).length < soCan_(cfg);
  }).map(function (b) { return b['Mã bài']; });
  thongBao_(
    (xuatBan ? '' : 'THIẾU: có Form chưa xuất bản, hãy mở và bấm Xuất bản.\n') +
    (thieu.length ? 'Chưa đủ ' + soCan_(cfg) + ' phản biện: ' + thieu.join(', ') + '\n' : '') +
    (coFile ? 'Form nộp bài đã có câu tải file.' :
      'THIẾU: mở link sửa Form nộp bài và thêm tay một câu "Tải tệp lên" (bắt buộc, 1 tệp).') +
    '\n\nSửa Form nộp bài: ' + nop.getEditUrl() +
    '\nLink gửi cho tác giả: ' + nop.getPublishedUrl() +
    '\nSửa phiếu phản biện: ' + review.getEditUrl() +
    '\nThư mục hồ sơ: ' + thuMucCha_().getUrl() +
    '\nLink đăng ký phản biện (chỉ gửi cho hội đồng): ' + dangKy.getPublishedUrl() +
    '\nFile cho tác giả: ' + linkXem_('XEM_TG') +
    '\nFile cho người phản biện: ' + linkXem_('XEM_PB') +
    '\nChế độ thử: ' + cfg.CHE_DO_THU);
}

// ---------- Nhận bài ----------

function khiNopBai(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const cfg = docCauHinh_();
    const traLoi = {};
    let fileId = '';
    e.response.getItemResponses().forEach(function (ir) {
      if (ir.getItem().getType() === FormApp.ItemType.FILE_UPLOAD) fileId = ir.getResponse()[0];
      else traLoi[ir.getItem().getTitle()] = ir.getResponse();
    });

    const soLonNhat = docBang_('QuanLyBai').reduce(function (m, r) {
      return Math.max(m, Number(String(r['Mã bài']).replace(/\D/g, '')) || 0);
    }, 0);
    const maBai = 'HT' + ('00' + (soLonNhat + 1)).slice(-3);
    const email = e.response.getRespondentEmail();

    const giaTri = {
      'Mã bài': maBai, 'Tên bài': anToan_(traLoi[CAU.tenBai]), 'Ngày nộp': new Date(),
      'Trạng thái': 'Phân công', 'Cảnh báo': 'Chưa đủ phản biện',
      'Tác giả': anToan_(traLoi[CAU.hoTen]), 'Đơn vị': anToan_(traLoi[CAU.donVi]), 'Email tác giả': anToan_(email),
    };
    const sh = sheet_('QuanLyBai');
    // Không dùng appendRow: các ô có dropdown khiến dòng cuối khó đoán.
    const dong = docBang_('QuanLyBai').reduce(function (m, r) { return r['Mã bài'] ? r._dong : m; }, 1) + 1;
    Object.keys(giaTri).forEach(function (cot) { ghi_('QuanLyBai', dong, cot, giaTri[cot]); });

    if (fileId) {
      try {
        luuFile_(maBai, fileId, dong, sh);
      } catch (err) {
        Logger.log('Không tạo được thư mục bài ' + maBai + ': ' + err.message);
      }
    }

    const luu = docBang_('QuanLyBai').filter(function (r) { return r['Mã bài'] === maBai; })[0];
    const du = { ho_ten: traLoi[CAU.hoTen], ten_bai: traLoi[CAU.tenBai], don_vi: traLoi[CAU.donVi],
      ten_file: luu['Tên file gốc'] || '-', ngay_nop: ngay_(luu['Ngày nộp']) };
    if (guiMail_(cfg, 'XAC_NHAN', email, du) === 'OK') ghi_('QuanLyBai', dong, 'Gửi xác nhận', dauGui_(cfg));
    capNhat_();
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}

/** Bài gốc chuyển vào 2_Bai_goc; bản ẩn danh (tên = mã bài) vào 3_Bai_an_danh/<mã bài>. Hai nơi tách nhau để chia sẻ riêng. */
function luuFile_(maBai, fileId, dong, sh) {
  const thuMuc = thuMuc_('anDanh').createFolder(maBai);
  const goc = DriveApp.getFileById(fileId);
  const duoi = (goc.getName().match(/\.[A-Za-z0-9]{1,5}$/) || [''])[0];
  const banSao = goc.makeCopy(maBai + duoi, thuMuc);
  ghi_('QuanLyBai', dong, 'File ẩn danh', banSao.getId());
  sh.getRange(dong, SHEETS.QuanLyBai.indexOf('Thư mục') + 1).setRichTextValue(
    SpreadsheetApp.newRichTextValue().setText('Mở thư mục').setLinkUrl(thuMuc.getUrl()).build());
  ghi_('QuanLyBai', dong, 'Tên file gốc', anToan_(goc.getName()));
  sh.getRange(dong, SHEETS.QuanLyBai.indexOf('File gốc') + 1).setRichTextValue(
    SpreadsheetApp.newRichTextValue().setText('Mở file gốc').setLinkUrl(goc.getUrl()).build());
  goc.moveTo(thuMuc_('goc'));
}

/** Thư mục cha của hội thảo, tạo một lần và nhớ theo ID nên đổi chỗ, đổi tên vẫn dùng được. */
function thuMucCha_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('THU_MUC_CHA');
  if (id) return DriveApp.getFolderById(id);
  const folder = DriveApp.createFolder(docCauHinh_().TEN_HOI_THAO + ' - Hồ sơ');
  props.setProperty('THU_MUC_CHA', folder.getId());
  return folder;
}

function thuMuc_(khoa) {
  const cha = thuMucCha_();
  const co = cha.getFoldersByName(THU_MUC_CON[khoa]);
  return co.hasNext() ? co.next() : cha.createFolder(THU_MUC_CON[khoa]);
}

/** Đưa Sheets quản trị, Form và file xem vào đúng thư mục. Chạy lại nhiều lần được. */
function sapXepThuMuc_(ss, props) {
  Object.keys(THU_MUC_CON).forEach(thuMuc_);
  [[ss.getId(), 'quanTri'], [props.getProperty('FORM_NOP'), 'quanTri'], [props.getProperty('FORM_REVIEW'), 'quanTri'],
    [props.getProperty('FORM_PB'), 'quanTri'], [props.getProperty('XEM_TG'), 'xemTG'],
    [props.getProperty('XEM_PB'), 'xemPB']].forEach(function (x) {
    try {
      DriveApp.getFileById(x[0]).moveTo(thuMuc_(x[1]));
    } catch (e) {
      Logger.log('Không chuyển được file vào ' + THU_MUC_CON[x[1]] + ': ' + e.message);
    }
  });
}

function guiBuXacNhan() {
  guiHangLoat_('thư xác nhận', function (cfg) {
    return docBang_('QuanLyBai').filter(function (r) { return r['Mã bài'] && !daGui_(r['Gửi xác nhận'], cfg); })
      .map(function (r) {
        return {
          loai: 'XAC_NHAN', den: r['Email tác giả'],
          du: { ho_ten: r['Tác giả'], ten_bai: r['Tên bài'], don_vi: r['Đơn vị'],
            ten_file: r['Tên file gốc'] || '-', ngay_nop: ngay_(r['Ngày nộp']) },
          daGui: function () { ghi_('QuanLyBai', r._dong, 'Gửi xác nhận', dauGui_(cfg)); },
        };
      });
  });
}

// ---------- Đăng ký phản biện ----------

/** Thêm người mới vào HoiDong; email đã có thì cập nhật đơn vị và chuyên môn. */
function khiDangKy(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const traLoi = {};
    e.response.getItemResponses().forEach(function (ir) { traLoi[ir.getItem().getTitle()] = ir.getResponse(); });
    const email = String(e.response.getRespondentEmail() || '').trim();
    let ten = String(traLoi[CAU.hoTen] || '').trim();
    if (!email || !ten) return;
    const hoiDong = docBang_('HoiDong');
    const cu = hoiDong.filter(function (h) { return chuanHoa_(h['Email']) === chuanHoa_(email); })[0];
    const giaTri = { 'Đơn vị': anToan_(traLoi[CAU.donVi]), 'Chuyên môn': anToan_(traLoi[CAU.chuyenMon]),
      'Ngày đăng ký': new Date() };
    if (cu) {
      // Giữ nguyên họ tên: QuanLyBai liên kết theo tên.
      Object.keys(giaTri).forEach(function (c) { ghi_('HoiDong', cu._dong, c, giaTri[c]); });
    } else {
      // Trùng tên thì ghi thêm phần đầu email để dropdown phân biệt được.
      if (hoiDong.some(function (h) { return chuanHoa_(h['Họ tên']) === chuanHoa_(ten); })) {
        ten += ' (' + email.split('@')[0] + ')';
      }
      giaTri['Email'] = anToan_(email);
      giaTri['Họ tên'] = anToan_(ten);
      sheet_('HoiDong').appendRow(SHEETS.HoiDong.map(function (c) { return giaTri[c] === undefined ? '' : giaTri[c]; }));
    }
    capNhat_();
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}

// ---------- Phân công ----------

function daChon_(bai) {
  return O_PHAN_BIEN.map(function (c) { return String(bai[c] || '').trim(); }).filter(Boolean);
}

function soCan_(cfg) { return Math.min(O_PHAN_BIEN.length, Number(cfg.SO_PHAN_BIEN) || 1); }

/** Trả về lý do không được chốt; chuỗi rỗng nghĩa là hợp lệ. */
function loiPhanCong_(bai, hoiDong, cfg) {
  const ten = daChon_(bai);
  if (ten.length < soCan_(cfg)) return 'Cần đủ ' + soCan_(cfg) + ' phản biện';
  for (let i = 0; i < ten.length; i++) {
    if (ten.indexOf(ten[i]) !== i) return 'Chọn trùng ' + ten[i];
    const khop = hoiDong.filter(function (h) { return String(h['Họ tên']).trim() === ten[i]; });
    if (khop.length !== 1) return khop.length ? 'Hai người cùng tên ' + ten[i] + ', hãy sửa ở HoiDong' : 'Không có ' + ten[i] + ' trong HoiDong';
    if (!String(khop[0]['Email']).trim()) return ten[i] + ' chưa có email';
    if (chuanHoa_(khop[0]['Email']) === chuanHoa_(bai['Email tác giả'])) return ten[i] + ' là tác giả bài này';
    if (khop[0]['Đơn vị'] && chuanHoa_(khop[0]['Đơn vị']) === chuanHoa_(bai['Đơn vị'])) return ten[i] + ' cùng đơn vị với tác giả';
  }
  return bai['File ẩn danh'] ? '' : 'Bài chưa có file ẩn danh';
}

/** Trigger cài đặt. Sửa phân công/trạng thái ở QuanLyBai, hoặc sửa điểm ở PhanBien. */
function khiSua(e) {
  const sh = e.range.getSheet();
  const ten = sh.getName();
  if (e.range.getRow() < 2) return;
  if (ten === 'CauHinh') { // đổi màu, số ngày hay hạn thì áp dụng ngay
    toMau_();
    capNhat_();
    return;
  }
  if (ten !== 'QuanLyBai' && ten !== 'PhanBien') return;
  const cot = function (c) { return SHEETS[ten].indexOf(c) + 1; };
  const tu = e.range.getColumn();
  const den = tu + e.range.getNumColumns() - 1;
  const motO = e.range.getNumRows() === 1 && tu === den;
  const cham = function (a, b) { return tu <= cot(b) && den >= cot(a); };
  const dong = [e.range.getRow(), e.range.getRow() + e.range.getNumRows() - 1];

  if (ten === 'PhanBien') {
    if (!cham('Điểm sửa', 'Lý do sửa')) return;
  } else {
    if (tu === cot('Mã bài') && motO && e.oldValue !== undefined) {
      e.range.setValue(e.oldValue);
      e.source.toast('Mã bài do hệ thống cấp, không sửa được.');
      return;
    }
    if (!cham('Phản biện 1', 'Phản biện 3') && !cham('Trạng thái', 'Trạng thái')) return;
  }

  // Chọn người rồi chốt ngay thì hai lượt chạy chồng nhau: cho chạy tuần tự, dùng chung khóa với menu gửi.
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) {
    e.source.toast('Hệ thống đang bận. Hãy chọn lại sau ít phút.');
    return;
  }
  try {
    if (ten === 'PhanBien') {
      suaDiem_(e, dong);
    } else {
      const chot = xuLySua_(e, motO, cham('Phản biện 1', 'Phản biện 3'), dong);
      if (chot.length) guiNgayKhiChot_(e, chot);
    }
    capNhat_();
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}

/** Ghi ngày sửa; thiếu lý do hoặc điểm ngoài 1-5 thì không áp dụng. */
function suaDiem_(e, dong) {
  docBang_('PhanBien').forEach(function (p) {
    if (p._dong < dong[0] || p._dong > dong[1] || !p['Mã bài']) return;
    const coSua = p['Điểm sửa'] !== '' || p['Đề xuất sửa'] !== '';
    let ghiChu = '';
    if (coSua) ghiChu = loiSua_(p) || new Date();
    ghi_('PhanBien', p._dong, 'Ngày sửa', ghiChu);
    if (typeof ghiChu === 'string' && ghiChu) e.source.toast(ghiChu);
  });
}

function loiSua_(p) {
  if (!p['Ngày chấm']) return 'CHƯA ÁP DỤNG: người này chưa nộp phiếu';
  if (!String(p['Lý do sửa']).trim()) return 'CHƯA ÁP DỤNG: thiếu lý do sửa';
  const d = p['Điểm sửa'];
  if (d !== '' && !(Number(d) >= 1 && Number(d) <= 5)) return 'CHƯA ÁP DỤNG: điểm phải từ 1 đến 5';
  return '';
}

/** Giá trị có hiệu lực: bản sửa hợp lệ nếu có, không thì điểm người chấm nộp. */
function hieuDinh_(p, cot) {
  const sua = p[cot === 'Điểm TB' ? 'Điểm sửa' : 'Đề xuất sửa'];
  return sua !== '' && sua !== undefined && !loiSua_(p) ? sua : p[cot];
}

/** Trả về mã các bài vừa được chốt hợp lệ. */
function xuLySua_(e, motO, doiNguoi, dong) {
  const cfg = docCauHinh_();
  const hoiDong = docBang_('HoiDong');
  const chot = [];
  docBang_('QuanLyBai').forEach(function (b) {
    if (b._dong < dong[0] || b._dong > dong[1] || !b['Mã bài']) return;
    const ghi = function (ten, v) { ghi_('QuanLyBai', b._dong, ten, v); };
    const thieu = daChon_(b).length < soCan_(cfg) ? 'Chưa đủ phản biện' : '';
    if (doiNguoi) {
      // Đổi người thì phải chốt lại; người mới chỉ nhận thư sau khi chốt.
      ghi('Trạng thái', 'Phân công');
      ghi('Ngày phân công', daChon_(b).length ? new Date() : '');
      ghi('Cảnh báo', thieu);
      return;
    }
    const chon = motO && e.value !== undefined ? e.value : b['Trạng thái'];
    if (chon === 'Chốt') {
      const loi = loiPhanCong_(b, hoiDong, cfg);
      ghi('Cảnh báo', loi);
      ghi('Trạng thái', loi ? 'Phân công' : 'Chốt');
      if (!loi) chot.push(b['Mã bài']);
    } else if (chon === 'Phân công') {
      ghi('Cảnh báo', thieu);
    } else {
      // Các trạng thái sau "Chốt" do hệ thống đặt.
      ghi('Trạng thái', motO && e.oldValue !== undefined ? e.oldValue : 'Phân công');
      e.source.toast('Chỉ chọn "Phân công" hoặc "Chốt".');
    }
  });
  return chot;
}

/** Chốt là gửi: chỉ gửi thư mời của các bài vừa chốt. */
function guiNgayKhiChot_(e, maBai) {
  const cfg = docCauHinh_();
  const bao = function (ma, noiDung) {
    docBang_('QuanLyBai').forEach(function (b) {
      if (ma.indexOf(b['Mã bài']) >= 0) ghi_('QuanLyBai', b._dong, 'Cảnh báo', noiDung);
    });
  };
  try {
    const ds = dsMoi_(cfg, maBai);
    if (!ds.length) return;
    const kq = guiDanhSach_(cfg, ds);
    const van = kq.con ? 'Hết hạn mức mail, còn ' + kq.con + ' thư' : kq.loi.join('; ');
    if (van) bao(maBai, van + '. Dùng menu "Gửi nốt thư mời còn thiếu".');
    e.source.toast('Đã gửi ' + kq.xong + '/' + ds.length + ' thư mời' + (cheDoThu_(cfg) ? ' (chế độ thử).' : '.'));
  } catch (err) {
    bao(maBai, 'Chưa gửi được: ' + err.message);
  }
}

/** Dòng PhanBien còn hiệu lực của một bài: người vẫn đang được chọn và chưa bị hủy. */
function hieuLuc_(bai, phanBien) {
  const ten = daChon_(bai);
  return phanBien.filter(function (p) {
    return p['Mã bài'] === bai['Mã bài'] && !p['Hủy'] && ten.indexOf(p['Phản biện']) >= 0;
  });
}

function emailCua_(hoiDong, ten) {
  const h = hoiDong.filter(function (x) { return String(x['Họ tên']).trim() === ten; })[0];
  return h ? String(h['Email']).trim() : '';
}

/** Đồng bộ PhanBien theo lựa chọn đã chốt và trả về các dòng của bài. */
function dongBo_(bai, hoiDong) {
  const ten = daChon_(bai);
  const form = FormApp.openById(PropertiesService.getScriptProperties().getProperty('FORM_REVIEW'));
  const cauToken = form.getItems().filter(function (i) { return i.getTitle() === CAU.token; })[0].asTextItem();
  const cu = docBang_('PhanBien').filter(function (p) { return p['Mã bài'] === bai['Mã bài']; });

  ten.forEach(function (t) {
    const email = emailCua_(hoiDong, t);
    const cua = cu.filter(function (p) { return p['Phản biện'] === t; });
    // Giữ một dòng: đã chấm, hoặc còn đúng email trong HoiDong.
    const giu = cua.filter(function (p) { return p['Ngày chấm'] || chuanHoa_(p['Email']) === chuanHoa_(email); }).pop();
    cua.forEach(function (p) {
      const huy = p === giu ? '' : 'x';
      if (huy !== p['Hủy']) ghi_('PhanBien', p._dong, 'Hủy', huy);
    });
    if (giu) return;
    const token = Utilities.getUuid();
    const link = form.createResponse().withItemResponse(cauToken.createResponse(token)).toPrefilledUrl();
    const giaTri = { 'Mã bài': bai['Mã bài'], 'Phản biện': t, 'Email': email, 'Mã phản biện': token,
      'Link chấm': link, 'Ngày phân công': bai['Ngày phân công'] || new Date() };
    sheet_('PhanBien').appendRow(SHEETS.PhanBien.map(function (c) { return giaTri[c] === undefined ? '' : giaTri[c]; }));
  });
  cu.forEach(function (p) {
    if (ten.indexOf(p['Phản biện']) < 0 && p['Hủy'] !== 'x') ghi_('PhanBien', p._dong, 'Hủy', 'x');
  });
  return hieuLuc_(bai, docBang_('PhanBien'));
}

function guiThuMoi() {
  guiHangLoat_('thư mời phản biện', function (cfg) { return dsMoi_(cfg); });
}

/** Thư mời còn phải gửi. maBai: chỉ các bài này; bỏ trống là mọi bài đã qua "Chốt". */
function dsMoi_(cfg, maBai) {
  const hoiDong = docBang_('HoiDong');
  const ds = [];
  docBang_('QuanLyBai').forEach(function (b) {
    if (!b['Mã bài'] || TRANG_THAI.indexOf(b['Trạng thái']) < 1) return;
    if (maBai && maBai.indexOf(b['Mã bài']) < 0) return;
    const loi = loiPhanCong_(b, hoiDong, cfg);
    if (loi) {
      ghi_('QuanLyBai', b._dong, 'Cảnh báo', loi);
      ghi_('QuanLyBai', b._dong, 'Trạng thái', 'Phân công');
      return;
    }
    dongBo_(b, hoiDong).forEach(function (p) {
      if (daGui_(p['Ngày mời'], cfg) || p['Ngày chấm']) return;
      const du = { ho_ten: p['Phản biện'], ten_bai: b['Tên bài'], ma_bai: b['Mã bài'],
        link: p['Link chấm'], han_phan_bien: cfg.HAN_PHAN_BIEN };
      ds.push({
        loai: 'MOI_PHAN_BIEN', den: p['Email'], du: du,
        // Đọc file ngay lúc gửi: một file lỗi chỉ làm hỏng thư của nó.
        chuanBi: function () {
          const file = DriveApp.getFileById(b['File ẩn danh']);
          if (file.getSize() < 20 * 1024 * 1024) {
            du.file = 'File bài đính kèm thư này. / The paper is attached.';
            return [file.getBlob().setName(file.getName())];
          }
          if (!cheDoThu_(cfg)) file.addViewer(p['Email']);
          du.file = 'File bài / Paper: ' + file.getUrl();
          return [];
        },
        daGui: function () {
          const dau = dauGui_(cfg);
          ghi_('PhanBien', p._dong, 'Ngày mời', dau);
          ghi_('PhanBien', p._dong, 'Số lần nhắc', '');
          ghi_('PhanBien', p._dong, 'Nhắc gần nhất', '');
          ghi_('QuanLyBai', b._dong, 'Ngày gửi mời', dau);
        },
      });
    });
  });
  return ds;
}

// ---------- Chấm bài ----------

function khiChamBai(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const traLoi = {};
    e.response.getItemResponses().forEach(function (ir) { traLoi[ir.getItem().getTitle()] = ir.getResponse(); });
    const token = String(traLoi[CAU.token] || '').trim();
    const p = docBang_('PhanBien').filter(function (r) { return r['Mã phản biện'] === token; })[0];
    if (!p) return Logger.log('Phiếu có mã phản biện sai: ' + token); // phiếu vẫn còn trong Form

    const diem = tachTieuChi_(docCauHinh_().TIEU_CHI).filter(function (t) { return traLoi[t]; });
    const tb = diem.reduce(function (s, t) { return s + Number(traLoi[t]); }, 0) / (diem.length || 1);
    const giaTri = { 'Ngày chấm': new Date(), 'Điểm TB': Math.round(tb * 100) / 100,
      'Đề xuất': traLoi[CAU.deXuat] || '', 'Nhận xét cho tác giả': anToan_(traLoi[CAU.nxTacGia]),
      'Nhận xét cho ban tổ chức': anToan_(traLoi[CAU.nxBtc]),
      'Chi tiết điểm': diem.map(function (t) { return t + ': ' + traLoi[t]; }).join('; ') };
    // Người chấm nộp lại thì phiếu mới thay cho bản sửa; lưu vết bản sửa cũ.
    if (p['Điểm sửa'] !== '' || p['Đề xuất sửa'] !== '') {
      giaTri['Chi tiết điểm'] += ' | Bản sửa trước đã bỏ: ' + p['Điểm sửa'] + ' ' + p['Đề xuất sửa'] + ' (' + p['Lý do sửa'] + ')';
      ['Điểm sửa', 'Đề xuất sửa', 'Lý do sửa', 'Ngày sửa'].forEach(function (c) { giaTri[c] = ''; });
    }
    Object.keys(giaTri).forEach(function (c) { ghi_('PhanBien', p._dong, c, giaTri[c]); });
    capNhat_();
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}

// ---------- Tiến độ và nhắc ----------

function capNhatTienDo() {
  capNhat_();
  thongBao_('Đã cập nhật QuanLyBai và HoiDong.');
}

/** Tính lại trạng thái, tiến độ từng bài và từng người từ sheet PhanBien. */
function capNhat_() {
  const cfg = docCauHinh_();
  const phanBien = docBang_('PhanBien');
  const nguoi = {};
  docBang_('QuanLyBai').forEach(function (b) {
    if (!b['Mã bài']) return;
    const ten = daChon_(b);
    const dong = hieuLuc_(b, phanBien);
    const xong = dong.filter(function (p) { return p['Ngày chấm']; });
    const cho = dong.filter(function (p) { return daGui_(p['Ngày mời'], cfg) && !p['Ngày chấm']; });
    const daMoiDu = ten.length > 0 && ten.every(function (t) {
      return dong.some(function (p) { return p['Phản biện'] === t && (p['Ngày chấm'] || daGui_(p['Ngày mời'], cfg)); });
    });
    const nhac = dong.reduce(function (m, p) { return Math.max(m, Number(p['Số lần nhắc']) || 0); }, 0);

    let tt = b['Trạng thái'] || 'Phân công';
    if (TRANG_THAI.indexOf(tt) >= 1) {
      tt = !daMoiDu ? 'Chốt' : xong.length === ten.length ? 'Đã review xong' : nhac ? 'Đã nhắc' : 'Đã gửi';
    }
    const tb = xong.reduce(function (s, p) { return s + Number(hieuDinh_(p, 'Điểm TB')); }, 0) / (xong.length || 1);
    const nhan = xong.filter(function (p) { return String(hieuDinh_(p, 'Đề xuất')).indexOf('Nhận') === 0; }).length;
    const giaTri = {
      'Trạng thái': tt,
      'Đã chấm': ten.length ? "'" + xong.length + '/' + ten.length : '',
      'Còn chờ': cho.map(function (p) { return p['Phản biện']; }).join(', '),
      'Số lần nhắc': nhac || '',
      'Nhắc gần nhất': dong.reduce(function (m, p) { return p['Nhắc gần nhất'] || m; }, ''),
      'Điểm TB': xong.length ? Math.round(tb * 100) / 100 : '',
      'Đề xuất': xong.length ? 'Nhận ' + nhan + ', Loại ' + (xong.length - nhan) : '',
    };
    // Chỉ ghi ô thay đổi, vì onEdit bị giới hạn 30 giây.
    Object.keys(giaTri).forEach(function (c) {
      if (String(b[c]) !== String(giaTri[c]).replace(/^'/, '')) ghi_('QuanLyBai', b._dong, c, giaTri[c]);
    });

    dong.forEach(function (p) {
      const n = nguoi[p['Email']] || (nguoi[p['Email']] = { giao: 0, xong: 0, no: [] });
      n.giao++;
      if (p['Ngày chấm']) n.xong++;
      else if (daGui_(p['Ngày mời'], cfg)) n.no.push(p['Mã bài']);
    });
  });
  // Chỉ ghi các cột tiến độ; danh sách người do ban tổ chức nhập.
  docBang_('HoiDong').forEach(function (h) {
    const email = String(h['Email']).trim();
    if (!email) return;
    const n = nguoi[email] || { giao: 0, xong: 0, no: [] };
    sheet_('HoiDong').getRange(h._dong, 4, 1, 4).setValues([[n.giao, n.xong, n.no.length, n.no.join(', ')]]);
  });
  // Lỗi ở file xem không được làm hỏng việc nhận bài hay gửi thư.
  try {
    capNhatBanXem_(cfg);
  } catch (err) {
    Logger.log('Không cập nhật được file xem: ' + err.message);
  }
}

function capNhatBanXem_(cfg) {
  const bai = docBang_('QuanLyBai').filter(function (b) { return b['Mã bài']; });
  const phanBien = docBang_('PhanBien');

  // Tác giả: không mã bài, không tên người, không kết quả. Xếp theo tên bài để không lộ thứ tự nộp.
  ghiBanXem_('XEM_TG', bai.map(function (b) {
    const tt = daGui_(b['Gửi kết quả'], cfg) ? 'Đã có kết quả, xem email / Decision sent by email'
      : b['Trạng thái'] === 'Đã review xong' ? 'Chờ quyết định / Awaiting decision'
      : b['Trạng thái'] === 'Đã gửi' || b['Trạng thái'] === 'Đã nhắc' ? 'Đang phản biện / Under review'
      : 'Đã nhận bài / Received';
    return [b['Tên bài'], ngay_(b['Ngày nộp']), b['File ẩn danh'] ? 'Có / Yes' : 'Chưa / No', tt];
  }).sort(function (x, y) { return String(x[0]).localeCompare(String(y[0])); }));

  // Người phản biện: không tên bài, tác giả, email, điểm.
  const dong = [];
  bai.forEach(function (b) {
    hieuLuc_(b, phanBien).forEach(function (p) {
      const moi = daGui_(p['Ngày mời'], cfg);
      const lan = moi ? Number(p['Số lần nhắc']) || 0 : 0;
      dong.push([b['Mã bài'], p['Phản biện'],
        p['Ngày chấm'] ? 'Đã chấm' : lan ? 'Đã nhắc' : moi ? 'Đã mời' : 'Chưa gửi thư',
        moi ? ngay_(p['Ngày mời']) : '', lan || '', lan ? ngay_(p['Nhắc gần nhất']) : '', cfg.HAN_PHAN_BIEN]);
    });
  });
  ghiBanXem_('XEM_PB', dong);
}

/** Ghi lại cả bảng bằng giá trị thuần; file xem không chứa gì ngoài những cột này. */
function ghiBanXem_(khoa, dong) {
  const id = PropertiesService.getScriptProperties().getProperty(khoa);
  if (!id) return;
  const sh = SpreadsheetApp.openById(id).getSheets()[0];
  const bang = [BAN_XEM[khoa].cot].concat(dong.map(function (r) { return r.map(anToan_); }));
  const cuoi = sh.getLastRow();
  sh.getRange(1, 1, bang.length, bang[0].length).setNumberFormat('@').setValues(bang);
  if (cuoi > bang.length) sh.getRange(bang.length + 1, 1, cuoi - bang.length, bang[0].length).clearContent();
  dinhDang_(sh, khoa, BAN_XEM[khoa].cot);
}

function guiThuNhac() {
  guiHangLoat_('thư nhắc', function (cfg) {
    const phanBien = docBang_('PhanBien');
    const hoiDong = docBang_('HoiDong');
    const ds = [];
    docBang_('QuanLyBai').forEach(function (b) {
      if (!b['Mã bài'] || daGui_(b['Gửi kết quả'], cfg)) return; // đã có kết quả thì thôi nhắc
      hieuLuc_(b, phanBien).forEach(function (p) {
        if (p['Ngày chấm'] || !daGui_(p['Ngày mời'], cfg)) return;
        // Email đã sửa ở HoiDong: không nhắc địa chỉ cũ, phải "Gửi thư mời" lại.
        if (chuanHoa_(p['Email']) !== chuanHoa_(emailCua_(hoiDong, p['Phản biện']))) return;
        const lan = (Number(p['Số lần nhắc']) || 0) + 1;
        ds.push({
          loai: 'NHAC', den: p['Email'],
          du: { ho_ten: p['Phản biện'], ten_bai: b['Tên bài'], ma_bai: b['Mã bài'], link: p['Link chấm'],
            han_phan_bien: cfg.HAN_PHAN_BIEN, lan_nhac: lan, ngay_moi: ngay_(p['Ngày mời']) },
          daGui: function () {
            ghi_('PhanBien', p._dong, 'Số lần nhắc', lan);
            ghi_('PhanBien', p._dong, 'Nhắc gần nhất', dauGui_(cfg));
          },
        });
      });
    });
    return ds;
  });
}

function ngay_(v) {
  return v instanceof Date ? Utilities.formatDate(v, ss_().getSpreadsheetTimeZone(), 'dd/MM/yyyy') : (v || '-');
}

// ---------- Kết quả ----------

function guiKetQua() {
  guiHangLoat_('thư kết quả', function (cfg) {
    const phanBien = docBang_('PhanBien');
    return docBang_('QuanLyBai').filter(function (b) {
      return b['Mã bài'] && (b['Quyết định'] === 'Nhận' || b['Quyết định'] === 'Loại') && !daGui_(b['Gửi kết quả'], cfg);
    }).map(function (b) {
      const nhanXet = hieuLuc_(b, phanBien).filter(function (p) { return p['Ngày chấm']; }).map(function (p, i) {
        return 'Phản biện / Reviewer ' + (i + 1) + ': ' + p['Nhận xét cho tác giả'];
      }).join('\n\n');
      return {
        loai: b['Quyết định'] === 'Nhận' ? 'NHAN' : 'LOAI', den: b['Email tác giả'],
        du: { ho_ten: b['Tác giả'], ten_bai: b['Tên bài'], nhan_xet: nhanXet || '(Không có / None)' },
        daGui: function () { ghi_('QuanLyBai', b._dong, 'Gửi kết quả', dauGui_(cfg)); },
      };
    });
  });
}

// ---------- Gửi mail ----------

/** Chế độ thử ghi dấu "THỬ ..."; khi chạy thật, dấu đó được coi là chưa gửi. */
function dauGui_(cfg) {
  return cheDoThu_(cfg)
    ? 'THỬ ' + Utilities.formatDate(new Date(), ss_().getSpreadsheetTimeZone(), 'dd/MM/yyyy HH:mm')
    : new Date();
}

function daGui_(dau, cfg) {
  return !!dau && (cheDoThu_(cfg) || String(dau).indexOf('THỬ') !== 0);
}

function guiHangLoat_(ten, layDanhSach) {
  const ui = SpreadsheetApp.getUi();
  const cfg = docCauHinh_();
  const lock = LockService.getDocumentLock();
  const ban = 'Đang có một lượt gửi khác chạy. Hãy thử lại sau.';
  const trongRong = 'Không có ' + ten + ' nào cần gửi. (Thư mời: xem cột Cảnh báo.)';
  if (!lock.tryLock(1000)) return thongBao_(ban);
  let soThu;
  try {
    soThu = layDanhSach(cfg).length;
    if (!soThu) capNhat_();
  } finally {
    lock.releaseLock();
  }
  if (!soThu) return thongBao_(trongRong);
  const hoi = 'Sẽ gửi ' + soThu + ' ' + ten + '. Hạn mức còn lại hôm nay: ' + MailApp.getRemainingDailyQuota() + '.\n' +
    (cheDoThu_(cfg) ? 'CHẾ ĐỘ THỬ: mọi thư chỉ gửi về bạn.' : 'GỬI THẬT cho người nhận.') + '\nTiếp tục?';
  // Không giữ khóa trong lúc chờ bấm, để việc chốt bài không bị kẹt.
  if (ui.alert(hoi, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;

  if (!lock.tryLock(1000)) return thongBao_(ban);
  let ketQua = trongRong;
  try {
    const ds = layDanhSach(cfg);
    if (ds.length) {
      const kq = guiDanhSach_(cfg, ds);
      ketQua = 'Đã gửi ' + kq.xong + '/' + ds.length + '.' +
        (kq.con ? '\nHết hạn mức, còn ' + kq.con + ' thư. Chạy lại vào ngày mai.' : '') +
        (kq.loi.length ? '\nLỗi:\n' + kq.loi.join('\n') : '');
    }
    capNhat_();
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  thongBao_(ketQua); // sau cùng, vì hộp thoại chặn script tới khi bấm OK
}

function guiDanhSach_(cfg, ds) {
  let xong = 0;
  const loi = [];
  for (let i = 0; i < ds.length; i++) {
    const m = ds[i];
    try {
      const dinhKem = m.chuanBi ? m.chuanBi() : [];
      if (guiMail_(cfg, m.loai, m.den, m.du, dinhKem) === 'HET_HAN_MUC') break;
      // Đánh dấu ngay sau từng thư để chạy lại không gửi trùng.
      m.daGui();
      SpreadsheetApp.flush();
      xong++;
    } catch (err) {
      loi.push(m.den + ': ' + err.message);
    }
  }
  return { xong: xong, loi: loi, con: ds.length - xong - loi.length };
}

/** Link file xem gắn cuối thư: tác giả lúc xác nhận, người phản biện lúc mời và nhắc. */
function linkTheoThu_(loai) {
  const khoa = loai === 'XAC_NHAN' ? 'XEM_TG' : loai === 'MOI_PHAN_BIEN' || loai === 'NHAC' ? 'XEM_PB' : '';
  const link = khoa && linkXem_(khoa);
  if (!link) return '';
  return '\n\n----------\n' + (khoa === 'XEM_TG' ? 'Tra cứu trạng thái bài / Check submission status: '
    : 'Tiến độ phản biện / Review progress: ') + link;
}

/** Trả về 'OK' hoặc 'HET_HAN_MUC'. */
function guiMail_(cfg, loai, den, du, dinhKem) {
  if (MailApp.getRemainingDailyQuota() < 1) return 'HET_HAN_MUC';
  const mau = docBang_('MauMail').filter(function (r) { return r['Loại'] === loai; })[0];
  const dien = function (s) {
    return String(s).replace(/\{\{(\w+)\}\}/g, function (goc, k) {
      if (k === 'ten_hoi_thao') return cfg.TEN_HOI_THAO;
      return du[k] === undefined ? goc : String(du[k]);
    });
  };
  const thu = cheDoThu_(cfg);
  const mail = {
    to: thu ? Session.getEffectiveUser().getEmail() : den,
    subject: (thu ? '[THỬ, người nhận thật: ' + den + '] ' : '') + dien(mau['Tiêu đề']),
    body: dien(mau['Nội dung']) + linkTheoThu_(loai),
    name: cfg.TEN_NGUOI_GUI || cfg.TEN_HOI_THAO,
  };
  if (cfg.EMAIL_PHAN_HOI) mail.replyTo = cfg.EMAIL_PHAN_HOI;
  if (dinhKem && dinhKem.length) mail.attachments = dinhKem;
  MailApp.sendEmail(mail);
  return 'OK';
}

// ---------- Tiện ích ----------

/** Chỉ gửi thật khi ô ghi đúng "KHÔNG". */
function cheDoThu_(cfg) {
  return String(cfg.CHE_DO_THU).trim().toUpperCase().normalize('NFC') !== 'KHÔNG';
}

function ss_() {
  // onEdit là trigger đơn giản, không được gọi openById.
  return SpreadsheetApp.getActive() || SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SS_ID'));
}

function sheet_(ten) { return ss_().getSheetByName(ten); }

function docBang_(ten) {
  const v = sheet_(ten).getDataRange().getValues();
  return v.slice(1).map(function (dong, i) {
    const o = { _dong: i + 2 };
    v[0].forEach(function (cot, j) { o[cot] = dong[j]; });
    return o;
  });
}

function ghi_(ten, dong, cot, giaTri) {
  sheet_(ten).getRange(dong, SHEETS[ten].indexOf(cot) + 1).setValue(giaTri);
}

function docCauHinh_() {
  const cfg = {};
  docBang_('CauHinh').forEach(function (r) {
    const v = r['Giá trị'];
    // Sheets tự đổi "31/03/2027" thành kiểu ngày.
    cfg[r['Khóa']] = v instanceof Date
      ? Utilities.formatDate(v, ss_().getSpreadsheetTimeZone(), 'dd/MM/yyyy') : v;
  });
  return cfg;
}

function chuCot_(ten, cot) { return String.fromCharCode(65 + SHEETS[ten].indexOf(cot)); }

function tachTieuChi_(s) {
  return String(s).split(',').map(function (t) { return t.trim(); }).filter(Boolean);
}

function chuanHoa_(s) { return String(s || '').trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' '); }

/** Chặn người nộp chèn công thức vào bảng tính. */
function anToan_(s) {
  const t = String(s === undefined || s === null ? '' : s);
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

function thongBao_(noiDung) {
  Logger.log(noiDung);
  // Chạy từ trình soạn script thì không có hộp thoại, chỉ xem được trong Execution log.
  try { SpreadsheetApp.getUi().alert(noiDung); } catch (e) { /* không có giao diện */ }
}
