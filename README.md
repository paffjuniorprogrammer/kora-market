# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## Supabase setup

Copy `.env.example` to `.env`, then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from your Supabase project's API settings. Restart the Vite dev server after changing environment variables.

Only use the publishable (or legacy anon) key in this browser app. Never add the Supabase service-role key to a `VITE_` variable or commit it; it bypasses row-level security. Database access must remain protected by the migration's RLS policies.

For authentication, enable email confirmations in Supabase Auth and configure the site URL and redirect URL for your local and production app. To enable Google sign-in, configure the Google provider credentials in Supabase Auth; provider secrets belong in the Supabase dashboard, never in frontend environment variables. Admin roles must be assigned through a trusted SQL session, never through client-side registration.

### Email verification and Google sign-in

The app sends new users to the current site after Supabase confirms their email. Set the Supabase Auth **Site URL** and allowed redirect URLs to the exact local and production origins. The confirmation email content can use the project template in `supabase/templates/confirmation.html`; copy it into **Authentication → Email Templates → Confirm signup** in the Supabase dashboard. Email delivery and the sender address must also be configured in Supabase.

For Google sign-in, enable the Google provider in Supabase and add the Supabase callback URL shown in its provider settings to the Google OAuth client's authorized redirect URIs. Add the local and production app origins to Supabase's allowed redirect URLs. The browser app uses only the publishable key; provider secrets and service-role keys must stay in Supabase or another trusted server environment.

Shop and rider applicants keep the customer role while a request is pending or rejected. Approval is what grants the seller role; approved riders use the separate rider app. A customer account by itself is not a shop request: the applicant must verify their email and complete the shop application before it appears in the admin review list.

Frontend source code is delivered to browsers and cannot be kept secret. Security comes from never shipping privileged keys and enforcing access with Supabase Auth, row-level security, database functions, storage policies, and server-side validation.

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
