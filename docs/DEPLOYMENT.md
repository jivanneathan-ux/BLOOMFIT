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

To send real emails:

1. Add an SMTP server under _Authentication > Emails > SMTP Settings_. Resend and Brevo have free plans.
2. Under _Authentication > Emails > Templates_, replace the address of the link in these two:

   | Template        | Address                                                                 |
   | --------------- | ----------------------------------------------------------------------- |
   | Confirm sign up | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`    |
   | Reset password  | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery` |

   The original links only work in the browser that asked for them. On an iPhone that is often not the case:
   links open in Safari, and an app on the home screen keeps its own sign-in.

3. Switch _Confirm email_ back on.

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
