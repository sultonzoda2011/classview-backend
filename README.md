# ClassView Backend

[![Backend CI](https://github.com/sultonzoda2011/classview-backend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/sultonzoda2011/classview-backend/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

The ClassView backend is a REST API for the [ClassView web client](https://github.com/sultonzoda2011/classview). It provides authentication, role-based access control, education-centre and classroom management, parent accounts, and controlled access to HLS classroom camera streams.

**Current usage:** The maintainer reports that the ClassView platform is used by **7 academies** (January 2027). This is a deployment statement, not an endorsement by those institutions.

## What the API does

- **Authentication:** supports sign-in using an email address, phone number, or username with a password.
- **Account recovery:** sends one-time email codes and issues short-lived password-reset tokens.
- **Education-centre management:** supports centre administration and system-wide management.
- **Classroom management:** stores classroom information and camera-source configuration.
- **User and employee management:** supports parent and staff accounts with role-aware permissions.
- **Role and tenant isolation:** checks the user's role and centre scope against the database on protected requests.
- **HLS streaming:** uses FFmpeg to package supported camera sources as HLS and returns signed stream-file URLs.
- **API documentation:** exposes Swagger UI when enabled.
- **Health checks:** exposes an API health endpoint for deployment and CI checks.

## Technology

- **NestJS 12** and **TypeScript**
- **Prisma 7** with **PostgreSQL**
- **JWT** authentication and **bcrypt** password hashing
- **Helmet** security headers and **NestJS Throttler** rate limiting
- **Nodemailer** for email delivery
- **FFmpeg** for HLS stream generation
- **Swagger / OpenAPI** for API documentation
- **Docker** and GitHub Actions for deployment and continuous integration

## Related repository

- Web client: [sultonzoda2011/classview](https://github.com/sultonzoda2011/classview)

## Requirements

- Node.js 22 or later
- PostgreSQL 16 (or a compatible PostgreSQL version supported by Prisma)
- FFmpeg available on the system path for camera streaming
- Gmail SMTP credentials or another configured mail transport, for production email delivery

## Quick start (local development)

1. Clone the repository and create your local environment file:

```bash
git clone https://github.com/sultonzoda2011/classview-backend.git
cd classview-backend
cp .env.example .env
```

2. Start PostgreSQL. The included Compose file can start the database service:

```bash
docker compose up -d db
```

3. Review `.env`. At minimum, configure `DATABASE_URL`, `JWT_SECRET`, the `SEED_SUPERADMIN_*` values, and the mail settings if you want to test email delivery. Replace every example password and secret with local-only values.

4. Install dependencies, apply development migrations, create the first SuperAdmin, and start the API:

```bash
npm ci
npm run prisma:migrate
npm run seed
npm run start:dev
```

The API listens on [http://localhost:5990/api](http://localhost:5990/api) by default. Swagger UI is available at `/api/docs` when `SWAGGER=true`.

The seed command creates the initial SuperAdmin from the `SEED_SUPERADMIN_*` environment variables. A SuperAdmin cannot be registered through the public API.

## Environment variables

The repository includes a documented template at [`.env.example`](.env.example).

| Variable | Purpose |
| --- | --- |
| `PORT` | API listening port (default: `5990`). |
| `NODE_ENV` | Runtime environment. |
| `DATABASE_URL` | PostgreSQL connection string. |
| `JWT_SECRET` | Secret used to sign JWTs. Use a long, random, production-only value. |
| `JWT_EXPIRES_IN` | JWT lifetime (example: `12h`). |
| `CORS_ORIGINS` | Comma-separated list of allowed frontend origins. |
| `MAIL_USER`, `MAIL_APP_PASSWORD`, `MAIL_FROM` | Gmail SMTP account, app password, and sender identity. |
| `APP_TIMEZONE` | Time zone used for parent viewing windows (example: `Asia/Dushanbe`). |
| `SEED_SUPERADMIN_NAME`, `SEED_SUPERADMIN_EMAIL`, `SEED_SUPERADMIN_PHONE`, `SEED_SUPERADMIN_PASSWORD` | Initial SuperAdmin details used by `npm run seed`. |
| `SWAGGER` | Enables or disables Swagger UI. |
| `FFMPEG_PATH` | FFmpeg executable path (default: `ffmpeg`). |
| `STREAMS_DIR` | Optional directory for generated HLS files. |

Never use the sample values from `.env.example` as production credentials. Keep `.env` out of version control.

### Email configuration

For local Gmail testing, use a Google App Password rather than your account password. Configure `MAIL_USER`, `MAIL_APP_PASSWORD`, and `MAIL_FROM`. In development, the application can run without SMTP credentials, but email delivery will not occur. Production deployments require a working mail configuration for account provisioning and password recovery.

## Roles and permissions

| Role | Scope and capabilities |
| --- | --- |
| `SuperAdmin` | System-wide access to education centres, classrooms, users, and staff. The account is created through the seed command. |
| `Admin` | Manages classrooms and users within their own centre, subject to the endpoint permissions. |
| `User` (parent) | Accesses their own profile, assigned classroom information, and the classroom stream only when access is enabled and the configured viewing window permits it. |

The backend is the source of truth for authorization. It checks role and centre scope against database records rather than trusting role information supplied by the client.

## API

The API is served under the `/api` prefix. The table below shows paths relative to that prefix.

| Method | Path | Access / purpose |
| --- | --- | --- |
| POST | `/Account/login` | Public. Sign in with email, phone number, or username and password. |
| POST | `/Account/send-otp` | Public. Send an email verification code for password recovery. |
| POST | `/Account/verify-otp` | Public. Verify the one-time code and receive a password-reset token. |
| POST | `/Account/reset-password` | Public. Reset a password using the reset token. |
| POST | `/Account/change-password` | Authenticated. Change the current password. |
| GET, POST | `/Centers` | Admin and SuperAdmin; creation is restricted to SuperAdmin. |
| PUT | `/Centers/:id` | Admin for their own centre, or SuperAdmin. |
| DELETE | `/Centers/:id` | SuperAdmin. |
| GET | `/ClassRooms` | Authenticated users; parents receive only their assigned classroom data. |
| POST, PUT, DELETE | `/ClassRooms` and `/ClassRooms/:id` | Admin for their own centre, or SuperAdmin, according to the operation. |
| GET, POST | `/Users` | Admin and SuperAdmin. |
| POST | `/Users/create-employee` | Admin and SuperAdmin; creates an Admin employee. |
| GET | `/Users/:id` | The user themselves, an Admin in the user's centre, or SuperAdmin. |
| PUT, DELETE | `/Users/:id` | Admin in the user's centre, or SuperAdmin. |
| GET | `/Streams/playlist.m3u8` | Parent access to the assigned classroom stream, subject to the viewing window. |
| GET | `/Streams/:classRoomId/playlist.m3u8` | Admin for their own centre, or SuperAdmin. |
| GET | `/Streams/files/:classRoomId/:exp/:sig/:file` | Signed stream-file URL used by the HLS player. |
| GET | `/health` | Public health check. |

All routes not explicitly described as public require authentication. The API uses a consistent response envelope: `{ statusCode, data, message }`.

## How classroom streaming works

1. An authorised administrator configures a camera source for a classroom.
2. The backend starts an FFmpeg process when a stream is requested and packages the source as HLS.
3. The API checks the requesting user's role, centre/classroom access, and any parent viewing window.
4. HLS playlist and segment requests use signed URLs so the browser's media element can request stream files without attaching an Authorization header to every segment request.
5. Stream processes stop after the configured idle period when there are no viewers.

The stream-file route is publicly reachable by design only because each generated path contains a signature and expiry. Treat camera source URLs, signing secrets, and stream links as sensitive. Browser playback requires a camera stream in a browser-compatible format; for the documented setup, use H.264 video.

## Docker

For a full Docker Compose deployment:

```bash
cp .env.example .env
```

Set a strong `POSTGRES_PASSWORD` in `.env`, and configure production values for `JWT_SECRET`, mail credentials, CORS origins, and the initial SuperAdmin. Then run:

```bash
docker compose up -d --build
```

The Compose stack starts PostgreSQL and the API. The API container runs `prisma migrate deploy` before starting the server. The Docker image includes FFmpeg and exposes port `5990`.

For production, terminate TLS at a trusted reverse proxy or platform ingress, restrict database access, use persistent database storage, and keep production secrets in a secret manager or deployment environment—not in the repository.

## Tests and continuous integration

Run local checks:

```bash
npx prisma migrate deploy
npx tsc -p tsconfig.build.json --noEmit
npm run build
npm test
```

The GitHub Actions workflow uses Node.js 22 and PostgreSQL 16. On pushes to `main` and pull requests, it applies migrations, runs TypeScript checks and the production build, runs unit tests, seeds a test SuperAdmin, starts the API, and runs end-to-end smoke tests.

## Security and privacy

ClassView may process children's and parents' personal information and classroom camera streams. A public source repository must never contain production records or credentials.

- Do not commit real passwords, JWT secrets, SMTP app passwords, database credentials, camera URLs, or RTSP credentials.
- Use separate credentials for development, testing, and production.
- Keep PostgreSQL private and use encrypted connections for deployed services.
- Restrict `CORS_ORIGINS` to trusted frontend origins.
- Use HTTPS for the API and stream delivery.
- Protect backups and logs; avoid writing personal data or credentials to logs.
- Do not expose real student, parent, or camera details in issues, pull requests, screenshots, or test fixtures.

See [SECURITY.md](SECURITY.md) for responsible vulnerability reporting.

## Contributing

Bug reports, documentation updates, and code contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Include tests for behaviour changes and never use real academy or camera data in examples.

## License

ClassView Backend is released under the [MIT License](LICENSE). Third-party dependencies and tools remain subject to their respective licenses and terms.
