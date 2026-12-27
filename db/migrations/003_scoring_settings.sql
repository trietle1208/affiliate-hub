-- Tên 7 tiêu chí mặc định sang tiếng Việt. Tiêu chí người dùng đã tự đổi tên thì giữ nguyên.
update score_criteria c set name = v.new_name
from (values
  ('Commission',           'Hoa hồng'),
  ('Market Demand',        'Nhu cầu'),
  ('Viral Potential',      'Dễ làm video thu hút'),
  ('Competition',          'Cạnh tranh'),
  ('Price Attractiveness', 'Giá dễ chốt đơn'),
  ('Product Rating',       'Đánh giá'),
  ('Content Potential',    'Nhiều góc làm video')
) as v(old_name, new_name)
where c.name = v.old_name;

-- Một dòng duy nhất. Khóa nào thiếu trong `ai` thì lấy giá trị mặc định của AiSettings (lib/schemas.ts).
create table app_settings (
  id boolean primary key default true check (id),
  ai jsonb not null default '{}'
);
