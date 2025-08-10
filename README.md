# Splitwise MVP

A modern expense splitting app built with Next.js 15, Supabase, and Tailwind CSS. Split expenses with friends and groups, track balances, and settle up easily.

## Features

- 🔐 **Authentication**: Magic link email authentication with Supabase
- 👥 **Group Management**: Create groups and invite friends via unique links
- 💰 **Expense Tracking**: Add expenses and split them between group members
- ⚖️ **Balance Calculation**: Real-time calculation of who owes whom
- 📱 **Responsive Design**: Works great on desktop and mobile
- 🚀 **Modern Stack**: Next.js 15, TypeScript, Tailwind CSS

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS v4
- **Backend**: Supabase (PostgreSQL, Auth, RLS)
- **Deployment**: Vercel (recommended)

## Getting Started

### Prerequisites

- Node.js 18+ 
- Supabase account
- Git

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd splitwise-mvp
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Settings → API to get your project URL and anon key
3. Create `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 4. Set up the database

Run this SQL in your Supabase SQL editor:

```sql
-- Enable pgcrypto extension
create extension if not exists pgcrypto;

-- Add invite_code to groups
alter table app_groups
  add column if not exists invite_code text unique
  default encode(gen_random_bytes(6), 'hex');

-- Membership table
create table if not exists app_group_members (
  group_id uuid references app_groups(id) on delete cascade,
  user_id uuid not null,
  role text default 'member',
  joined_at timestamptz default now(),
  primary key (group_id, user_id)
);

-- Expense splits table
create table if not exists app_expense_splits (
  expense_id uuid references app_expenses(id) on delete cascade,
  user_id uuid not null,
  share_amount numeric(10, 2) not null,
  created_at timestamptz default now(),
  primary key (expense_id, user_id)
);

-- Enable RLS
alter table app_group_members enable row level security;
alter table app_expense_splits enable row level security;

-- Policies for app_group_members
drop policy if exists "Self-join (insert self)" on app_group_members;
drop policy if exists "Read own membership" on app_group_members;

create policy "Self-join (insert self)"
on app_group_members for insert
with check (auth.uid() = user_id);

create policy "Read own membership"
on app_group_members for select
using (auth.uid() = user_id);

-- Policies for app_expense_splits
drop policy if exists "Members can read splits" on app_expense_splits;
drop policy if exists "Members can insert splits" on app_expense_splits;

create policy "Members can read splits"
on app_expense_splits for select
using (
  exists (
    select 1 from app_expenses e
    join app_group_members m on m.group_id = e.group_id
    where e.id = app_expense_splits.expense_id 
    and m.user_id = auth.uid()
  )
);

create policy "Members can insert splits"
on app_expense_splits for insert
with check (
  exists (
    select 1 from app_expenses e
    join app_group_members m on m.group_id = e.group_id
    where e.id = app_expense_splits.expense_id 
    and m.user_id = auth.uid()
  )
);

-- RPC for joining groups
create or replace function app_join_group_by_code(p_code text)
returns void
language plpgsql security definer
as $$
declare
  v_group_id uuid;
begin
  select id into v_group_id from app_groups where invite_code = p_code;
  if v_group_id is null then
    raise exception 'invalid_invite_code';
  end if;
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  insert into app_group_members(group_id, user_id)
  values (v_group_id, auth.uid())
  on conflict (group_id, user_id) do nothing;
end;
$$;

-- Auto-add creator as member
create or replace function app_add_creator_membership()
returns trigger language plpgsql security definer as $$
begin
  if auth.uid() is not null then
    insert into app_group_members(group_id, user_id)
    values (new.id, auth.uid())
    on conflict do nothing;
  end if;
  return new;
end $$;

drop trigger if exists app_add_creator_membership_trg on app_groups;
create trigger app_add_creator_membership_trg
after insert on app_groups
for each row execute function app_add_creator_membership();
```

### 5. Configure Supabase Auth

1. Go to Authentication → Settings
2. Set Site URL to `http://localhost:3000` (for development)
3. Add redirect URL: `http://localhost:3000/auth/callback`
4. Enable Email provider with magic links

### 6. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Usage

1. **Sign up/Login**: Use magic link authentication
2. **Create a group**: Add a group name on the dashboard
3. **Invite friends**: Copy the invite link and share it
4. **Add expenses**: Select members and add expenses with splits
5. **Track balances**: See who owes whom in real-time

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (your production URL)
4. Update Supabase Auth settings with your production URL
5. Deploy!

## Project Structure

```
src/
├── app/                    # Next.js app router
│   ├── auth/callback/     # Auth callback route
│   ├── dashboard/         # Main dashboard
│   ├── groups/[id]/       # Group detail page
│   ├── join/[code]/       # Join group by invite code
│   └── login/             # Login page
├── components/            # React components
│   ├── AuthProvider.tsx   # Auth context provider
│   ├── Navbar.tsx         # Navigation bar
│   └── RequireAuth.tsx    # Auth guard component
├── lib/                   # Utility libraries
│   └── supabase/          # Supabase client
└── types/                 # TypeScript type definitions
    └── db.ts             # Database types
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - feel free to use this project for your own purposes!

## Roadmap

- [ ] Custom split amounts (percentages, custom amounts)
- [ ] Expense categories
- [ ] Settle up suggestions
- [ ] Payment tracking
- [ ] Export to CSV
- [ ] Better user profiles
- [ ] Mobile app
