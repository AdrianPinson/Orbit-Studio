# Hosting boundaries

Keep this source mirror separate from a live installation. Do not expose the demo server, share a database between owners or publish the Worker directly to the internet. The hosted version depends on a trusted gateway to enforce owner-only access, authenticate service requests and strip spoofed identity headers. Service routing headers alone provide no authentication.

The demo does not contact Gmail, run scheduled jobs, process coaching requests or refresh GitHub. The extension destination is disabled with example.invalid. Saved excerpts and project names illustrate the original portfolio. The demo profile, account paths and activity history are sanitized.

## Private installation checklist

1. Provision a new private host with trusted authentication and a fresh D1 binding named DB. Apply the SQL files under drizzle in numeric order.
2. Supply the hosting project ID in a deployment-only copy. Keep any credentials in the host's secret store. The framework build requires npm ci and npm run build in a compatible hosting environment.
3. Configure the public GitHub owner and Java package paths by replacing example-owner and the sample paths in worker and public/orbit. Keep the server-side repository allowlist. Review checks against actual source before relying on their wording.
4. If using the extension, set the private destination in extension/capture.js and rebuild the extension ZIP. Verify the origin before capturing any job.
5. Review CAREER.md and MAIL_SYNC.md only for an owner-authorized integration. Check unauthenticated denial before connecting data. Never commit exports, email records, identity headers or local databases.

The GitHub copy is an independent snapshot. Pushing it does not change any existing deployment.
