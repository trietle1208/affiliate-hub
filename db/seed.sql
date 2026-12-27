-- Tiêu chí chấm điểm mặc định (PLAN.md mục 3). Chỉ chèn khi bảng đang trống.
insert into score_criteria (name, weight, inverted, description, sort_order)
select * from (values
  ('Hoa hồng',             20, false, 'Mức hoa hồng: 10 = rất cao',                                  1),
  ('Nhu cầu',              20, false, 'Nhu cầu thị trường: 10 = nhiều người đang tìm mua',            2),
  ('Dễ làm video thu hút', 20, false, 'Khả năng viral: 10 = dễ làm video thu hút',                    3),
  ('Cạnh tranh',           15, true,  'Mức cạnh tranh: 10 = cạnh tranh rất cao (điểm bị đảo ngược)',  4),
  ('Giá dễ chốt đơn',      10, false, 'Độ hấp dẫn của giá: 10 = giá rất dễ chốt đơn',                5),
  ('Đánh giá',             10, false, 'Đánh giá sản phẩm: 10 = rất tốt',                              6),
  ('Nhiều góc làm video',   5, false, 'Tiềm năng nội dung: 10 = nhiều góc làm video',                 7)
) as v(name, weight, inverted, description, sort_order)
where not exists (select 1 from score_criteria);
