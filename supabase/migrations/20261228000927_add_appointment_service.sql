create or replace function public.add_appointment_service(
  p_appointment_id uuid,
  p_service_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_status text;
  v_professional_id uuid;
  v_service_name text;
  v_price numeric;
  v_duration integer;
  v_total numeric;
begin
  if (select auth.uid()) is null or not public.is_admin() then
    return jsonb_build_object(
      'success', false,
      'message', 'Acesso não autorizado.'
    );
  end if;

  select a.status, a.professional_id
    into v_status, v_professional_id
  from public.appointments as a
  where a.id = p_appointment_id
  for update;

  if not found then
    return jsonb_build_object(
      'success', false,
      'message', 'Agendamento não encontrado.'
    );
  end if;

  if v_status <> 'in_progress' then
    return jsonb_build_object(
      'success', false,
      'message', 'Só é possível adicionar serviços durante um atendimento em andamento.'
    );
  end if;

  if exists (
    select 1
    from public.payments as p
    where p.appointment_id = p_appointment_id
  ) then
    return jsonb_build_object(
      'success', false,
      'message', 'Este atendimento já possui um pagamento registrado.'
    );
  end if;

  if exists (
    select 1
    from public.appointment_items as ai
    where ai.appointment_id = p_appointment_id
      and ai.service_id = p_service_id
  ) then
    return jsonb_build_object(
      'success', false,
      'message', 'Este serviço já está vinculado ao atendimento.'
    );
  end if;

  select s.name, ps.price, ps.duration_minutes
    into v_service_name, v_price, v_duration
  from public.professional_services as ps
  inner join public.professionals as pr
    on pr.id = ps.professional_id
  inner join public.services as s
    on s.id = ps.service_id
  where ps.professional_id = v_professional_id
    and ps.service_id = p_service_id
    and ps.active is true
    and pr.active is true
    and s.active is true;

  if not found then
    return jsonb_build_object(
      'success', false,
      'message', 'Serviço indisponível para este profissional.'
    );
  end if;

  insert into public.appointment_items (
    appointment_id,
    service_id,
    service_name,
    price_snapshot,
    duration_snapshot
  )
  values (
    p_appointment_id,
    p_service_id,
    v_service_name,
    v_price,
    v_duration
  );

  select coalesce(sum(ai.price_snapshot), 0)
    into v_total
  from public.appointment_items as ai
  where ai.appointment_id = p_appointment_id;

  return jsonb_build_object(
    'success', true,
    'message', 'Serviço adicionado ao atendimento.',
    'item', jsonb_build_object(
      'service_id', p_service_id,
      'service_name', v_service_name,
      'price', v_price,
      'duration_minutes', v_duration
    ),
    'total', v_total
  );
end;
$function$;

revoke all on function public.add_appointment_service(uuid, uuid) from public;
revoke all on function public.add_appointment_service(uuid, uuid) from anon;
grant execute on function public.add_appointment_service(uuid, uuid) to authenticated;