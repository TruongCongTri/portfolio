# Cách tôi làm việc cùng AI agent trong dự án NestJS và Next.js

Tài liệu này mô tả cách tôi dùng AI coding agent cho mọi dự án có backend NestJS và frontend Next.js: những gì tôi chuẩn bị sẵn trong mỗi repository, quy trình tôi lặp lại cho từng tính năng, cách giữ hai repository luôn khớp nhau, những việc tôi giao cho agent, cách tôi kiểm tra kết quả và review code agent viết, những gì agent được phép động tới, những loại test một tính năng cần có trước khi phát hành, cách tôi kiểm soát chi phí token, và cách tôi đưa tính năng AI vào sản phẩm.

Dự án nào thì cách chia việc cũng như nhau. Agent viết code và viết test. Tôi giữ spec, đưa ra các quyết định về sản phẩm, đọc mọi diff trước khi merge, và chỉ nghiệm thu khi có bằng chứng mà tôi tự chạy lại được.

Agent chính của tôi là Claude Code. Spec và Definition of Done đều là file nằm trong repository, nên quy trình không phụ thuộc vào một công cụ nào. Hiện vẫn còn vài quy tắc về môi trường nằm trong bộ nhớ của Claude Code; chuyển chúng vào file `AGENTS.md` của từng repository là bước đầu tiên trong phần 9.

## Tổng quan

| # | Kỹ năng | Cách tôi làm | Phần |
| :-- | :-- | :-- | :-- |
| 1 | Phối hợp với AI Coding Agent: đọc hiểu codebase, lập plan, sinh code, sinh test, truy tìm root cause | Một quy trình cố định cho từng tính năng: agent đọc spec và code, hỏi lại những điểm chưa rõ, cập nhật tài liệu, build, test rồi báo cáo. Một phiên làm việc bao quát cả hai repository, và mỗi root cause đều được ghi lại cùng test bảo vệ nó | 2, 3, 4 |
| 2 | Hiểu ưu – nhược điểm của AI: chống ảo giác, kiểm chứng bằng code và test thực tế | Nắm rõ những kiểu sai AI hay mắc, kiểu nào cũng có cách chặn riêng: spec là nguồn sự thật, tài liệu chính thức của framework, bản thân test cũng được kiểm tra lại (mutation check), và mỗi lỗi đã gặp đều thành một quy tắc viết ra | 5 |
| 3 | Review code do AI viết trước khi merge | Đọc mọi diff, đối chiếu với spec và một checklist: đọc test trước, đọc từng dòng ở các phần nhạy cảm; mỗi vòng một branch, và một pull request có CI xanh trước khi bất cứ thứ gì vào `main` | 6 |
| 4 | Dùng AI agent an toàn | Secret, quyền truy cập production và dữ liệu thật của khách hàng đều nằm ngoài tầm với của agent; những gì agent được chạy do các quy tắc allow, ask và deny commit cùng repository quyết định | 7 |
| 5 | Viết kiểm thử tự động (Unit / Integration) trước khi phát hành | Ma trận test từ unit đến load trên hạ tầng thật, mỗi bộ test chạy trên database test riêng thay vì database development; mỗi quy tắc nghiệp vụ đều có test sẽ fail khi quy tắc đó bị phá; mutation check cho từng module; CI chạy ở mỗi lần push | 8 |
| 6 | Ứng dụng AI vào quy trình cá nhân để tối đa hóa tốc độ và chất lượng | Cùng một bộ khung repository cho mọi dự án, ngữ cảnh lưu trong file, làm theo từng vòng nhỏ với một báo cáo mỗi vòng, môi trường test tách biệt, fake cho mọi nhà cung cấp bên ngoài, và chọn model, mức effort theo đúng việc để kiểm soát chi phí token | 1, 9 |
| 7 | Tự động hóa & tính năng AI: trích xuất thông tin từ hình ảnh, gợi ý kịch bản chăm sóc khách hàng, tối ưu marketing | Một bản thiết kế: một AI gateway trong NestJS và các màn hình duyệt trong Next.js, có kiểm tra schema, người duyệt và xử lý lỗi | 10 |

## 1. Những gì tôi chuẩn bị trong mỗi repository

Dự án nào cũng có cùng một bộ khung trước khi viết dòng code tính năng đầu tiên. Nhờ vậy agent có một chỗ duy nhất để đọc quy tắc, còn tôi có một chỗ duy nhất để kiểm tra kết quả.

```text
docs/
├── 01-Supporting-Modules.md   các khối dùng chung agent bắt buộc dùng lại (auth, cache, lock, event, storage…)
├── 02-Core-Modules.md         service và quy tắc nghiệp vụ của từng module
├── 03-Database.md             bảng, index, constraint, quy tắc migration
├── 04-Swagger-API.md          hợp đồng API: endpoint, DTO, mã lỗi (OpenAPI)
├── 05-Features-List.md        danh sách tính năng, quyền theo vai trò, sơ đồ frontend
└── 06-Build-Plan.md           nhật ký quyết định, thứ tự build, Definition of Done, tiến độ
modules-docs/                  mỗi vòng một báo cáo hoàn thành
```

| Thành phần | Repository NestJS | Repository Next.js | Lý do |
| :-- | :-- | :-- | :-- |
| Spec | `docs/01–06` | Không có bản riêng: agent đọc spec của backend (phần 3) | Một nguồn sự thật duy nhất; bản sao sẽ lệch dần |
| Quy tắc cho agent | `AGENTS.md` ghi stack, quy ước và quy tắc môi trường; `CLAUDE.md` chỉ một dòng trỏ sang nó; `.claude/settings.json` quy định agent được chạy và đọc những gì (phần 7) | Tương tự, thêm đoạn `next dev` tự ghi vào `AGENTS.md`: đọc tài liệu đi kèm bản Next.js đang cài trước khi viết code | Quy tắc nằm trong repository, không phụ thuộc một công cụ |
| Hợp đồng API | DTO sinh ra tài liệu OpenAPI | Type được sinh từ tài liệu đó, commit vào repository, không bao giờ sửa tay | Backend và frontend không thể lệch nhau |
| Ranh giới phía server | Guard, pipe và service: API quyết định mọi quy tắc | Với ứng dụng có đăng nhập: route handler BFF lo session, làm mới token, CSRF, chuyển tiếp header | Token không bao giờ tới được trình duyệt |
| Test | Unit, e2e trên hạ tầng thật với database test riêng, fake server cho bên thứ ba, bộ Postman collection, công cụ load test, và môi trường API test mà frontend dùng | Unit, Playwright chạy với môi trường API test đó | Có bằng chứng thay vì lời khẳng định |
| CI | Quét secret, lint, build, unit, e2e, kiểm tra lệch migration, audit dependency, build image | Quét secret, typecheck, lint, unit, build, audit dependency, build image | Lỗi hồi quy bị chặn ngay khi push |
| Báo cáo | `modules-docs/`, mỗi vòng một bản, bao quát cả hai repository | — | Ghi chú bàn giao và bằng chứng |

Repository nào chưa có `AGENTS.md` thì quy tắc tạm nằm trong build plan và bộ nhớ của agent, cho tới khi được chuyển sang (phần 9).

