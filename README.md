# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## Supabase setup

Copy `.env.example` to `.env`, then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from your Supabase project's API settings. Restart the Vite dev server after changing environment variables.

Only use the publishable (or legacy anon) key in this browser app. Never add the Supabase service-role key to a `VITE_` variable or commit it; it bypasses row-level security. Database access must remain protected by the migration's RLS policies.

For authentication, enable email confirmations in Supabase Auth and configure the site URL and redirect URL for your local and production app. To enable Google sign-in, configure the Google provider credentials in Supabase Auth; provider secrets belong in the Supabase dashboard, never in frontend environment variables. Admin roles must be assigned through a trusted SQL session, never through client-side registration.

### Apply database migrations

Setting `.env` only configures the browser connection; it does not create database tables or policies. Apply every `supabase/migrations/*.sql` file in timestamp order to the same Supabase project before using registration, applications, or the database-backed catalog. You can paste each migration into the Supabase SQL Editor in order, or install the Supabase CLI, link the project, then run `supabase db push`. Restart Vite after changing `.env`. The app shows a connection/setup banner if Supabase is missing or its schema cannot be loaded.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
