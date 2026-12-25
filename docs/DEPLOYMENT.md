# Putting BLOOMFIT online

Supabase holds the data, Vercel runs the app, and GitHub connects them: every push to `main` goes live.

## 1. Supabase

1. Create a project. The free plan is enough. Choose the region closest to her.
2. Apply the database:
   ```bash
   npx supabase login
   npx supabase link --project-ref your-project-ref
   npx supabase db push
   ```
3. Under _Authentication > URL Configuration_, set the site URL to your address, for example
   `https://your-app.vercel.app`, and add `https://your-app.vercel.app/**` to the redirect URLs.
4. Create the invitations, as described in [SETUP.md](SETUP.md#3-create-the-two-invitations).

### Email

Supabase's built-in sender only delivers to members of your Supabase organisation. Until you add your own:

- Under _Authentication > Sign In / Providers > Email_, switch off _Confirm email_. Sign-up still needs an
  invitation, so nobody else can join.
- "Forgot your password" cannot reach her inbox. You can set a new one in the SQL editor:
  ```sql
  update auth.users
  set encrypted_password = extensions.crypt('a new password', extensions.gen_salt('bf'))
  where email = 'her@email.com';
  ```

To send real emails — about fifteen minutes, in this order:

1. **Create the sender account.** Resend (free: 3,000 emails/month) or Brevo (free: 300/day) both work.
   - With your own domain: verify it in the provider (they give you SPF/DKIM DNS records to add). This is the
     proper setup, and the only way the _from_ address can be something like `no-reply@your-domain`.
   - Without a domain: Brevo lets you verify one personal email address as the single sender. Fine for a
     two-person app; the address must be verified first, and only that address can send.
   - Resend's test sender (`onboarding@resend.dev`) only delivers to the account owner's own inbox — good for
     testing, never enough for her.
2. **Add the SMTP server** under _Authentication > Emails > SMTP Settings_, from the provider's SMTP page:
   host, port and username, and a password that is an _SMTP/API key_ from the provider (not your login
   password). Sender name `BLOOMFIT`. Leave _Maximum frequency_ as it is.
3. **Point the email links at the app.** Under _Authentication > Emails > Templates_, replace the address of
   the link in each of these:

   | Template            | Address                                                                     |
   | ------------------- | --------------------------------------------------------------------------- |
   | Confirm sign up     | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`        |
   | Reset password      | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`     |
   | Magic link (unused) | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=magiclink`    |
   | Change email        | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email_change` |

   The original links only work in the browser that asked for them. On an iPhone that is often not the case:
   links open in Safari, and an app on the home screen keeps its own sign-in. A token-hash link works on any
   device, and lands her on `/reset-password` or the home page as appropriate.

4. **Prove it before switching anything on.** While _Confirm email_ is still off, request a password reset for
   your own inbox address. The email should arrive within a minute; open it on a phone (not the browser that
   asked) and check it reaches _Choose a new password_. Then sign in with the new password. If the email
   never arrives, the provider's logs (Resend _Logs_, Brevo _Transactional_ page) say why — usually a DNS
   record, a wrong SMTP password, or an unverified sender.
5. **Only then** switch _Confirm email_ back on. Existing accounts are already confirmed and unaffected. New
   invitation sign-ups get a confirmation email, and the sign-up page already tells them to check their inbox.
6. Optional hardening, same dashboard: under _Authentication > Passwords_, set the minimum length to 8 (the
   app already asks for 8) and turn on the leaked-password (HIBP) check.

## 2. Vercel

1. Import the GitHub repository. `vercel.json` already sets the framework and the region. Change `sin1`
   (Singapore) if your database is somewhere else: the two should be neighbours.
2. Add the environment variables from the table in [SETUP.md](SETUP.md#environment-variables).
   - `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`: production and preview.
   - Everything else: production only. Mark the secret ones as _Sensitive_.
3. Deploy. Public variables are built into the app, so deploy again after changing one.

## 3. GitHub

- **Production.** A push or a merged pull request to `main` builds and goes live. If the build fails, the
  version that was online stays online.
- **Previews.** Every other branch gets its own address, shown on the pull request. Previews ask for a Vercel
  login. They use the same database, so be careful with test data, and they cannot send notifications.
- **Going back.** In Vercel, open an earlier deployment and choose _Instant Rollback_. The database does not
  roll back with it, so keep migrations compatible with the version before.

## 4. Notifications (optional)

Follow [NOTIFICATIONS.md](NOTIFICATIONS.md).

## 5. Check it

- [ ] The front page opens in a private window, without a Vercel login
- [ ] `/home` sends you to the sign-in page
- [ ] Both invitations work, and a second use of either is refused
- [ ] Adding water, reloading, and it is still there
- [ ] A progress photo appears, and its address stops working after ten minutes
- [ ] On her iPhone: Safari, _Share_, _Add to Home Screen_

## Good to know

- Free Supabase projects are paused after a week without any activity. Opening the app counts as activity. A
  paused project can be woken up in the dashboard, and the data stays.
- The free plan has no automatic backups. Make one now and then with
  `npx supabase db dump --data-only -f backup.sql`, and keep it private: it contains everything.
