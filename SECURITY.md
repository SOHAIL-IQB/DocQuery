# Security policy

## Reporting a vulnerability

Please don't open a public issue for security problems. Report them privately through
[GitHub's vulnerability reporting](https://github.com/SOHAIL-IQB/DocQuery/security/advisories/new)
(**Security** tab → **Report a vulnerability**), with steps to reproduce and the impact you expect.

You can expect a first reply within a few days. Fixes are made on `main`, which is what the live
site runs; older versions are not patched separately.

## Scope

In scope: the API in `backend/`, the web app in `frontend/`, and the live deployment at
docqueryai.vercel.app. Please don't run load tests or automated scans against the live site, and
use test accounts and documents only.
