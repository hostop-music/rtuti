create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Новый разговор' check (char_length(title) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 12000),
  created_at timestamptz not null default now()
);
create index if not exists conversations_user_updated_idx on public.conversations(user_id, updated_at desc);
create index if not exists messages_conversation_created_idx on public.messages(conversation_id, created_at);
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
create policy "Users can read their own conversations" on public.conversations for select to authenticated using (auth.uid() = user_id);
create policy "Users can create their own conversations" on public.conversations for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update their own conversations" on public.conversations for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own conversations" on public.conversations for delete to authenticated using (auth.uid() = user_id);
create policy "Users can read messages in their conversations" on public.messages for select to authenticated using (auth.uid() = user_id);
create policy "Users can add messages to their conversations" on public.messages for insert to authenticated with check (auth.uid() = user_id and exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid()));
create policy "Users can delete their messages" on public.messages for delete to authenticated using (auth.uid() = user_id);
