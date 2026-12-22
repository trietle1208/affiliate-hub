-- Tiêu chí chấm điểm mặc định (PLAN.md mục 3). Chỉ chèn khi bảng đang trống.
insert into score_criteria (name, weight, inverted, description, sort_order)
select * from (values
  ('Commission',           20, false, 'Mức hoa hồng: 10 = rất cao',                                  1),
  ('Market Demand',        20, false, 'Nhu cầu thị trường: 10 = nhiều người đang tìm mua',            2),
  ('Viral Potential',      20, false, 'Khả năng viral: 10 = dễ làm video thu hút',                    3),
  ('Competition',          15, true,  'Mức cạnh tranh: 10 = cạnh tranh rất cao (điểm bị đảo ngược)',  4),
  ('Price Attractiveness', 10, false, 'Độ hấp dẫn của giá: 10 = giá rất dễ chốt đơn',                5),
  ('Product Rating',       10, false, 'Đánh giá sản phẩm: 10 = rất tốt',                              6),
  ('Content Potential',     5, false, 'Tiềm năng nội dung: 10 = nhiều góc làm video',                 7)
) as v(name, weight, inverted, description, sort_order)
where not exists (select 1 from score_criteria);
