create or replace function public.guardian_end_game()
returns table(game_state text, elapsed_seconds integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  current_board public.game_board%rowtype;
  final_elapsed integer;
  operation_timestamp timestamptz := clock_timestamp();
begin
  select *
  into current_board
  from public.game_board
  where id = true
  for update;

  if not found then
    raise exception 'Game board is not initialized.';
  end if;

  if current_board.game_state not in ('ACTIVE', 'PAUSED', 'STOPPED') then
    raise exception 'The operation can only be ended after it has started.';
  end if;

  final_elapsed := least(
    5400,
    current_board.elapsed_seconds
      + case
          when current_board.timer_started_at is not null then
            greatest(
              0,
              floor(extract(epoch from (operation_timestamp - current_board.timer_started_at)))::integer
            )
          else 0
        end
  );

  update public.game_board
  set game_state = 'COMPLETED',
      timer_started_at = null,
      elapsed_seconds = final_elapsed,
      operation_status_en = 'COMPLETED',
      operation_status_zh = '已完成',
      updated_at = operation_timestamp
  where id = true;

  return query select 'COMPLETED'::text, final_elapsed;
end;
$$;

revoke all on function public.guardian_end_game() from public, anon, authenticated;
grant execute on function public.guardian_end_game() to service_role;
