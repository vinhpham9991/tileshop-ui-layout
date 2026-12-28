# TilesHop – Layout UI prototype

Prototype layout UI tĩnh (HTML + JS thuần, một file), giao diện tiếng Anh. Không cần build.

## Chạy
- Mở `index.html` bằng trình duyệt, hoặc phục vụ thư mục này bằng web server tĩnh bất kỳ (Netlify, `npx serve`, `python -m http.server`).
- Bộ chọn phiên bản: v7.0, v8.0, v9.0, v10.0 (mặc định), v11.0, v12.0, endless-booster (v13, link `#endless-booster` hoặc `#v13`: v10.0 không có mở khóa Endless, không có tab All Song / My Song) (link #v1–#v6 chuyển sang v10.0). Panel bên cạnh có nút nhảy tới từng màn.
- endless-booster (v13): trước khi bóng nảy có New Element → chọn booster → giới thiệu booster → Prepare-Play; bật/tắt từng cái trong panel (3 popup vẽ bằng SVG/CSS, khung demo là Canvas `<pp-demo>` kéo được; không còn dùng ảnh trong `preplay/`). Mở thẳng vào Home; FTUE chỉ chạy khi bấm trong panel. Bài đã đạt 3★ có công tắc Casual / Endless trong popup chọn booster.
- v10.0: chọn bài xong (bài thường và tutorial) → màn Prepare-Play như v13, giữ màn hình để bắt đầu; không có 3 popup New Element / booster. Bật/tắt trong panel.
- Chuyển màn (vào bài, về Home từ Result): chọn trong panel, mục Screen transition: Stage curtains (mặc định) hoặc Vinyl disc; bấm là chọn và xem thử, trình duyệt nhớ lựa chọn.
- Popup mini leaderboard ở Result (v10–v13; v7–v9 không có) mặc định tắt; bật/tắt trong panel, trình duyệt nhớ lựa chọn.
- Từ v8.0 có luồng FTUE: Logo → Loading → VIP → Genre → Song → Play → Result (2 bước, có quảng cáo xen giữa).

## Cấu trúc
| Đường dẫn | Nội dung |
|---|---|
| `index.html` | Prototype chính (state, layer, màn hình, CSS theo phiên bản `#phone.vN`) |
| `discover.html` | Màn Discover tham chiếu |
| `songcard/` | Ảnh bìa song card (510×107) |
| `homeicon/` | Icon sự kiện / IAP / nút Play ở Home |
| `ftue/` | Ảnh màn FTUE (logo, loading, genre, song header, nền VIP) |

## Lưu ý
- Tài liệu nội bộ dự án Tiles Hop: chỉ đẩy lên repo **private**.
- Chưa kiểm trên thiết bị thật; đã kiểm bằng Chrome headless (khung điện thoại).