**Thứ tự với một dự án mới:**

1. Viết và duyệt xong tài liệu 01–06; build plan có Definition of Done trước khi có bất kỳ dòng code nào.
2. `AGENTS.md`, `CLAUDE.md` và cấu hình quyền của agent ở cả hai repository, cùng branch protection cho `main`.
3. Lớp hỗ trợ trong tài liệu 01: auth, tenancy, cache, lock, event, storage, audit và một định dạng lỗi thống nhất. Các module nghiệp vụ làm sau lớp này, để agent dùng lại đúng một cách cho mỗi việc thay vì mỗi tính năng lại tự nghĩ ra một kiểu.
4. Docker Compose cho hạ tầng, các môi trường test tách biệt và fake server của bên thứ ba.
5. CI ở cả hai repository.
6. Sau đó tính năng đầu tiên mới bắt đầu đi qua quy trình.

## 2. Quy trình cho từng tính năng

```text
spec (docs/01–06) ─► agent đọc spec và code, liệt kê chỗ thiếu và câu hỏi còn mở
                                        │
                                        ▼
                   tôi chọn; lựa chọn được ghi thành một quyết định có đánh số
                                        │
                                        ▼
                  agent cập nhật tài liệu trước, rồi mới build tính năng
                                        │
                                        ▼
   Definition of Done: schema · lint · build · unit · e2e · mutation · HTTP thật · trình duyệt
                                        │
                                        ▼
       báo cáo trong modules-docs/ ─► agent dừng ─► tôi review diff ─► pull request, CI xanh ─► merge
```

| Bước | Agent | Tôi | Ghi lại |
| :-- | :-- | :-- | :-- |
| 1.&nbsp;Đọc | Đọc spec, báo cáo gần nhất và phần code mà tính năng sẽ động tới; liệt kê chỗ tài liệu mâu thuẫn với nhau hoặc với code | Giao tính năng | Danh sách chỗ thiếu |
| 2.&nbsp;Hỏi | Biến mỗi điểm chưa rõ thành một câu hỏi, kèm các phương án và hệ quả của từng phương án | Chọn | Bảng "Bạn đã chọn" trong báo cáo; một quyết định có đánh số trong tài liệu 06 |
| 3.&nbsp;Tài&nbsp;liệu&nbsp;trước | Cập nhật service, schema, hợp đồng API, tính năng và phân quyền | Duyệt | Tài liệu được sửa trước khi có code |
| 4.&nbsp;Build | Migration, entity, service dựa trên các module dùng chung, controller và DTO; màn hình frontend dựa trên type được sinh | — | Code |
| 5.&nbsp;Chứng&nbsp;minh | Chạy mọi bước kiểm tra trong Definition of Done và sửa chỗ fail | — | Số lượng test, số mutation bị bắt, vấn đề phát hiện |
| 6.&nbsp;Dừng | Viết báo cáo rồi chờ, trên branch của vòng | Đọc báo cáo và toàn bộ diff (phần 6); trả lại hoặc mở pull request | Mỗi vòng một báo cáo |
| 7.&nbsp;Merge | — | Merge khi pull request có CI xanh; backend trước, frontend sau | Các commit đã merge, có link trong báo cáo |

Tôi kiểm soát ở bước 2, 3, 6 và 7.

### Definition of Done của tôi

Một tính năng chỉ được coi là xong khi đáp ứng đủ các điều dưới đây. Sau đó agent dừng lại và chờ tôi xác nhận.

- **Schema:** migration khớp với spec và chạy được up → down → up; entity khớp với migration (không lệch); mọi constraint có regex hoặc giá trị cố định đều có test e2e insert một dòng hợp lệ và một dòng không hợp lệ.
- **Dùng lại:** service dùng đúng module dùng chung mà spec chỉ định cho từng việc.
- **Unit test kiểm tra hành vi, không chạy theo coverage:** mỗi quy tắc có một test sẽ fail khi quy tắc bị phá: giá trị biên, race condition, chuyển trạng thái sai, truy cập chéo tenant, dữ liệu cá nhân lọt vào response hoặc log. Test kiểm tra đúng những gì client nhận được: status, mã lỗi, chi tiết lỗi.
- **Mutation check:** cố tình phá các quy tắc quan trọng, và mỗi lần phá phải làm một test chuyển đỏ; báo cáo liệt kê các mutation đã thử.
- **E2E trên hạ tầng thật, trong database test riêng:** mọi endpoint, mọi status và mã lỗi có trong tài liệu, ma trận phân quyền theo vai trò, cô lập tenant, idempotency ở những chỗ cần.
- **Chạy HTTP thật:** gọi ứng dụng đang chạy qua HTTP với token thật (Postman / newman).
- **Frontend:** typecheck, unit test, test trình duyệt trên bản build production (chạy hai lần, từ database trống), mutant trên trình duyệt kèm một lần chạy đối chứng.
- **Diff sạch:** chỉ gồm những gì vòng đó cần, nằm trên branch của vòng: không có thay đổi lạc đề, không thêm dependency khi chưa nêu lý do, và không có secret hay dữ liệu thật của khách hàng ở bất kỳ đâu trong code, fixture hay log.
- **Kết thúc:** lint sạch, mọi bộ test đều xanh, seed chạy được, tài liệu được cập nhật ở mọi chỗ mà quá trình làm phát hiện ra thiếu sót, và một báo cáo ngắn.

### Mẫu yêu cầu

```text
Yêu cầu tính năng
  Build <module>. Nguồn: <các mục tài liệu>.
  Trước tiên liệt kê chỗ tài liệu mâu thuẫn với nhau hoặc với code, và hỏi tôi các câu hỏi
  còn mở kèm phương án. Cập nhật tài liệu sau khi tôi trả lời, rồi mới build.
  Xong nghĩa là đạt đủ mọi mục trong Definition of Done, có số liệu trong báo cáo. Sau đó dừng.

Yêu cầu sửa lỗi
  Triệu chứng, các bước hoặc payload chính xác, kết quả mong đợi và kết quả thực tế.
  Tái hiện bằng một test fail trước. Tìm nguyên nhân và giải thích vì sao các test hiện có
  bỏ sót. Sửa ở mức nhỏ nhất, rồi cố tình phá bản sửa để thấy test chuyển đỏ.

Yêu cầu rà soát chéo
  Lần theo từng event tới listener của nó, từng lời gọi giữa các module và từng bảng dùng
  chung. Với mỗi chỗ không khớp: nằm ở đâu, ai sẽ gặp phải, cách sửa và test bảo vệ.
```

### Cùng một quy trình, điểm tựa khác nhau cho NestJS và Next.js

