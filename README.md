# Blessed Insurance Broker system

A website for Blessed Insurance Broker. Plain HTML, CSS and JavaScript, with the data stored in Supabase.

```
blessed-insurance/
  index.html                              the page
  css/style.css                           the pink floating-glass design
  js/app.js                               everything the system does
  js/config.js                            your Supabase URL and key go here
  img/logo.jpg                            the Blessed logo
  supabase/schema.sql                     the complete database (new projects)
  supabase/update-travel-installments.sql adds Travel and Installments to an existing project
```

## What's in it

- **Today**: renewals to chase, the renewal diary, this month's numbers and open claims.
- **Clients**: every client with all their policies.
- **Policies**: every policy with search and filters, plus a detail panel with WhatsApp reminder, Renew, Client aware and Not renewing. Excel import is here too.
- **Claims**: claims marked pending or settled.
- **Calendar**: a month view of policy end dates, instalment due dates and travel dates.
- **Travel**: her travel insurance application form, with up to 10 passengers and a Print form button.
- **Installments**: instalment agreements for any insurance company. Each instalment has a due date, amount, temporary period of cover, date received and receipt no. Late instalments are flagged.
- **Renewal**: every renewal coming up, grouped by month.
- **Reports**: premium written by month, type and insurance company.
- **Settings**: greeting name, Excel import, sample data and sign out.

## Set up Supabase

### If your Supabase project is already set up

Run `supabase/update-travel-installments.sql` once (SQL Editor > New query > paste > Run). It adds the Travel and Installments tables and never deletes data.

### For a brand new Supabase project

1. **Create a project** at supabase.com.
2. **Create the database.** In SQL Editor, click New query, paste everything from `supabase/schema.sql` and click Run. This one file creates all the tables, so you don't need the update file.
3. **Turn off sign-ups.** In Authentication > Sign In / Providers, turn off "Allow new users to sign up".
4. **Create the logins.** In Authentication > Users > Add user > Create new user, add one for your mom and one for you. Tick "Auto Confirm User".
5. **Connect the website.** In Project Settings > API (or Data API), copy the Project URL and the `anon` `public` key into `js/config.js`. Never use the `service_role` key.

## Open it

Open `index.html` in Chrome, or use VS Code's Live Server. Sign in with one of the users from step 4.

To use it from any computer or phone, drag the whole folder onto Netlify Drop (app.netlify.com/drop).

## Her data

- **Excel import:** go to Settings > Import from Excel and pick her `.xlsx` file. Importing again updates the same policies instead of doubling them.
- **Sample data:** Settings > Add sample data fills every page with examples. Remove them with Settings > Remove sample data before importing her real data.

## How the data is protected

Every table has row level security, with a rule that only signed-in users can read or change rows. With sign-ups turned off, only the accounts you create can sign in.
