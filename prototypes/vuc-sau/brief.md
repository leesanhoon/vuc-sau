# Game Brief: Vực Sâu

## In your words
"Tôi muốn làm một game thể loại khác nhưng giống như này" (bài Tidewright — game 3D lái thuyền buồm trong bão, một file HTML). Chọn: lặn tàu ngầm dưới đáy biển tối, bật đèn tìm xác tàu.

**Pitch:** Lái chiếc tàu ngầm nhỏ xuống đáy vực tối, chỉ có ngọn đèn pha trước mũi, tìm 5 hộp đen nằm trong 5 xác tàu đắm trước khi cạn dưỡng khí.

**Genre:** khám phá 3D không khí điện ảnh (atmospheric exploration), góc nhìn thứ ba sau tàu.

**Controls:** A/D quay trái phải; W/S tiến lùi; Space nổi lên; Shift lặn xuống; F bật/tắt đèn pha; Q phát sóng sonar (chỉ hướng xác tàu gần nhất); E thu hộp đen khi ở gần; C bản đồ; M tắt tiếng; Esc tạm dừng. Điện thoại: cần đi bên trái, nút lên/xuống/sonar/đèn/thu bên phải.

**Question:** Một game 3D lặn biển tối, thắp đèn đi tìm, nằm gọn trong một trang web, có giữ được cảm giác "điện ảnh" như Tidewright không?

## Look and references
- Look: đáy biển đêm xanh đen, sương nước dày, bụi biển trôi lơ lửng trong luồng đèn, tia sáng mờ từ mặt nước phía trên, sứa phát sáng xanh lam, cá đèn lồng, rong biển đung đưa, đá ngầm, xác tàu gỗ và tàu sắt nằm nghiêng. Màn hình tiêu đề chữ có chân lớn, dòng giới thiệu nghiêng, nút "LẶN XUỐNG" viền vàng, dòng phím tắt nhỏ — cùng tinh thần trình bày với ảnh tham khảo.
- References: chỉ mượn CẢM GIÁC của Tidewright (một file, 3D, ánh đèn ấm giữa bóng tối, nhiệm vụ thắp/thu 5 thứ). 
- Avoid: không dùng tên Tidewright, quần đảo Thrumming, Long Gale, hải đăng, thuyền buồm, câu chữ hay bố cục giống y bản gốc.

## First minute
Màn tiêu đề: tàu ngầm lơ lửng, đèn pha rọi xuống. Bấm LẶN XUỐNG. Tàu chìm dần, ánh sáng mặt nước tắt dần. Bấm Q: vòng sonar lan ra, một tiếng "ping" vọng lại và mũi tên hướng về xác tàu gần nhất. Lái tới, đèn pha quét qua mạn tàu gỗ mục, thấy hộp đen nhấp nháy đỏ, bấm E thu.

## Challenge
- Dưỡng khí giảm liên tục; lên gần mặt nước (độ sâu < 8m) thì nạp lại — xác tàu càng xa càng sâu.
- Áp suất: xuống quá sâu so với độ bền vỏ thì vỏ nứt (mất giáp); mỗi hộp đen thu được gia cố vỏ thêm, mở đường xuống sâu hơn.
- Sứa điện: chạm vào mất giáp; chúng phát sáng mạnh lên ("!") trước khi phóng điện.
- Cá mập vực (lươn lớn): bị ánh đèn pha thu hút. Tắt đèn để lẩn; khi sắp lao tới thì mắt nó đỏ rực và rít lên (dấu hiệu báo trước).
- Thắng: thu đủ 5 hộp đen rồi trở về phao nổi trên mặt. Thua: hết dưỡng khí hoặc vỡ vỏ.

## Features
- 3D bằng three.js (nhúng trong trang), đáy biển sinh ngẫu nhiên có seed, sương, hạt bụi, tia sáng.
- Đèn pha (SpotLight) có bóng, đèn chớp hộp đen, sứa phát sáng.
- Âm thanh WebAudio: tiếng ù đáy biển, ping sonar, bọt nước, cảnh báo.
- HUD: độ sâu, dưỡng khí, vỏ tàu, hộp đen x/5, la bàn.

## Out of scope
Nhiều màn, lưu game, nâng cấp mua bán, nhiều loại tàu, cốt truyện dài.
