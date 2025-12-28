# Weekly Family Shopping List

A modern, responsive shopping list application built with Next.js, Tailwind CSS, and Supabase.

## Features

- 🔐 User Authentication (Login/Sign up)
- 📝 Weekly Shopping List Management
- ✅ Check/Uncheck Items
- 🗑️ Delete Items
- 📱 Fully Responsive Design
- 🌙 Dark Mode Support

## Tech Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Lucide Icons**
- **Supabase** (Database & Authentication)

## Getting Started

### Prerequisites

- Node.js 18+ installed
- A Supabase account and project

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
   - Copy `.env.local.example` to `.env.local`
   - Add your Supabase project URL and anon key:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. Set up the database:
   - Go to your Supabase project dashboard
   - Navigate to SQL Editor
   - Run the SQL script from `supabase/schema.sql`

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Database Schema

The application uses a normalized database schema:

- **profiles**: User profiles linked to Supabase Auth users
- **items**: Master list of products (reusable across users)
- **shopping_list**: Current weekly shopping list with checked status

## Deployment to Vercel

1. Push your code to a Git repository (GitHub, GitLab, or Bitbucket)

2. Import your project to Vercel:
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your Git repository

3. Add environment variables in Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

4. Deploy!

The project is configured for easy deployment to Vercel with all necessary settings in place.

## Project Structure

```
├── app/
│   ├── auth/
│   │   ├── login/
│   │   └── signup/
│   ├── dashboard/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── utils/
│   └── supabase/
│       ├── client.ts
│       ├── server.ts
│       └── middleware.ts
├── supabase/
│   └── schema.sql
└── middleware.ts
```

## License

MIT

