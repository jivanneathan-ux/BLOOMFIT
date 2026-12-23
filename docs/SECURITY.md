# Accounts, privacy and storage

## Two people, two roles

- **Primary** is her account. She has everything, and it is hers alone.
- **Supporter** can send notes. He sees totals she switched on, and nothing else.

The rules live in the database. If the app had a bug, the database would still refuse.

## Signing up and in

- Sign-up needs an invitation code. A trigger on `auth.users` stops the sign-up when the code is missing,
  used or expired, so calling the API directly does not help. Codes are stored as hashes.
- Two invitations made together connect the two accounts automatically.
- Personal details waiting in an invitation move into her profile when she signs up, and are then erased from
  the invitation. The code and the name typed at sign-up are not kept in the sign-in records either.
- Sessions are kept in HttpOnly cookies. Scripts in the page cannot read them, and the browser never talks to
  Supabase directly.
- Every page and every action checks the session again on the server. `src/proxy.ts` only sends people to the
  right door; it is not the lock.
- A new password needs the current one, or a link from an email that was opened within the last hour.
- After signing out, the page loads completely new, unfinished workouts are removed from the phone, and the
  phone stops receiving notifications.

## Row level security

Every table has it. `anon` can reach one function only: checking whether an invitation is valid.

| Tables                                                                                  | She                            | Supporter                                |
| --------------------------------------------------------------------------------------- | ------------------------------ | ---------------------------------------- |
| Diary, foods, meal plan, workouts, sets, measurements, photos, water, habits, reminders | reads and changes her own      | **nothing**                              |
| Badges                                                                                  | reads her own                  | nothing                                  |
| Notes                                                                                   | reads and deletes notes to her | writes to her, reads and deletes his own |
| When a note was read                                                                    | reads and changes her own      | only if she shares it                    |
| Profile                                                                                 | her own row                    | his own row                              |

He sees her name and the totals below through two functions, `get_connection()` and `get_shared_summary()`.
The second one checks her switches itself.

| Switch               | What he sees                                                |
| -------------------- | ----------------------------------------------------------- |
| Flower and badges    | This month's flower and up to twelve badges                 |
| Workout count        | Sessions finished this week, planned sessions, steady weeks |
| Habit total          | How many were done, not which ones                          |
| Water days           | On how many days she reached her goal                       |
| Weekly food averages | Average calories and protein                                |
| Latest weight        | One number and its date                                     |
| When you read a note | The time a note was opened                                  |

All switches start off. Disconnecting turns them off, and reconnecting starts with everything off again.

## Photos

- Two private buckets, `profile-photos` and `progress-photos`. There are no public addresses.
- Files live in a folder named after their owner's account. Storage policies refuse every other folder.
- The phone makes a photo smaller before sending it. Drawing it again also removes hidden data, such as the
  place where it was taken.
- The server checks the size and the first bytes of the file. A renamed file is refused.
- Pictures are shown through signed links that stop working after ten minutes. They skip the image optimiser,
  which would keep a copy.
- Deleting a photo deletes the file itself. Deleting an account removes every photo first. Supabase's network
  keeps a copy for a link that is in use, and drops it within a minute after the photo is deleted.

## In the browser

A content security policy limits the app to its own files, plus signed photo links. The service worker keeps
only public files: the offline page, scripts, fonts and artwork. Pages, data and photos are never stored.

An unfinished workout is the one exception: its sets are kept on the phone until they are saved online, so a
lost signal in the gym costs nothing.

## Secrets

`SUPABASE_SERVICE_ROLE_KEY` bypasses every rule above. It is read in one file, `src/lib/supabase/admin.ts`,
which cannot be imported into browser code, and it is only used to send notifications. Never give it a
`NEXT_PUBLIC_` name. If it ever leaks, replace it in the Supabase dashboard and in Vercel.

`npm run test:db` proves these rules: it runs the real migrations and tries to break them as every role.
