# TilesHop – Layout UI prototype

Prototype layout UI tĩnh (HTML + JS thuần, một file), giao diện tiếng Anh. Không cần build.

## Chạy
- Mở `index.html` bằng trình duyệt, hoặc phục vụ thư mục này bằng web server tĩnh bất kỳ (Netlify, `npx serve`, `python -m http.server`).
- Bộ chọn phiên bản: v7.0, v8.0, v9.0, v10.0 (mặc định), v11.0, v12.0, v14.0, endless-booster (v13, link `#endless-booster` hoặc `#v13`: v10.0 không có mở khóa Endless, không có tab All Song / My Song) (link #v1–#v6 chuyển sang v10.0). Panel bên cạnh có nút nhảy tới từng màn.
- endless-booster (v13): trước khi bóng nảy có New Element → chọn booster → giới thiệu booster → Prepare-Play; bật/tắt từng cái trong panel (3 popup vẽ bằng SVG/CSS, khung demo là Canvas `<pp-demo>` kéo được; không còn dùng ảnh trong `preplay/`). Mở thẳng vào Home; FTUE chỉ chạy khi bấm trong panel. Bài đã đạt 3★ có công tắc Casual / Endless trong popup chọn booster.
- v10.0: chọn bài xong (bài thường và tutorial) → màn Prepare-Play như v13, giữ màn hình để bắt đầu; không có 3 popup New Element / booster. Bật/tắt trong panel.
- Chuyển màn (vào bài, về Home từ Result): chọn trong panel, mục Screen transition: Stage curtains (mặc định) hoặc Vinyl disc; bấm là chọn và xem thử, trình duyệt nhớ lựa chọn. Vinyl disc có tiếng nhạc bị khựng đĩa: bài đang nghe thử (hoặc bài sắp vào) tụt tốc độ rồi dừng, sau đó là tiếng whoosh khi đĩa biến mất (`scrPlay`), không dùng file.
- v10.0: màn chơi (và Prepare-Play) dựng theo video `game-play.mp4`, chơi được: giữ + kéo để đưa bóng tới tile. Mã trong `playscene.js` (Canvas), nền trong `play/`. Panel mục Play scene: bật/tắt scene, banner hướng dẫn, tự chơi, thanh tiến trình Vertical / Horizontal, nút Complete / Fail. Bài có nhạc preview thì nhịp tile chạy theo nhạc; bài khác không có tiếng.
- v10.0: nhóm panel "Score & Result disc" (chung cho Casual và Endless), bật tắt riêng từng phần:
  - Perfect+ (mặc định tắt): 3 vùng chạm từ giữa ra mép = Perfect+ / Perfect / Great, trượt = Miss; "Show hit zones" tô màu vùng. `PS_PLUS`.
  - New score formula (mặc định bật): điểm mỗi tile = Great 10 / Perfect 20 / Perfect+ 30 × hệ số chuỗi (1; từ 10: 1,2; từ 25: 1,5; từ 50: 2). `PS_SC` trong `playscene.js`.
  - Result disc (mặc định bật, bản Result 2 bước): đĩa nhạc + vành tiến trình. Casual: 3 mốc sao (1/3, 2/3, hết bài) + 3 mốc gem (40 / 60 / 80% điểm tối đa). Endless: crown ở loop 1–3, gem ở loop 4–6. Mốc đã đạt được lưu (trong phiên), không hiện lại. `RD` trong `index.html`.
- v10.0: lớp Bonus "hất bóng" ở bài thường (không có trong tutorial, Endless): tối đa 2 tile vàng mỗi bài, vuốt lên → bay ~2,4 s, ăn 5 gem, tự đáp. Tile bay qua tự cộng điểm như chạm Perfect; không vuốt thì ván chơi y như Classic. Panel: Play scene › Bonus: On / By rule (mặc định từ 30/12/2026; máy đã lưu lựa chọn cũ giữ nguyên) / Off. Số chỉnh: `PS_BN` (`playscene.js`), luật mở / ẩn: `BN_R` (`index.html`).
- v10.0 (30/12/2026): dạy cơ chế hất bóng, brief `tmp/briefs/20261230-day-bonus-hat-bong.md`. Ba mức theo `bnOk` (số lần người chơi tự vuốt, auto-play không tính): 0 chữ SWIPE UP! + mũi tên + cột sáng hiện từ 4 phách trước (tối thiểu 1,5 s), vuốt từ lúc gợi ý hiện là được giữ lại (chữ đổi thành READY!), gem xếp thẳng; 1 chỉ mũi tên + cột sáng; 2 chỉ tile vàng. Ở mức 2, bỏ qua 2 lần liền thì tile kế về mức 1; hất được thì về mức 2. Mức 0 + bóng chạm tile hất mà chưa vuốt + chưa dừng đủ 2 lần (`bnStop`): đồng hồ ván và nhạc dừng, nền tối 60%, hiện bàn tay vuốt lên; vuốt → tiếp ngay, 5 s không vuốt → hết tối rồi chơi tiếp sau 0,5 s (có ngón tay). Sau khi đáp: dòng 2 s gần chỗ đếm gem (`Fly to grab gems!` một lần khi ăn được gem; `Drag while flying to grab gems` tối đa 2 lần khi không ăn được gem nào). `bonus_flick` thêm `teach_level`, `success_n`, `paused`, `pause_ms`. Lưu trong localStorage (`tileshop-layout-playscene`): `bnOk`, `bnStop`, `bnSk`, `bnEx`, `bnOpen`, `bnHide`, `bnClean`, `bnMiss`, `psDim`. Panel Play scene › Bonus: mức hiện tại, nút Level 0 / 1 / 2 (đặt `bnOk` = 0 / 1 / 2), `Open now`, `Reset lesson` (xóa cả `bnStop`), công tắc `Dim & pause`. Mọi số giả định ở `PS_BN`. Chỉ v10: v12, v14, Tutorial, Endless không đổi.
- v10.0 và v14.0: bài tutorial = 10 tile rộng bằng lane → 10 tile 3/5 lane so le → bay lên trời ~3 s → chơi bình thường, có lời khen (hằng số `PS_TUT` trong `playscene.js`). Popup rơi bóng: thanh tiến trình, đếm ngược 5 s, Keep Going / Try Again, "Tap to skip countdown" ở dưới (`uxR()`).
- v14.0 (link `#v14`) = v10.0 + phương án thử UX (code: `S.v14`, `#phone.v14`). Panel mục UX trial: "Friendly fail" (màn Result khi thua) và "Home opens gradually" (có nút nhảy tới mốc 0 / 1 / 2 / 3 / 5+ bài).
- v10.0 và v14.0: SFX giao diện (bấm nút, mở/đóng popup, đĩa Settings + chip, đổi màn), tổng hợp bằng code (`uiSfx`, `uiScene`; âm lượng ở `UI_VOL`). Tắt bằng Settings › Sound. Màn Result có tiếng báo Complete / Failed (theo Sound) ; nhạc nền lặp (theo Music) chạy ở mọi màn từ Loading trở đi, im khi nghe thử, quảng cáo, chuyển màn, đang chơi: `resBake`, `resStart`, `bgmSync`, âm lượng ở `RES_VOL`. Trình duyệt chỉ cho phát sau lần chạm đầu tiên.
- Popup mini leaderboard ở Result (v10–v13; v7–v9 không có) mặc định tắt; bật/tắt trong panel, trình duyệt nhớ lựa chọn.
- Từ v8.0 có luồng FTUE: Logo → Loading → VIP → Genre → Song → Play → Result (2 bước, có quảng cáo xen giữa).

## Cấu trúc
| Đường dẫn | Nội dung |
|---|---|
| `index.html` | Prototype chính (state, layer, màn hình, CSS theo phiên bản `#phone.vN`) |
| `playscene.js`, `play/` | Màn chơi v10 + ảnh nền xanh / cam |
| `discover.html` | Màn Discover tham chiếu |
| `songcard/` | Ảnh bìa song card (510×107) |
| `homeicon/` | Icon sự kiện / IAP / nút Play ở Home |
| `ftue/` | Ảnh màn FTUE (logo, loading, genre, song header, nền VIP) |

## Lưu ý
- Tài liệu nội bộ dự án Tiles Hop: chỉ đẩy lên repo **private**.
- Chưa kiểm trên thiết bị thật; đã kiểm bằng Chrome headless (khung điện thoại).

- v10.0: màn Tutorial Song lúc đầu không có đĩa; lần nghe thử đầu tiên đĩa hiện ra, đẩy danh sách xuống và ở lại luôn (`ftNoDisc`, `ftDiscIn`). Mọi màn Kết quả: 8 bài, [See More] mở đủ 20 (`rec8`, `recCut`). v14.0 không đổi.