| | NestJS | Next.js |
| :-- | :-- | :-- |
| Agent dựa vào đâu | Spec, và một bảng trong build plan chỉ rõ module dùng chung cho từng việc | Hợp đồng API và sơ đồ frontend đọc từ repository backend, cùng tài liệu đi kèm bản Next.js đang cài, nơi `AGENTS.md` yêu cầu agent đọc trước khi viết code |
| Hợp đồng API | Mỗi field khai báo một lần cho cả JSON và schema OpenAPI (`@Expose` + `@ApiProperty`); một test sẽ fail nếu có route thiếu response DTO | Type sinh từ tài liệu OpenAPI; mỗi module một file truy cập dữ liệu (ví dụ endpoint RTK Query); không tự viết type cho response |
| Những lỗi tôi luôn test | Regex trong constraint bị escape sai trong migration, giá trị boolean từ query string, truy vấn N+1, key rate limit khi nhiều người dùng chung mạng, event được phát mà không ai xử lý, dữ liệu cá nhân trong log | Người dùng nhập liệu trước khi hydration xong, state còn giữ ở trang bị ẩn, refetch chạy ngầm ghi đè lên dữ liệu đang sửa, streaming làm thay đổi status code, API cũ của framework |
| Công cụ test | Jest; Supertest trên PostgreSQL, Redis và object storage chạy bằng Docker, ứng dụng dùng đúng database role của production; fake server cho bên thứ ba; Postman; công cụ load test | Vitest và Testing Library; Playwright trên bản build production với môi trường API test; Lighthouse |

## 3. Giữ repository NestJS và Next.js luôn khớp nhau

Backend và frontend nằm ở hai repository riêng. Các quy tắc dưới đây giữ cho chúng không lệch nhau.

### Một phiên làm việc thấy cả hai repository

- Việc nào động tới cả hai phía sẽ chạy trong một phiên agent mở từ repository backend, nơi chứa spec và báo cáo, rồi thêm repository frontend làm thư mục làm việc thứ hai (`claude --add-dir <path-to-web-repo>`, hoặc `/add-dir` ngay trong phiên). Agent đọc hợp đồng API và sửa cả hai phía trong cùng một vòng.
- Phiên mở từ repository frontend cũng thêm repository backend theo cách tương tự, để đọc spec và báo cáo mới nhất thay vì một bản sao.
- Repository frontend không giữ bản sao spec nào phải cập nhật tay. Bản sao nào rồi cũng lệch: tôi từng thấy bản sao hợp đồng API ở frontend tụt lại so với bản gốc cả mấy module. File hợp đồng duy nhất của nó là file được sinh tự động.

### Quy trình sinh hợp đồng API

```text
DTO của NestJS  (@Expose + @ApiProperty: khai báo một lần cho cả JSON và schema)
   │  do môi trường API test cung cấp
   ▼
Tài liệu OpenAPI tại /api/docs-json
   │  npm run api:types   (openapi-typescript; API_SPEC_URL để trỏ sang API khác)
   ▼
lib/api/generated/schema.d.ts   commit trong repository frontend, không bao giờ sửa tay
   │
   ▼
tsc --noEmit   màn hình nào bị thay đổi làm hỏng đều không compile được, cả ở máy local lẫn CI
```

Ở phía API, một test sẽ fail nếu có route thiếu response DTO, và một test khác quét mọi response DTO trong tài liệu OpenAPI để tìm tham chiếu hỏng. Có lần một DTO lồng nhau không được đặt tên đã làm hỏng 63 tham chiếu schema; nếu không phát hiện, mọi client được sinh ra sẽ mất hết các type lồng bên trong.

### Ranh giới BFF

Với ứng dụng có đăng nhập, trình duyệt chỉ nói chuyện với server Next.js. Đứng giữa trình duyệt và NestJS là một lớp backend-for-frontend (BFF) mỏng, gồm các route handler.

**Trong BFF:**

- `/api/auth/*`: đăng nhập và đăng xuất. Cặp token từ API được chuyển thành cookie httpOnly, trình duyệt chỉ nhận thông tin session.
- `/api/bff/[...path]`: chuyển tiếp từng request tới `/api/v1/<path>` của API, kèm access token, ngôn ngữ, header tenant và idempotency key. Khi token hết hạn, chỉ một lần làm mới token phục vụ cho mọi request đang chạy song song, vì refresh token được xoay vòng và dùng lại một token cũ sẽ khiến session bị thu hồi.
- Kiểm tra CSRF ở mọi request thay đổi dữ liệu (cùng origin, kèm một header riêng), và danh sách cho phép những header request và response nào được đi qua.
- Địa chỉ IP của người dùng được chuyển tiếp kèm một khoá bí mật dùng chung, để giới hạn theo IP của API nhìn thấy người dùng thật chứ không phải server Next.js.

**Không có trong BFF:** quy tắc nghiệp vụ, quyết định phân quyền và việc biến đổi response. Các quy tắc sau giữ cho nó đúng như vậy:

- **Chỉ chuyển tiếp.** BFF không bao giờ biến đổi response, nên type được sinh mô tả đúng những gì trình duyệt nhận được. Các lời gọi có type đi qua endpoint RTK Query (mỗi module một file) tới `/api/bff/...`. Lỗi do chính BFF trả về cũng dùng đúng định dạng lỗi của API.
- **Việc ghép dữ liệu nằm trong adapter riêng.** Khi frontend cần kết hợp dữ liệu API với nội dung trang (trên server, có cache và revalidate theo tag), việc đó nằm trong một adapter chỉ chạy trên server, có unit test riêng, không bao giờ nằm trong lớp chuyển tiếp.
- **API luôn là bên quyết định.** Màn hình theo vai trò chỉ ẩn đi những gì API vốn sẽ từ chối.
- **Giới hạn đã biết:** việc gộp các lần làm mới token chỉ diễn ra trong từng process Next.js, nên khi chạy nhiều instance cần trạng thái làm mới dùng chung hoặc sticky session.

### Khi frontend phát hiện thiếu sót giữa vòng

Khi frontend cần một field hay một endpoint mà API chưa có:

1. Cập nhật hợp đồng API (tài liệu 04) và, nếu thay đổi ảnh hưởng tới việc ai được làm gì, cập nhật danh sách tính năng (tài liệu 05). Lựa chọn về sản phẩm được ghi thành một quyết định có đánh số.
2. Sửa DTO hoặc endpoint của NestJS, cùng với unit test và e2e test của nó.
3. Khởi động lại môi trường API test và sinh lại type trong repository frontend (`npm run api:types`).
4. Sửa frontend theo type mới cho tới khi typecheck và test đều qua.
5. Merge pull request của backend trước, rồi đến frontend, và ghi thay đổi vào báo cáo của vòng đó.

Không bao giờ sửa tay type được sinh, và không bao giờ vá một field còn thiếu bằng BFF.

### Một môi trường test, một báo cáo

- Repository backend cung cấp instance API mà test của frontend chạy vào: database, Redis database và port riêng, fake cho mọi bên thứ ba, và nới giới hạn đăng nhập để bộ test có thể đăng nhập nhiều lần. Playwright và công cụ sinh type đều trỏ vào đây.
- Báo cáo nằm trong `modules-docs/` của repository backend và bao quát cả hai phía. Mỗi vòng một báo cáo chứ không phải mỗi prompt một báo cáo, vì báo cáo theo từng prompt rất nhanh trở thành nhiễu.

## 4. Tôi dùng agent vào những việc gì

### Đọc hiểu codebase

