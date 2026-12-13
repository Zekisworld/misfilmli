-- Einmal im Supabase SQL Editor ausführen.

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  token text not null,                 -- geheimer Schlüssel für die Statusseite des Kunden
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'new',  -- siehe lib/pipeline.ts
  email text not null,
  data jsonb not null,                 -- alle Antworten aus dem Bestellablauf
  photos text[] not null default '{}', -- Pfade im Speicher
  total_chf integer not null,
  stripe_session text,
  script jsonb,                        -- Drehbuch von Claude
  change_request text,                 -- Änderungswunsch des Kunden zum Drehbuch
  pipeline jsonb not null default '{}',-- Zwischenstände der Produktion
  film_url text,
  error text,
  attempts integer not null default 0,
  locked_until timestamptz
);

create index if not exists orders_status_idx on orders(status);

-- Privater Speicher für Fotos, Zwischendateien und fertige Filme
insert into storage.buckets (id, name, public)
values ('media', 'media', false)
on conflict (id) do nothing;

-- Interessenten: haben ein Gratis Filmplakat erstellt (für Plakatmail und eine Erinnerung)
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email text not null,
  data jsonb not null default '{}',
  poster_url text,
  reminded_at timestamptz
);
create index if not exists leads_email_idx on leads(email);
alter table leads enable row level security;

-- Bewertungen von echten Käufern, erscheinen erst nach Freigabe auf der Website
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  order_id uuid not null unique references orders(id) on delete cascade,
  stars integer not null check (stars between 1 and 5),
  text text not null default '',
  name text not null default '',
  ort text not null default '',
  anlass text not null default '',
  publish boolean not null default false,
  approved boolean not null default false
);
alter table reviews enable row level security;
