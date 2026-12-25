# Paper đã đọc

Web tĩnh ghi lại các research paper đã đọc và nội dung chính của từng bài. Chạy bằng GitHub Pages từ nhánh `main`, không cần build.

## Thêm một paper

Mọi nội dung nằm trong `papers.json`. Mỗi paper là một object:

| Trường | Ý nghĩa |
|---|---|
| `id` | Tên ngắn không dấu, dùng làm link (`#id`) |
| `cover` | Hình bìa: `array`, `print`, `reflector`, `lens` hoặc `orbit` (vẽ trong `covers.js`) |
| `title`, `authors`, `venue`, `year`, `doi` | Thông tin trích dẫn |
| `status` | `next` (nên đọc tiếp), `reading` hoặc `read` |
| `started`, `finished` | Ngày `YYYY-MM-DD`; để `null` khi chưa có |
| `why`, `access` | Cho paper `next`: lý do nên đọc và cách tải |
| `link` | Link thay cho `doi` khi không có DOI |
| `tags` | Từ khóa, dùng cho ô tìm kiếm |
| `summary` | Tóm tắt 1 đến 2 câu |
| `keyIdeas` | Các ý chính, điền khi đọc xong |
| `satellite` | Liên hệ với thiết kế anten vệ tinh |
| `terms` | Danh sách `{ term, note }` |

Paper `next` hiện theo đúng thứ tự trong file. Khi bắt đầu đọc, đổi `status` sang `reading` và điền `started`.

Repo chỉ chứa ghi chú, không đưa file PDF của paper lên vì lý do bản quyền.

## Xem thử trên máy

```
python3 -m http.server
```

rồi mở http://localhost:8000.