- **Với codebase tôi chưa quen**, yêu cầu đầu tiên luôn là chỉ đọc: vẽ ra các module, điểm vào, luồng dữ liệu và quy ước, trả lời bằng đường dẫn file thay vì dán cả nội dung file. Chưa sửa gì cho tới khi bức tranh đó đúng.
- **Trước mỗi tính năng**, agent so sánh các tài liệu với nhau và với code.
  > **Ví dụ:** hợp đồng API ghi năm endpoint cho một module, trong khi hai tài liệu khác mô tả mười tám thao tác. Chỗ vênh đó trở thành một quyết định, tài liệu được sửa, rồi module mới được build.
- **Các vòng rà soát chéo** đọc toàn bộ hệ thống: event tới listener, lời gọi giữa các module, các bảng dùng chung.
  > **Ví dụ:** một vòng đã tìm ra năm lỗi giữa các module, trong đó có một hàng đợi event không có ai xử lý.

### Lập kế hoạch và phân tích kiến trúc

- **Hỏi lại thay vì tự đoán.** Những điểm sản phẩm còn bỏ ngỏ được trả về dưới dạng các phương án kèm hệ quả. Câu trả lời của tôi được ghi thành một quyết định có đánh số, trỏ tới mọi mục tài liệu mà nó làm thay đổi.
- **Chia nhỏ trước khi bắt đầu.** Module lớn được tách làm hai trước khi làm, ví dụ tách phần xuất hoá đơn và phần thanh toán khi checkout.
- **"Adapter + fake, chọn sau"** khi chưa chốt nhà cung cấp bên thứ ba: một port không phụ thuộc nhà cung cấp, một fake server cho test, và một feature flag để tắt tính năng.
- **Quyết định dựa trên số đo.**
  > **Ví dụ:** profiling dưới tải cho thấy một instance bị giới hạn bởi luồng CPU duy nhất ở mức khoảng 160–190 request mỗi giây, không có điểm nghẽn cụ thể nào. Từ đó ra được cấu hình cụ thể (pool database 40, hai instance) thay vì phỏng đoán.

### Sinh code

- **Bắt buộc dùng lại.** Build plan gán mỗi việc cho một module dùng chung, nên agent không tự nghĩ ra cách thứ hai để làm auth, cache, lock hay event.
- **Thay đổi trên diện rộng luôn đi kèm test canh gác.**
  > **Ví dụ:** chuyển mọi route sang một định dạng response thống nhất, kèm một test quét mọi controller và fail nếu route nào thiếu response DTO.
- **Code frontend dựng trên type được sinh** và một bộ component dùng chung, nên thay đổi ở backend sẽ lộ ra thành lỗi type chứ không thành bất ngờ lúc chạy.

### Sinh test

- **Kiểm tra hành vi, không chạy theo coverage**, như trong Definition of Done.
- **Fake server cho bên thứ ba**, có kiểm tra chữ ký thật ở những nơi nhà cung cấp ký request (thanh toán, nhắn tin), nên cả luồng chạy được offline và lần nào cũng cho cùng một kết quả.
- Agent cũng lo luôn bộ Postman collection và công cụ load test.

### Tìm root cause

Cách tôi yêu cầu: tái hiện bằng một test fail, tìm nguyên nhân, giải thích vì sao các test hiện có bỏ sót, sửa ở mức nhỏ nhất, rồi cố tình phá bản sửa. Một vài ví dụ:

| Triệu chứng | Root cause | Biện pháp canh gác |
| :-- | :-- | :-- |
| Khi bật Redis (cấu hình bình thường), không thông báo nào được gửi đi; 687 event nằm chờ | Event được đẩy vào một hàng đợi BullMQ không có ai xử lý. Các bộ test chạy với poller tắt hoặc gọi thẳng listener nên không thể thấy | Thêm worker cho hàng đợi, và một bộ acceptance test bật toàn bộ các phần chạy nền |
| Khi dùng chung một mạng, mỗi phút chỉ 5 trên 80 người đăng nhập được | Rate limit tính theo IP, mà mọi người trong mạng đó dùng chung một địa chỉ NAT | Giới hạn theo IP + tài khoản hoặc IP + token, kèm mức trần theo IP; thêm một kịch bản load test cho trường hợp này |
| Một bản ghi đã huỷ trông như vẫn còn hiệu lực | `includeVoided=false` được gửi lên dưới dạng chuỗi `"false"` và bị chuyển thành `true` trước khi DTO đọc tới | DTO đọc giá trị gốc; thêm test hồi quy |
| Mọi màn hình danh sách đều bị cuộn ngang 1 px | Một quy tắc grid cố ý tràn ra ngoài khung 1 px, và khung có `overflow-y: auto` cũng cuộn luôn theo trục x. Test cũ chỉ đo bảng | `overflow-x: hidden` cho khung; test trình duyệt đo mọi vùng cuộn trên mười màn hình ở năm độ rộng |
| URL không tồn tại hiện trang 404 nhưng trả về HTTP 200 | Việc đọc cookie khiến trang render theo từng request, và trang dạng streaming đã gửi status đi từ trước | Trang 404 nằm trong route group riêng, được prerender với status 404 thật |

## 5. AI sai ở đâu, và cách tôi giữ nó trung thực

Ba quy tắc tóm gọn tất cả. Không có gì là xong nếu không có kết quả lệnh mà tôi chạy lại được. Một test chưa từng fail thì không chứng minh được gì. Test phải chạy trên đúng thứ sẽ phát hành: bản build production, database role của production, HTTP thật.

**Agent làm tốt:** những việc cần bao quát rộng (đối chiếu một spec dài với nhiều module), khối lượng lớn mà vẫn nhất quán (bộ test, collection, refactor trên mọi route), và kiên nhẫn với việc lặp đi lặp lại (chạy lại bộ test từ database trống, viết mọi báo cáo theo cùng một khuôn).

**Những kiểu sai tôi luôn tính trước**, kiểu nào cũng đã gặp thực tế:

| Kiểu sai | Đã gặp thực tế | Cách chặn |
| :-- | :-- | :-- |
| Tự lấp chỗ trống trong spec bằng những thứ nghe có vẻ hợp lý | Tài liệu vênh nhau: hợp đồng API có 5 endpoint trong khi danh sách tính năng ngụ ý 18 thao tác | Spec là nguồn sự thật; điểm chưa rõ thành câu hỏi; sửa tài liệu trước khi viết code |
| Dùng API cũ của framework | Các quy ước của Next.js 16 (`proxy.ts`, `use cache`) mới hơn phần lớn dữ liệu huấn luyện | `AGENTS.md` yêu cầu agent đọc tài liệu đi kèm framework; typecheck và build chạy trong CI |
| Viết test qua hết nhưng không bảo vệ được gì | Mutation check tìm ra lỗ hổng test thật ở 9 trên 10 module API | Mutation check cho từng module; mutant nào sống sót thì thêm test, hoặc chứng minh là tương đương |
| Báo thành công dựa trên sai bản build | Postman chạy vào một instance còn sót từ phiên trước; mutant trình duyệt chạy vào server cũ | Script từ chối chạy khi port đã bị chiếm; tìm server theo dòng lệnh; báo cáo đã được sửa lại |
| Sinh code sai một cách khó thấy mà công cụ không bắt được | Một regex trong CHECK của database bị escape hai lần, nên mọi số điện thoại đều sẽ bị từ chối; công cụ kiểm tra lệch lại bỏ qua CHECK | Test insert một giá trị hợp lệ và một không hợp lệ cho mọi constraint có regex |
| Test từng phần mà bỏ sót tổng thể | Bộ test tắt worker chạy nền nên bỏ sót một hàng đợi không ai xử lý | Một bộ acceptance test bật mọi thứ; các vòng rà soát chéo |
| Để các bản sao của sự thật lệch nhau | Bản sao hợp đồng API ở frontend tụt lại so với bản gốc cả mấy module | Một spec duy nhất, đọc từ repository backend; file hợp đồng duy nhất ở frontend là file được sinh |
| Đi đường tắt nguy hiểm trong môi trường | Một lệnh `git checkout` dùng để gỡ mutant đã xoá mất một bản sửa chưa commit; một lần ghi file bằng PowerShell biến chữ tiếng Việt UTF-8 thành ký tự lỗi | Quy tắc môi trường được nạp ở mọi phiên: lưu rồi khôi phục file thay vì git restore, chỉ sửa file bằng công cụ của editor (hiện nằm trong bộ nhớ của agent, sắp chuyển sang `AGENTS.md`) |

