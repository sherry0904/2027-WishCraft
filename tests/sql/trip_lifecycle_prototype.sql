-- 隔離概念驗證：僅用合成資料驗證狀態限制，結束時整個交易 rollback。
-- 不是 Supabase 遷移；沒有登入身分、RLS、Storage 或正式 API 的安全設計。
\set ON_ERROR_STOP on
begin;

create schema wishcraft_lifecycle_lab;

create table wishcraft_lifecycle_lab.journeys (
  id integer primary key,
  status text not null default 'active' check (status in ('active', 'archived'))
);

create table wishcraft_lifecycle_lab.seats (
  journey_id integer not null references wishcraft_lifecycle_lab.journeys(id),
  seat_number integer not null check (seat_number in (1, 2)),
  user_id integer not null,
  status text not null default 'active' check (status in ('active', 'left')),
  primary key (journey_id, seat_number),
  unique (journey_id, user_id)
);

-- 離開後的保留位置不算目前參與；資料庫唯一索引處理同一人同時加入的競態。
create unique index one_active_journey_per_user
  on wishcraft_lifecycle_lab.seats(user_id) where status = 'active';

create function wishcraft_lifecycle_lab.join_journey(p_journey integer, p_user integer)
returns void language plpgsql as $$
declare
  journey_status text;
  existing_status text;
  free_seat integer;
begin
  -- 同一旅程的加入／離開需要共用鎖，才能正確檢查空位與封存狀態。
  select status into journey_status from wishcraft_lifecycle_lab.journeys
    where id = p_journey for update;
  if not found or journey_status <> 'active' then
    raise exception using errcode = 'P1001', message = 'journey unavailable';
  end if;

  select status into existing_status from wishcraft_lifecycle_lab.seats
    where journey_id = p_journey and user_id = p_user;
  if existing_status = 'active' then return; end if;
  if exists (select 1 from wishcraft_lifecycle_lab.seats where user_id = p_user and status = 'active') then
    raise exception using errcode = 'P1002', message = 'already active elsewhere';
  end if;
  if existing_status = 'left' then
    update wishcraft_lifecycle_lab.seats set status = 'active'
      where journey_id = p_journey and user_id = p_user;
    return;
  end if;

  select n into free_seat from generate_series(1, 2) as n
    where not exists (select 1 from wishcraft_lifecycle_lab.seats where journey_id = p_journey and seat_number = n)
    order by n limit 1;
  if free_seat is null then
    raise exception using errcode = 'P1003', message = 'all seats reserved';
  end if;
  insert into wishcraft_lifecycle_lab.seats (journey_id, seat_number, user_id)
    values (p_journey, free_seat, p_user);
end;
$$;

create function wishcraft_lifecycle_lab.leave_journey(p_journey integer, p_user integer)
returns void language plpgsql as $$
begin
  perform 1 from wishcraft_lifecycle_lab.journeys
    where id = p_journey and status = 'active' for update;
  if not found then raise exception using errcode = 'P1001', message = 'journey unavailable'; end if;
  update wishcraft_lifecycle_lab.seats set status = 'left'
    where journey_id = p_journey and user_id = p_user and status = 'active';
  if not found then raise exception using errcode = 'P1004', message = 'not an active participant'; end if;
  if not exists (select 1 from wishcraft_lifecycle_lab.seats where journey_id = p_journey and status = 'active') then
    update wishcraft_lifecycle_lab.journeys set status = 'archived' where id = p_journey;
  end if;
end;
$$;

do $$
begin
  insert into wishcraft_lifecycle_lab.journeys(id) values (1), (2), (3);
  perform wishcraft_lifecycle_lab.join_journey(1, 10);
  perform wishcraft_lifecycle_lab.join_journey(1, 20);
  perform wishcraft_lifecycle_lab.join_journey(1, 20); -- 相同成員重試不新增位置
  perform wishcraft_lifecycle_lab.leave_journey(1, 10);
  if (select status from wishcraft_lifecycle_lab.journeys where id = 1) <> 'active' then
    raise exception 'remaining participant lost the journey';
  end if;
  perform wishcraft_lifecycle_lab.join_journey(2, 10); -- 已離開者可開始另一趟

  begin
    insert into wishcraft_lifecycle_lab.seats(journey_id, seat_number, user_id) values (3, 1, 10);
    raise exception 'expected database uniqueness rejection';
  exception when unique_violation then null; end;

  begin
    perform wishcraft_lifecycle_lab.join_journey(1, 10);
    raise exception 'expected already-active rejection';
  exception when sqlstate 'P1002' then null; end;
  begin
    perform wishcraft_lifecycle_lab.join_journey(1, 30);
    raise exception 'expected reserved-seat rejection';
  exception when sqlstate 'P1003' then null; end;

  perform wishcraft_lifecycle_lab.leave_journey(2, 10);
  if (select status from wishcraft_lifecycle_lab.journeys where id = 2) <> 'archived' then
    raise exception 'empty journey was not archived';
  end if;
  perform wishcraft_lifecycle_lab.join_journey(1, 10); -- 重新使用原本保留位置
  if (select count(*) from wishcraft_lifecycle_lab.seats where journey_id = 1) <> 2 then
    raise exception 'return created an extra seat';
  end if;
  perform wishcraft_lifecycle_lab.leave_journey(1, 10);
  perform wishcraft_lifecycle_lab.leave_journey(1, 20);
  if (select status from wishcraft_lifecycle_lab.journeys where id = 1) <> 'archived' then
    raise exception 'journey did not archive when both left';
  end if;
  begin
    perform wishcraft_lifecycle_lab.join_journey(1, 10);
    raise exception 'expected archived-journey rejection';
  exception when sqlstate 'P1001' then null; end;
end;
$$;

select 'lifecycle prototype: sequential cases passed' as result;
rollback;
