# TilesHop – Layout UI prototype

Prototype layout UI tĩnh (HTML + JS thuần, một file), giao diện tiếng Anh. Không cần build.

## Chạy
- Mở `index.html` bằng trình duyệt, hoặc phục vụ thư mục này bằng web server tĩnh bất kỳ (Netlify, `npx serve`, `python -m http.server`).
- Bộ chọn phiên bản: v7.0, v8.0, v9.0, v10.0 (mặc định; v5.0, v6.0 đã gỡ 11/12/2026, link #v1–#v6 chuyển sang v10.0). Panel bên cạnh có nút nhảy tới từng màn.
- v8/v9 có luồng FTUE: Logo → Loading → VIP → Genre → Song → Play → Result (2 bước, có quảng cáo xen giữa).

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