**Các biện pháp kiểm soát thường trực:**

- Definition of Done gồm toàn những lệnh chạy được, và dừng lại sau mỗi tính năng.
- Test trên hạ tầng thật, trong các database test riêng, ứng dụng dùng database role của production. Nơi nào có row-level security thì có thêm một bộ test chạy bằng superuser để chứng minh phần kiểm tra của chính ứng dụng.
- Chạy HTTP thật, và test trình duyệt chạy hai lần từ database trống.
- Báo cáo nói rõ chỗ fail thay vì giấu đi, ví dụ một báo cáo liệt kê 14 lỗi Postman do không truy cập được sandbox thanh toán.
- Quy tắc rút ra từ những lỗi đã gặp, được nạp ở mọi phiên.
- Mọi diff đều được đọc trước khi merge, và có giới hạn chặt cho những gì agent được động tới (phần 6 và 7).
- CI ở mỗi lần push.

## 6. Cách tôi review code agent viết

Test qua hết chỉ cho thấy code làm đúng những gì test kiểm tra, chứ chưa chắc đó là code đúng. Vì vậy tôi đọc mọi diff agent tạo ra trước khi merge, và code do AI viết được review kỹ như code của đồng nghiệp, không bao giờ dễ dãi hơn. Nguyên tắc của tôi: chỉ merge những gì tôi giải thích được từng dòng.

### Branch, commit và pull request

1. **Mỗi vòng một branch**, tách từ `main` mới nhất (`feature/<module>` hoặc `fix/<issue>`). Agent không bao giờ làm việc trực tiếp trên `main`.
2. **Commit nhỏ, theo từng bước hợp lý**, message nói rõ thay đổi gì và vì sao, để lịch sử commit đọc lên như chính bản báo cáo. Agent commit trên branch của vòng; nó không bao giờ push lên `main`, không force-push và không viết lại lịch sử (đã bị chặn trong cấu hình của agent, phần 7).
3. **Review khi agent dừng.** Tôi đọc báo cáo, kết quả test và toàn bộ diff so với `main`. Chỗ nào sai thì trả lại kèm lý do, và được sửa ngay trên branch đó, qua cùng Definition of Done.
4. **Mỗi vòng một pull request.** Phần mô tả tóm tắt báo cáo và dẫn link tới nó, và CI phải xanh mới được merge. `main` được bảo vệ: không push trực tiếp, không merge khi chưa có pull request và CI xanh.
5. **Backend trước, frontend sau.** Khi một vòng thay đổi cả hai repository, pull request của backend được merge trước, rồi mới đến frontend, dựng trên type đã sinh lại.
6. **Deploy chạy từ `main` qua CI** sau khi merge, không bao giờ từ một branch hay từ máy agent đang chạy.

### Những gì tôi kiểm tra trong mỗi diff

| Hạng mục | Tôi tìm gì | Vì sao |
| :-- | :-- | :-- |
| Phạm vi | Chỉ những file vòng đó cần: không refactor lạc đề, không xoá hay bỏ qua test, không đổi cấu hình khi tôi không yêu cầu | Chỉ diff nhỏ và tập trung mới review kỹ được |
| Đọc test trước | Tôi đọc test trước khi đọc code: test có kiểm tra đúng điều spec nói không, và có fail khi quy tắc bị phá không? Danh sách mutation trong báo cáo cho thấy là có | Bộ test xanh chỉ tốt bằng những gì nó kiểm tra |
| Khớp spec | Mỗi quy tắc trong code đều truy được về một mục tài liệu hoặc một quyết định có đánh số; cái gì không truy được là phỏng đoán cần hỏi lại | Agent hay lấp chỗ trống bằng code nghe có vẻ hợp lý (phần 5) |
| Phần nhạy cảm | Auth, phân quyền, bộ lọc tenant, tiền, migration, SQL viết tay, upload file và mọi chỗ ghi log dữ liệu: đọc từng dòng | Sai ở đây tốn kém nhất, và test hiếm khi phủ hết mọi nhánh |
| Migration | Rollback được, không mất dữ liệu, an toàn trên bảng lớn, có index cho truy vấn mới | Đây là loại thay đổi khó gỡ nhất trên production |
| Dependency | Mỗi package mới đều có lý do, còn được bảo trì và có giấy phép phù hợp; thay đổi trong lockfile khớp với điều đó | Mỗi package là thêm một rủi ro về chuỗi cung ứng |
| Dùng lại và quy ước | Dùng đúng module dùng chung và các mẫu có sẵn; không có cách thứ hai để làm cùng một việc | Sự nhất quán giúp codebase luôn review được |
| Secret và dữ liệu | Không có key, token, giá trị `.env` hay dữ liệu thật của khách hàng trong code, fixture, snapshot hoặc log | Thứ gì đã commit sẽ nằm lại trong lịch sử (phần 7) |
| Dễ đọc | Tên rõ ràng, có comment ở chỗ lý do không hiển nhiên, không còn code chết hay TODO bỏ quên | Sau khi merge, code này là trách nhiệm của tôi |

**Những quy tắc giữ cho việc review thực chất:**

- Diff quá lớn để review trong một lần ngồi sẽ được chia thành nhiều vòng, chứ không đọc lướt.
- Tôi trả lại vấn đề kèm lý do thay vì lặng lẽ tự sửa, để bản sửa cũng được test như mọi thay đổi khác; lỗi nào có thể lặp lại sẽ thành một quy tắc trong `AGENTS.md`.
- Diff động tới auth, tiền hoặc migration được đọc từng dòng, mở song song với các test liên quan; thêm một model thứ hai review những diff này là bước tiếp theo (phần 9).
- Khi làm việc nhóm, pull request được gửi tới người review như mọi pull request khác, kèm báo cáo và bằng chứng test trong phần mô tả.

## 7. Bảo mật: agent được và không được động tới những gì

Agent chỉ được cấp những gì một người mới vào làm nhận được trong ngày đầu tiên: code và một môi trường local dùng xong là bỏ. Secret, hệ thống production và dữ liệu thật của khách hàng đều nằm ngoài tầm với của nó, và các giới hạn này nằm trong cấu hình đi kèm repository, không chỉ dựa vào lời dặn mà agent có thể không làm theo.

