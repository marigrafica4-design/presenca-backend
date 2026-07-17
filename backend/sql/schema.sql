-- =====================================================================
-- SISTEMA DE CONTROLE DE PRESENÇA — SCHEMA SUPABASE (PostgreSQL)
-- Execute este arquivo inteiro no SQL Editor do Supabase
-- (Project > SQL Editor > New query > colar tudo > Run)
-- =====================================================================

-- Extensão para gerar UUID
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Tabela: usuarios (administradores do sistema)
-- ---------------------------------------------------------------------
create table if not exists usuarios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email text not null unique,
  senha_hash text not null,
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Tabela: alunas (cadastro das alunas)
-- ---------------------------------------------------------------------
create table if not exists alunas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Tabela: chamadas (uma linha por dia em que a chamada foi feita)
-- ---------------------------------------------------------------------
create table if not exists chamadas (
  id uuid primary key default gen_random_uuid(),
  data date not null unique,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Tabela: presencas (status de cada aluna em cada chamada)
-- status: 'presenca' | 'falta'
-- ---------------------------------------------------------------------
create table if not exists presencas (
  id uuid primary key default gen_random_uuid(),
  chamada_id uuid not null references chamadas(id) on delete cascade,
  aluna_id uuid not null references alunas(id) on delete cascade,
  status text not null check (status in ('presenca', 'falta')),
  hora time not null default current_time,
  criado_em timestamptz not null default now(),
  unique (chamada_id, aluna_id)
);

-- Índices para consultas rápidas (histórico, filtros, dashboard)
create index if not exists idx_presencas_chamada on presencas(chamada_id);
create index if not exists idx_presencas_aluna on presencas(aluna_id);
create index if not exists idx_presencas_status on presencas(status);
create index if not exists idx_chamadas_data on chamadas(data);

-- ---------------------------------------------------------------------
-- Trigger: atualiza "atualizado_em" da chamada sempre que editada
-- ---------------------------------------------------------------------
create or replace function set_atualizado_em()
returns trigger as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_chamadas_atualizado on chamadas;
create trigger trg_chamadas_atualizado
before update on chamadas
for each row execute function set_atualizado_em();

-- ---------------------------------------------------------------------
-- Seed: cadastro inicial das alunas (só insere se ainda não existirem)
-- ---------------------------------------------------------------------
insert into alunas (nome)
select nome from (values
  ('Ana Clara'),
  ('Alice Vieira'),
  ('Alice Vitória'),
  ('Camila'),
  ('Thalyta'),
  ('Vívian'),
  ('Adriana'),
  ('Maria Eduarda'),
  ('Giulia')
) as seed(nome)
where not exists (
  select 1 from alunas a where a.nome = seed.nome
);

-- ---------------------------------------------------------------------
-- Row Level Security
-- O backend usa a SERVICE ROLE KEY (contorna RLS), então o RLS aqui
-- serve como proteção extra caso a ANON KEY seja usada em algum lugar.
-- ---------------------------------------------------------------------
alter table usuarios enable row level security;
alter table alunas enable row level security;
alter table chamadas enable row level security;
alter table presencas enable row level security;

-- Nenhuma policy pública é criada: por padrão, com RLS ativo e sem
-- policies, apenas requisições feitas com a service_role key (usada
-- exclusivamente pelo backend) conseguem ler/escrever nestas tabelas.

-- ---------------------------------------------------------------------
-- View: estatísticas por aluna (usada no Dashboard)
-- ---------------------------------------------------------------------
create or replace view vw_frequencia_aluna as
select
  a.id as aluna_id,
  a.nome,
  count(p.id) filter (where p.status = 'presenca') as total_presencas,
  count(p.id) filter (where p.status = 'falta') as total_faltas,
  count(p.id) as total_chamadas,
  case when count(p.id) > 0
    then round(100.0 * count(p.id) filter (where p.status = 'presenca') / count(p.id), 1)
    else 0
  end as percentual_presenca
from alunas a
left join presencas p on p.aluna_id = a.id
group by a.id, a.nome;

-- Fim do script.
