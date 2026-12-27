-- Trạng thái sản phẩm còn 3: new (Mới), watching (Đang theo), rejected (Loại). Xem docs/DESIGN_SPEC.md mục 5.4.
-- Tắt trigger khi chuyển để không sinh dòng lịch sử giả và không đổi updated_at.
alter table products disable trigger user;
alter table products drop constraint products_status_check;

update products set status = case status when 'inbox' then 'new' when 'rejected' then 'rejected' else 'watching' end;
update product_history set status = case status when 'inbox' then 'new' when 'rejected' then 'rejected' else 'watching' end
  where status is not null;

alter table products alter column status set default 'new';
alter table products add constraint products_status_check check (status in ('new', 'watching', 'rejected'));
alter table products enable trigger user;