| Phạm vi | Quy tắc | Cách thực thi |
| :-- | :-- | :-- |
| Secret và file `.env` | Agent không bao giờ đọc hay ghi secret thật. Ứng dụng đọc secret từ biến môi trường; repository chỉ chứa file `.env.example` với giá trị giả | File `.env` thật được git-ignore và bị chặn với agent trong `.claude/settings.json`; công cụ quét secret chạy trước mỗi lần commit và trong CI |
| Thông tin đăng nhập agent được dùng | Chỉ những thông tin local, dùng xong là bỏ: user database trong Docker và key giả của các nhà cung cấp, không mở được gì bên ngoài máy | Mọi nhà cung cấp bên ngoài đều có fake (phần 9), nên không cần key thật để build hay test |
| Production | Không có bất kỳ quyền truy cập nào: không URL database production, không cloud console, không deploy key, không SSH | Secret của production chỉ nằm trong kho secret của CI/CD và nền tảng hosting; deploy chạy từ `main` qua CI |
| Database | Chỉ database local trong Docker: database development và database test riêng của từng bộ test (phần 8). Không bao giờ chép dữ liệu production hay staging về | Script seed sinh dữ liệu giả lập; database test được tạo lại cho mỗi lần chạy |
| Dữ liệu khách hàng trong prompt | Dữ liệu thật của khách hàng không bao giờ được đưa vào prompt, fixture hay log mà agent đọc. Lỗi từ production được tái hiện bằng dữ liệu giả lập có cùng cấu trúc | Dữ liệu cá nhân được che trong log, và có test kiểm tra điều đó (phần 2) |
| Lệnh | Các script của chính dự án (build, lint, test, các Docker stack) chạy không cần hỏi. Cài package, gọi mạng ra ngoài các registry package và mọi thứ làm thay đổi lịch sử git đều cần tôi duyệt. Lệnh có tính phá huỷ bị chặn hẳn | Các quy tắc allow, ask và deny trong `.claude/settings.json`, commit cùng repository |
| Git | Agent chỉ làm việc trên branch của vòng: không push lên `main`, không force-push, không viết lại lịch sử | Branch protection cho `main`, và chính các lệnh đó bị chặn trong cấu hình của agent |
| Nội dung không đáng tin | Những gì agent đọc từ bên ngoài (trang web, issue, file trong package) chỉ là dữ liệu, không phải chỉ dẫn: agent không chạy lệnh tìm thấy trong đó | Mọi lệnh nằm ngoài danh sách allow vẫn phải dừng lại chờ tôi duyệt |
| Công cụ và connector | Công cụ bên ngoài mà agent gọi được (MCP server, trình duyệt) được thêm từng cái một, chỉ đọc khi có thể, và không bao giờ có quyền vào production | Khai báo trong cấu hình của repository và được review như code |
| Code của khách hàng hoặc công ty | Chính sách AI của họ được đặt lên trước: chỉ dùng công cụ đã được duyệt, trên tài khoản doanh nghiệp có điều khoản cam kết không dùng code để huấn luyện model | Kiểm tra trước phiên làm việc đầu tiên với một codebase mới |

Khi agent gặp một lệnh bị chặn, nó dừng lại và hỏi. Tôi không nới quy tắc chỉ để xong một việc: quy tắc chỉ thay đổi qua một commit đã được review.

## 8. Test tự động trước khi phát hành

**Test không bao giờ động tới database development.** Mọi bộ test cần dữ liệu đều chạy trên dữ liệu test, trong database test của riêng nó:

- Mỗi bộ test (e2e, acceptance, Postman, load test và test trình duyệt của frontend) có database PostgreSQL, Redis database và port riêng, tách khỏi môi trường development và tách khỏi nhau.
- Dữ liệu là dữ liệu giả lập, tạo bằng script seed hoặc qua API, không bao giờ chép từ development hay production.
- Bộ test nào cũng bắt đầu từ một trạng thái đã biết: database được tạo lại hoặc reset trước khi chạy.
- Trong CI, database là các service tạm, được tạo cho lần chạy đó và xoá đi khi chạy xong.
- Nhờ vậy test không bao giờ làm thay đổi dữ liệu development, và những việc đang làm dở trên database development không bao giờ khiến một test pass hay fail.

| Tầng | NestJS | Next.js | Chứng minh điều gì |
| :-- | :-- | :-- | :-- |
| Unit | Jest: quy tắc nghiệp vụ, guard, pipe, test canh gác quy ước | Vitest và Testing Library: lớp dữ liệu, việc chuyển tiếp và session của BFF, phân quyền, component trong jsdom | Từng quy tắc nghiệp vụ, tại các giá trị biên |
| Integration (e2e) | Supertest trên database test riêng (PostgreSQL chạy bằng Docker), Redis và object storage dành cho test; fake server cho bên thứ ba | — | SQL thật, transaction, constraint, phân quyền theo vai trò, cô lập dữ liệu, idempotency |
| Acceptance | Một luồng nghiệp vụ trọn vẹn qua HTTP trên database test riêng, với mọi worker chạy nền đều bật, cùng các test race condition và tình huống sai | — | Các module phối hợp đúng với nhau |
| Contract | Test canh gác response DTO; kiểm tra tham chiếu hỏng trong tài liệu OpenAPI; kiểm tra lệch giữa entity và migration trong CI | Type sinh từ OpenAPI; `tsc --noEmit` trong CI | Backend và frontend thống nhất về mọi cấu trúc dữ liệu |
| Browser e2e | — | Playwright trên bản build production với môi trường API test và database test của nó, chạy hai lần từ database trống | Luồng người dùng theo từng vai trò, kể cả các thao tác bị từ chối |
| HTTP thật | Postman / newman chạy vào môi trường và database test riêng, token lấy bằng script | — | Ứng dụng đang chạy, bên ngoài môi trường test |
| Load, peak, stress, soak | Công cụ load test bằng script trên dữ liệu giả lập giống production, trong database riêng | Lighthouse, trước và sau | Khả năng chịu tải, quá tải mà không sập, xu hướng bộ nhớ, dữ liệu vẫn đúng khi chịu tải |
| Mutation | Cố tình cài lỗi vào các quy tắc quan trọng và vào từng bản sửa lỗi | Mutant ở unit test, và mutant trình duyệt, mỗi mutant trên một bản build production riêng, kèm một lần chạy đối chứng | Test thực sự có thể fail |

**Load test**, cho mọi thứ có lưu lượng thật hoặc liên quan tới tiền:

