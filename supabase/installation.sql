-- ============================================================
-- Compte du Créateur de cartes TM : à coller UNE fois dans Supabase (SQL Editor, « New query », coller, « Run »).
-- Relançable sans danger : rien n'est effacé, ce qui existe déjà est gardé.
--
--  - tm_elements : une ligne par élément gardé par le site (carte, série, image, réglage…). « contenu » = petit contenu écrit
--    directement ; « fichiers » = gros contenus rangés dans l'espace de fichiers « tm-donnees », nommés par leur empreinte.
--  - Une suppression est une marque (« supprime ») : le contenu reste récupérable 30 jours.
--  - Chaque compte ne voit et ne touche que SES lignes et SES fichiers (règles RLS).
--  - Les clés d'API (Claude, OpenAI) sont chiffrées dans le coffre de Supabase (Vault), jamais dans tm_elements.
-- ============================================================

create table if not exists public.tm_elements (
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cle          text not null,
  version      bigint not null default 1,          -- +1 à chaque changement : sert à voir les conflits
  ordre        bigint not null,                    -- numéro de passage : « tout ce qui a changé depuis »
  empreinte    text not null default '',
  contenu      text,
  fichiers     text[] not null default '{}',
  supprime     boolean not null default false,
  appareil     text not null default '',
  modifie      timestamptz not null default now(),
  primary key (proprietaire, cle)
);
create index if not exists tm_elements_ordre on public.tm_elements (proprietaire, ordre);
create index if not exists tm_elements_fichiers on public.tm_elements using gin (fichiers);
create sequence if not exists public.tm_ordre;

-- Fichiers qui ne servent plus, en cours d'effacement par le site.
create table if not exists public.tm_a_effacer (
  proprietaire uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fichier      text not null,
  primary key (proprietaire, fichier)
);

alter table public.tm_elements  enable row level security;
alter table public.tm_a_effacer enable row level security;

drop policy if exists "tm : chacun ses éléments" on public.tm_elements;
create policy "tm : chacun ses éléments" on public.tm_elements for all to authenticated
  using ((select auth.uid()) = proprietaire) with check ((select auth.uid()) = proprietaire);
drop policy if exists "tm : chacun ses fichiers à effacer" on public.tm_a_effacer;
create policy "tm : chacun ses fichiers à effacer" on public.tm_a_effacer for all to authenticated
  using ((select auth.uid()) = proprietaire) with check ((select auth.uid()) = proprietaire);

revoke all on public.tm_elements, public.tm_a_effacer from anon;
revoke all on sequence public.tm_ordre from anon;
grant select, insert, update, delete on public.tm_elements, public.tm_a_effacer to authenticated;
grant usage on sequence public.tm_ordre to authenticated;

-- ---------- Espace de fichiers privé : un dossier par compte ----------
insert into storage.buckets (id, name, public) values ('tm-donnees', 'tm-donnees', false) on conflict (id) do update set public = false;

