# Kora email verification and password reset

Kora uses a six-digit code to verify new accounts. Password recovery uses a separate email link that opens the new-password form. Brevo is the SMTP delivery service; its credentials belong in Supabase Auth settings and must not be added to browser environment variables.

## Local Supabase

`supabase/config.jsonc` enables email confirmation, sets six-digit codes, and uses the confirmation and recovery templates in `supabase/templates/`. Restart the local Supabase stack after changing the config. Local Auth emails can be opened from Mailpit.

## Hosted Supabase with Brevo

1. In Brevo, verify the sender/domain and create an SMTP key from SMTP & API settings. Use the SMTP key, not a Brevo API key.
2. In Supabase Dashboard, open Authentication settings and configure custom SMTP with host `smtp-relay.brevo.com`, port `587`, the SMTP username shown in Brevo, the SMTP key, and a verified sender address.
3. Turn on email confirmations and set the email OTP length to `6`.
4. In Authentication email templates, use `supabase/templates/confirmation.html` for **Confirm signup** (it displays `{{ .Token }}`) and `supabase/templates/recovery.html` for **Reset password** (it uses `{{ .ConfirmationURL }}`).
5. Add the deployed marketplace URL to Supabase's allowed redirect URLs. The app sends users back to the site root after a recovery request.
6. Send a signup and recovery test to real inboxes. Enter the signup code in the website, then follow the recovery link and save a new password.

The code deliberately returns a generic reset response so the form does not disclose whether an email address is registered.