- Dựng một môi trường giống production (khối lượng, lịch sử dữ liệu) trong database dành cho load test, bằng dữ liệu giả lập tạo qua API khi có thể.
- Giữ đúng các giới hạn của production (rate limit, kích thước pool, timeout) và cho các fake độ trễ sát thực tế.
- Kịch bản: một ngày bình thường, ngày cao điểm nhất, tải dồn đột ngột, đăng nhập dồn dập, lưu lượng độc hại, nhiều người cùng sửa một bản ghi, soak check kéo dài, tăng tải dần tới giới hạn (stress), hai instance.
- Ghi lại p50 / p95 / p99 cho từng endpoint, status code, bộ nhớ, độ trễ event loop và pool database.
- Kết thúc mỗi kịch bản bằng việc kiểm tra database (tiền khớp, không có gì bị ghi hai lần), không chỉ nhìn mã HTTP.
- Soak check chạy 15 phút mỗi vòng, cho thấy xu hướng bộ nhớ và pool database. Rò rỉ chậm cần soak kéo dài nhiều giờ, việc đó dành cho giai đoạn trước khi ra mắt.

**CI ở mỗi lần push:**

- Backend: quét secret → lint → build → unit → e2e trên các service PostgreSQL, Redis và object storage tạm thời → kiểm tra lệch migration → audit dependency → build image.
- Frontend: quét secret → typecheck → lint → unit → build → audit dependency → build image.
- Test trình duyệt, Postman và load test cần cả hệ thống nên chạy ở máy local cho mỗi vòng, và kết quả được đưa vào báo cáo của vòng đó.

> **Ví dụ:** một vòng load test đã tìm ra bảy lỗi mà test chức năng không thể phát hiện, như callback của nhà cung cấp thanh toán bị dính rate limit, hay những người dùng chung một mạng khoá tài khoản lẫn nhau.

## 9. Tốc độ, chất lượng và chi phí token

- **Ngữ cảnh nằm trong file, không nằm trong khung chat.** Spec, bảng tiến độ trong build plan và báo cáo gần nhất là đủ để một phiên mới nắm được tình hình, nên tôi có thể xoá ngữ cảnh giữa các việc mà không mất gì.
- **Vòng nhỏ, mỗi vòng một báo cáo.** Review một vòng chỉ cần đọc một lần.
- **Mỗi mục đích một môi trường tách biệt.** Development, e2e, Postman, load test và API test cho frontend đều có database, Redis database và port riêng, nên các lần chạy không bao giờ đụng vào dữ liệu của nhau.
- **Fake cho mọi nhà cung cấp bên ngoài** (thanh toán, nhắn tin, hoá đơn điện tử, SMS, DNS), nên cả luồng chạy được offline và lặp lại được.
- **Vòng chất lượng định kỳ.** Cứ vài tính năng lại có một vòng không thêm tính năng mới: rà soát chéo giữa các module, load test hoặc tích hợp frontend.

> **Ví dụ về tốc độ:** một dự án đi từ lớp hỗ trợ tới mười module nghiệp vụ, các vòng rà soát chéo và load test, tích hợp web hoàn chỉnh và một nền tảng sẵn sàng deploy chỉ trong khoảng ba tuần, tất cả đều qua cùng một Definition of Done. Trong quá trình đó, số unit test của API tăng từ 508 lên 804, và số e2e test từ 102 lên 392.

### Model, effort và chi phí token

**Hiện tại:** một phiên chính chạy Opus ở mức effort medium, effort được đặt theo từng model trong cấu hình của Claude Code. Chi phí được giữ thấp nhờ các thói quen ở trên: phiên mới dựng lại ngữ cảnh từ spec và báo cáo gần nhất thay vì kéo theo một cuộc chat dài, các vòng luôn nhỏ, và agent trả lời bằng đường dẫn file và bảng thay vì dán cả file.

**Kế hoạch phân luồng** (bước tiếp theo): mỗi loại việc dùng model rẻ nhất mà vẫn làm tốt.

| Việc | Agent | Model và effort | Công cụ |
| :-- | :-- | :-- | :-- |
| Quét codebase và spec, rà soát chéo, phân loại log | Subagent `scout` | Haiku, low | Read, Grep, Glob |
| Thay đổi spec, kiến trúc, root cause khó | Subagent `architect` | Opus, high | Chỉ đọc, plan mode |
| Code và test tính năng, backend và frontend | Phiên chính hoặc các subagent builder | Sonnet hoặc Opus, medium | Edit, Write, shell giới hạn phạm vi |
| Review diff động tới auth, tiền hoặc migration | Subagent `auditor`, cộng thêm một model thứ hai | Opus, high | Chỉ đọc |
| Soạn báo cáo | Subagent `reporter` | Haiku, low | Chỉ ghi vào `modules-docs/` |

Cách vận hành: mỗi subagent có model, effort và danh sách công cụ riêng trong `.claude/agents/*.md`, nên model đắt chỉ chạy ở nơi đáng tiền. Subagent trả về kết quả dạng `file:line` thay vì dán cả file, giúp ngữ cảnh của phiên chính luôn gọn. Các bước kiểm tra cố định như typecheck và lint chạy bằng hook thay vì tốn lượt của agent.

### Mục tiêu và hiện trạng

| Mục tiêu | Hiện trạng |
| :-- | :-- |
| Spec và checklist có trước code, có người kiểm duyệt | Đang dùng |
| Báo cáo hoàn thành kèm bằng chứng gốc | Đang dùng, mỗi vòng một bản thay vì mỗi prompt |
| Quy tắc "không nói dối" khi test; test phải fail khi logic bị phá | Đang dùng: Definition of Done và mutation check |
| Quy trình tìm root cause: ghi nhận, test fail, lần vết, sửa nhỏ nhất | Đang dùng |
| Mọi diff đều được review trước khi merge; mỗi vòng một branch; pull request có CI xanh trước khi vào `main` | Đang dùng (phần 6) |
| Giới hạn cho agent: không secret, không quyền vào production, không dữ liệu khách hàng; quy tắc allow, ask và deny; quét secret | Đang dùng (phần 7) |
| Ma trận test từ unit đến soak | Đang dùng, với Docker Compose thay cho Testcontainers, công cụ load test bằng script thay cho k6, và soak check 15 phút thay vì soak nhiều giờ |
| Package hợp đồng Zod dùng chung | Thay bằng type sinh từ OpenAPI (phần 3) |
| Bộ quy tắc `AGENTS.md` kèm `CLAUDE.md` mỏng ở mọi repository | Một phần: repository frontend đã có đoạn `AGENTS.md` của framework; quy tắc backend còn nằm trong Definition of Done và bộ nhớ của agent |
| Subagent theo vai trò, mỗi subagent có model và effort riêng | Bước tiếp theo. Hiện phiên chính chạy Opus ở mức effort medium |
| Hook chạy typecheck và lint sau mỗi lần sửa | Bước tiếp theo. Hiện các bước này chạy trong Definition of Done và CI |
| Model thứ hai review các diff rủi ro | Bước tiếp theo |
| Mỗi agent một `git worktree` để làm song song backend và frontend | Bước tiếp theo. Hiện các lần chạy song song được tách bằng môi trường, port và database |
| Đưa Gemini CLI và Cursor vào quy trình | Bước tiếp theo |

### Các bước tiếp theo, theo thứ tự

