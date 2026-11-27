# Bible Study Attendance

A shared attendance list for your Bible study group, running on Cloudflare Workers.
Leaders open the same link and see the same names and check marks. Names stay
alphabetical, and one button resets the check marks for the next study.

## Put it on GitHub

1. Create a new empty repository on GitHub.
2. Upload every file from this folder (keep the `src` and `public` folders), or run:

   git init
   git add .
   git commit -m "Bible study attendance"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
   git push -u origin main

## Connect it to Cloudflare

1. In the Cloudflare dashboard, go to **Workers & Pages** and choose **Create application**.
2. Choose **Import a repository** and pick your GitHub repo.
3. Leave the build command empty. The deploy command is `npx wrangler deploy`.
4. Save and deploy. Cloudflare gives you a link ending in `.workers.dev`.

The list's storage (a Durable Object) is created automatically on the first deploy.
Every push to GitHub redeploys the app.

## Add a group password (recommended)

Without a password, anyone who has the link can change the list.

1. Open your Worker in the dashboard, then **Settings > Variables and Secrets**.
2. Add a **Secret** named `PASSWORD` with the word your leaders will use.
3. Deploy again if asked.

Each leader enters the password once per device.

## Try it on your computer (optional)

    npm install
    npx wrangler dev

To test the password, create a file named `.dev.vars` containing `PASSWORD=test`.
