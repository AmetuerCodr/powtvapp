delete from "mux"."playlist_items" as "item"
using "mux"."assets" as "asset"
where "asset"."id" = "item"."asset_id"
  and "asset"."category" = 'Shorts';

create function "mux"."enforce_playlist_item_is_longform"()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  "asset_category" text;
begin
  select "asset"."category"
  into "asset_category"
  from "mux"."assets" as "asset"
  where "asset"."id" = new."asset_id"
  for update;

  if "asset_category" = 'Shorts' then
    raise exception using
      errcode = '23514',
      message = 'Shorts cannot be added to playlists';
  end if;

  return new;
end;
$$;

create trigger "playlist_items_require_longform"
before insert or update of "asset_id"
on "mux"."playlist_items"
for each row
execute function "mux"."enforce_playlist_item_is_longform"();

create function "mux"."protect_playlist_longform_classification"()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1
    from "mux"."playlist_items" as "item"
    where "item"."asset_id" = new."id"
  ) then
    raise exception using
      errcode = '23514',
      message = 'Playlist videos must be removed before being categorized as Shorts';
  end if;

  return new;
end;
$$;

create trigger "playlist_assets_remain_longform"
before update of "category"
on "mux"."assets"
for each row
when (
  new."category" = 'Shorts'
  and old."category" is distinct from new."category"
)
execute function "mux"."protect_playlist_longform_classification"();
