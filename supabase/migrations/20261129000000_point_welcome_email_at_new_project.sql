-- Repoint the welcome-email trigger at the current project.
--
-- The original definition in 20260728220237_cloud_schema_sync.sql hardcoded the
-- retired project (kxilmdnedqwjoyrfwuyw). On the new project that would fire an
-- HTTP POST at a dead endpoint on every email verification, so it is replaced
-- here with the current project URL.

create or replace function public.handle_email_verified()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
begin
  perform net.http_post(
    url     := 'https://eeeyoskoyakijhqpzfsj.supabase.co/functions/v1/welcome-email',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body    := jsonb_build_object(
      'email', new.email,
      'id',    new.id
    )
  );
  return new;
end;
$function$;