1. **Đưa quy tắc vào repository.** Một file `AGENTS.md` trong mỗi repository backend, chứa các quy tắc môi trường đang nằm trong bộ nhớ của agent (không dùng git restore khi chạy mutation, chỉ sửa file bằng công cụ của editor, không chạy test trên port đang bị chiếm) và các quy tắc chính của Definition of Done, như test insert hợp lệ và không hợp lệ cho mọi constraint có regex. Ở mọi repository có một file `CLAUDE.md` một dòng trỏ sang nó. Sau bước này, bộ quy tắc hoàn toàn không phụ thuộc vào công cụ.
2. **Đọc rẻ hơn, kiểm tra tự động.** Một subagent `scout` chỉ đọc (Haiku, effort low) cho bước 1 và các vòng rà soát chéo; một hook chạy `tsc --noEmit` và lint sau mỗi lần sửa; một model thứ hai review mọi diff động tới auth, tiền hoặc migration.

## 10. Tính năng AI trong sản phẩm

Cả ba tính năng đều đi theo cùng khuôn mẫu với các tích hợp bên thứ ba khác của tôi: một port không phụ thuộc nhà cung cấp, một fake server trong test, và một feature flag.

| Tính năng | Luồng xử lý (NestJS + Next.js) | Cơ chế an toàn | Đo bằng |
| :-- | :-- | :-- | :-- |
| Trích xuất thông tin sản phẩm từ hình ảnh | Next.js tải ảnh lên object storage bằng presigned URL → NestJS đưa job vào hàng đợi (outbox → BullMQ) → model thị giác trả về các field theo một JSON schema chặt chẽ → kiểm tra bằng Zod → Next.js hiện ảnh bên cạnh form đã điền sẵn, đánh dấu các field có độ tin cậy thấp → chỉ lưu sau khi nhân viên duyệt | Field dưới ngưỡng tin cậy bị gắn cờ; không lưu gì khi chưa duyệt; giữ lại ảnh và kết quả gốc để đối soát | Độ chính xác theo từng field trên bộ dữ liệu đã gán nhãn, tỷ lệ đúng schema, độ trễ, chi phí mỗi ảnh |
| Gợi ý câu trả lời chăm sóc khách hàng | Có tin nhắn tới → NestJS chỉ lấy những gì khách hàng này được phép xem (đơn hàng, dữ liệu sản phẩm, các đoạn chính sách, tin nhắn gần đây) → một model nhanh soạn hai hoặc ba câu trả lời có dẫn nguồn → nhân viên chỉnh sửa và gửi trong Next.js | Lọc prompt injection ở đầu vào; không tự động gửi với yêu cầu hoàn tiền hoặc khiếu nại; che dữ liệu cá nhân trong log | Tỷ lệ bản nháp được gửi, mức độ phải chỉnh sửa, thời gian phản hồi |
| Tối ưu chiến dịch marketing | Một job định kỳ tổng hợp KPI thật (lượt hiển thị, CTR, tỷ lệ chuyển đổi, CAC, ROAS) → một model mạnh hơn tìm ra phân khúc yếu, soạn các phiên bản quảng cáo và email, đề xuất phân bổ lại ngân sách → có người duyệt | Mọi đề xuất được lưu cùng số liệu gốc; A/B test trước khi mở rộng; không tự động đổi ngân sách | Mức cải thiện so với nhóm đối chứng |

### Một gateway cho cả ba (`AiGatewayModule`)

- Một port không phụ thuộc nhà cung cấp, để có thể đổi model mà không động tới tính năng; mỗi tính năng chọn model riêng (thị giác, soạn nháp nhanh, phân tích sâu).
- Lời gọi nằm sau circuit breaker và bulkhead, có retry, backoff và timeout.
- Prompt được quản lý phiên bản trong repository; mọi kết quả đều được kiểm tra bằng Zod trước khi dùng.
- Token, độ trễ và chi phí theo từng lời gọi và từng tính năng đều có trong metrics; mọi gợi ý, cùng người đã chấp nhận nó, đều có trong audit log.
- Một fake model server để e2e test cho kết quả ổn định, và mỗi tính năng một feature flag.

### Xử lý lỗi

| Lỗi | Cách xử lý |
| :-- | :-- |
| Kết quả không khớp schema | Zod từ chối. Thử sửa một lần bằng cách gửi lỗi kiểm tra lại cho model; nếu vẫn không được thì job chuyển sang nhập tay. Không bao giờ lưu kết quả dở dang |
| Nhà cung cấp chậm hoặc lỗi | Công việc chạy dưới dạng job trong hàng đợi, có timeout, nằm sau circuit breaker. Màn hình hiển thị tiến độ của job (đẩy qua SSE hoặc WebSocket) và luôn có lựa chọn nhập tay |
| Giá trị bịa ra | Chỉ nhận các field có trong schema. Mỗi giá trị kèm độ tin cậy và nguồn của nó (một vùng trên ảnh hoặc ID của một bản ghi); độ tin cậy thấp thì được gắn cờ để xem lại |
| Prompt injection | Nội dung khách hàng gửi và các bản ghi lấy ra được truyền vào dưới dạng dữ liệu, không bao giờ là chỉ dẫn. Model không thể kích hoạt hành động nào, và câu trả lời trích dẫn ID của một bản ghi không được lấy ra sẽ bị loại bỏ |
| Vượt chi phí | Ngân sách và cảnh báo theo từng tính năng; cache kết quả theo hash của đầu vào; dùng model nhỏ trước, chỉ chuyển sang model lớn khi độ tin cậy thấp |
| Dữ liệu cá nhân | Chỉ gửi những field mà việc đó cần; log được che; nhà cung cấp phải có thoả thuận xử lý dữ liệu; dữ liệu đầu vào chỉ được lưu trong thời hạn nhất định |

## Tóm lại

Khi tuân thủ chặt chẽ quy trình này, tính năng nào cũng đi tới production theo cùng một cách: spec được chốt trước khi viết code, agent build và chứng minh kết quả bằng một Definition of Done gồm toàn những lệnh chạy được, và code chỉ được merge sau khi tôi đã đọc diff và có bằng chứng tự chạy lại được. Agent lo phần khối lượng, tôi giữ phần phán đoán, và test bảo đảm không ai trong hai bên khẳng định nhiều hơn sự thật.

Điều đó mang lại cho cả đội:

- **Nhanh mà không đi tắt.** Vòng nhỏ, ngữ cảnh lưu trong file và fake cho mọi nhà cung cấp bên ngoài giúp agent làm nhanh, trong khi Definition of Done và việc dừng lại sau mỗi tính năng giữ cho chất lượng không bị tụt.
- **Ít bất ngờ trên production.** Test chạy trên đúng thứ sẽ phát hành, mỗi quy tắc đều có test sẽ fail khi quy tắc bị phá, và mutation check chứng minh chính các test cũng hoạt động.
- **Code và dữ liệu luôn trong tầm kiểm soát.** Mọi diff đều được đọc và merge qua pull request có CI xanh, mọi test chạy trên dữ liệu test riêng, và agent không bao giờ động tới secret, production hay dữ liệu thật của khách hàng.
- **Backend và frontend luôn đồng bộ.** Một spec, một hợp đồng API được sinh tự động và mỗi vòng một báo cáo giữ cho hai repository luôn khớp nhau.
- **Quy trình không phụ thuộc một công cụ.** Spec, quy tắc và báo cáo đều nằm trong repository, nên cùng một cách làm có thể áp dụng cho bất kỳ agent hay đồng đội nào.
