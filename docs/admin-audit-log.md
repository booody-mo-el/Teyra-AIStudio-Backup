# Admin audit log setup

The private audit viewer is available at `/admin` after deployment. The route itself is not a credential: the server requires a separate secret for every audit-log request.

## Configure the admin key

1. From the repository's Cloudflare Workers project, set a long, unique secret (do not commit it to Git):
   ```sh
   npx wrangler secret put ADMIN_ACCESS_KEY
   ```
2. Enter a randomly generated value in the prompt. Keep it private and do not reuse an account PIN or password.
3. Deploy the Worker and frontend using the project's existing deployment workflow.
4. Open `https://YOUR-DEPLOYED-DOMAIN/admin` and enter that secret.

If `ADMIN_ACCESS_KEY` is not configured, the API denies admin access. The audit table is created by the Worker as needed and retains the latest 500 records in the viewer. Do not share the key or embed it in frontend source.

## Audit scope and limitations

The Worker records API method, endpoint, timestamp, response status, and a safe subset of request details. PINs, passwords, tokens, and credential-like fields are excluded. Cardholder-name changes record before/after values. Audit logs are stored server-side in D1, not in browser storage.

**Identity note:** this implementation protects the admin viewer with a server-side secret; it does not yet verify that the person entering the secret owns a particular email address. If email-bound identity is required, configure an identity provider/OAuth login and enforce the verified email on the server. A URL by itself is never proof of identity.
