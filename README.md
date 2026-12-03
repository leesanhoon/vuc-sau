# Vực Sâu

Lái chiếc tàu ngầm nhỏ xuống đáy vực tối, chỉ có ngọn đèn pha trước mũi, tìm 5 hộp đen trong 5 xác tàu đắm trước khi cạn dưỡng khí.

**▶ Chơi ngay trên trình duyệt: https://vucsau.tanninh.id.vn** (máy tính và điện thoại, không cần cài)

<p align="center">
<img src="prototypes/vuc-sau/evidence/live.png" width="48%" alt="Vực Sâu">
<img src="prototypes/vuc-sau/evidence/wreck.png" width="48%" alt="Vực Sâu">
</p>

- **Thể loại:** Khám phá 3D không khí điện ảnh, góc nhìn thứ ba (three.js, WebAudio)
- **Điều khiển:** A/D quay · W/S tiến lùi · Space nổi · Shift lặn · F đèn pha · Q sonar · E thu hộp đen · C bản đồ · M tiếng · Esc dừng. Điện thoại: cần đi trái, nút bên phải.
- **Công nghệ:** HTML5 + JavaScript thuần, không cần build; deploy GitHub Pages.

## Chạy local

```bash
git clone https://github.com/leesanhoon/vuc-sau
cd vuc-sau
python3 -m http.server 8000   # mở http://localhost:8000
```

## Cấu trúc

- `prototypes/vuc-sau/` — mã nguồn game (`index.html`, `game.js`, ...) và ảnh chụp kiểm thử trong `evidence/`
- `design/game-brief.md` — bản mô tả game một trang: ý tưởng, lối chơi, tính năng
- `.claude/`, `studio-tests/` — bộ công cụ [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) (MIT) dùng để dựng game

Bản README gốc của bộ công cụ: [docs/STUDIO-README.md](docs/STUDIO-README.md).