drop policy if exists "tm : lire ses fichiers" on storage.objects;
create policy "tm : lire ses fichiers" on storage.objects for select to authenticated
  using (bucket_id = 'tm-donnees' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "tm : ajouter ses fichiers" on storage.objects;
create policy "tm : ajouter ses fichiers" on storage.objects for insert to authenticated
  with check (bucket_id = 'tm-donnees' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "tm : effacer ses fichiers" on storage.objects;
create policy "tm : effacer ses fichiers" on storage.objects for delete to authenticated
  using (bucket_id = 'tm-donnees' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------- Écrire un élément ----------
-- p_base : version connue du site (0 = nouveau). Rend { etat } :
--   ok        : écrit ({ version, liberes : fichiers qui ne servent plus })
--   conflit   : l'élément a changé entre-temps sur un autre ordinateur ({ ligne }) ; RIEN n'est écrit
--   manquants : fichiers à envoyer d'abord ({ fichiers }) ; RIEN n'est écrit
--   attendre  : fichiers en cours d'effacement ({ fichiers }) ; RIEN n'est écrit
create or replace function public.tm_ecrire(p_cle text, p_base bigint, p_empreinte text, p_contenu text, p_fichiers text[], p_supprime boolean, p_appareil text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  moi uuid := auth.uid();
  l public.tm_elements;
  manque text[];
  anciens text[] := '{}';
  v bigint;
begin
  if moi is null then raise exception 'connexion nécessaire'; end if;
  perform pg_advisory_xact_lock(hashtextextended('tm:' || moi::text, 0));   -- un seul écrivain à la fois : « ordre » n'a jamais de trou
  select * into l from public.tm_elements where proprietaire = moi and cle = p_cle;
  if found then
    if l.version <> p_base then
      if l.empreinte = p_empreinte and l.supprime = p_supprime then return jsonb_build_object('etat', 'ok', 'version', l.version, 'liberes', '[]'::jsonb); end if;
      return jsonb_build_object('etat', 'conflit', 'ligne', to_jsonb(l));
    end if;
    anciens := l.fichiers;
  end if;
  -- Une suppression garde les fichiers de la dernière version (30 jours).
  if p_supprime then p_fichiers := anciens; p_contenu := l.contenu; end if;
  if not p_supprime then
    select array_agg(f) into manque from unnest(p_fichiers) f
      where exists (select 1 from public.tm_a_effacer a where a.proprietaire = moi and a.fichier = f);
    if manque is not null then return jsonb_build_object('etat', 'attendre', 'fichiers', to_jsonb(manque)); end if;
    select array_agg(f) into manque from unnest(p_fichiers) f
      where not exists (select 1 from storage.objects o where o.bucket_id = 'tm-donnees' and o.name = moi::text || '/' || f);
    if manque is not null then return jsonb_build_object('etat', 'manquants', 'fichiers', to_jsonb(manque)); end if;
  end if;
  insert into public.tm_elements as e (proprietaire, cle, version, ordre, empreinte, contenu, fichiers, supprime, appareil, modifie)
    values (moi, p_cle, 1, nextval('public.tm_ordre'), p_empreinte, p_contenu, coalesce(p_fichiers, '{}'), p_supprime, p_appareil, now())
    on conflict (proprietaire, cle) do update set version = e.version + 1, ordre = excluded.ordre, empreinte = excluded.empreinte, contenu = excluded.contenu,
      fichiers = excluded.fichiers, supprime = excluded.supprime, appareil = excluded.appareil, modifie = excluded.modifie
    returning version into v;
  with libres as (
    insert into public.tm_a_effacer (proprietaire, fichier)
      select moi, f from (select distinct unnest(anciens) f) a
      where not exists (select 1 from public.tm_elements e where e.proprietaire = moi and e.fichiers @> array[a.f])
      on conflict do nothing returning fichier)
  select array_agg(fichier) into anciens from libres;
  return jsonb_build_object('etat', 'ok', 'version', v, 'liberes', coalesce(to_jsonb(anciens), '[]'::jsonb));
end $$;

-- Le site a effacé ces fichiers de l'espace de fichiers.
create or replace function public.tm_effaces(p_fichiers text[]) returns void language sql security invoker set search_path = '' as $$
  delete from public.tm_a_effacer where proprietaire = auth.uid() and fichier = any (p_fichiers);
$$;

-- Ménage (une fois par jour) : { effacer : fichiers inutiles, absents : éléments dont un fichier manque }.
create or replace function public.tm_menage() returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  moi uuid := auth.uid();
  e jsonb;
  a jsonb;
begin
  if moi is null then raise exception 'connexion nécessaire'; end if;
  perform pg_advisory_xact_lock(hashtextextended('tm:' || moi::text, 0));
  -- Supprimé depuis plus de 30 jours : le contenu s'en va, la marque reste (les autres ordinateurs doivent l'apprendre).
  update public.tm_elements set contenu = null, fichiers = '{}' where proprietaire = moi and supprime and modifie < now() - interval '30 days' and (contenu is not null or fichiers <> '{}');
  -- Un fichier envoyé depuis moins d'un jour peut attendre son élément : on n'y touche pas.
  insert into public.tm_a_effacer (proprietaire, fichier)
    select moi, split_part(o.name, '/', 2) from storage.objects o
    where o.bucket_id = 'tm-donnees' and (storage.foldername(o.name))[1] = moi::text and o.created_at < now() - interval '1 day'
      and not exists (select 1 from public.tm_elements t where t.proprietaire = moi and t.fichiers @> array[split_part(o.name, '/', 2)])
    on conflict do nothing;
  select coalesce(jsonb_agg(fichier), '[]'::jsonb) into e from public.tm_a_effacer where proprietaire = moi;
  select coalesce(jsonb_agg(cle), '[]'::jsonb) into a from public.tm_elements t where t.proprietaire = moi and not t.supprime
    and exists (select 1 from unnest(t.fichiers) f where not exists (select 1 from storage.objects o where o.bucket_id = 'tm-donnees' and o.name = moi::text || '/' || f));
  return jsonb_build_object('effacer', e, 'absents', a);
end $$;

-- Place utilisée, en octets.
create or replace function public.tm_place() returns bigint language sql stable security invoker set search_path = '' as $$
  select coalesce(sum((metadata ->> 'size')::bigint), 0)::bigint from storage.objects
  where bucket_id = 'tm-donnees' and (storage.foldername(name))[1] = auth.uid()::text;
$$;

-- ---------- Clés d'API : coffre chiffré (Vault) ----------
create extension if not exists supabase_vault with schema vault;

create or replace function public.tm_cle_ecrire(p_nom text, p_valeur text) returns void language plpgsql security definer set search_path = '' as $$
declare
  nom_complet text;
  n uuid;
begin
  if auth.uid() is null then raise exception 'connexion nécessaire'; end if;
  if p_nom not in ('tm_import_key', 'tm_openai_key') then raise exception 'clé inconnue'; end if;
  nom_complet := 'tm:' || auth.uid()::text || ':' || p_nom;
  select id into n from vault.secrets where name = nom_complet;
  if n is null then perform vault.create_secret(p_valeur, nom_complet, 'Créateur de cartes TM');
  else perform vault.update_secret(n, p_valeur, nom_complet, 'Créateur de cartes TM'); end if;
end $$;

create or replace function public.tm_cle_lire(p_nom text) returns text language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where auth.uid() is not null and name = 'tm:' || auth.uid()::text || ':' || p_nom;
$$;

revoke all on function public.tm_ecrire(text, bigint, text, text, text[], boolean, text), public.tm_effaces(text[]), public.tm_menage(), public.tm_place(),
  public.tm_cle_ecrire(text, text), public.tm_cle_lire(text) from public, anon;
grant execute on function public.tm_ecrire(text, bigint, text, text, text[], boolean, text), public.tm_effaces(text[]), public.tm_menage(), public.tm_place(),
  public.tm_cle_ecrire(text, text), public.tm_cle_lire(text) to authenticated;

notify pgrst, 'reload schema';
select 'Installation réussie : tu peux fermer cette page.' as resultat;
