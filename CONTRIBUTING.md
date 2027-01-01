# Contributing to ClassView Backend

Thank you for considering a contribution to the ClassView API. Contributions should improve correctness, security, reliability, performance, or documentation.

## Before you start

- Open an issue before implementing a substantial feature or breaking API change.
- Review existing issues and pull requests first.
- Never use real academy, student, parent, staff, or camera data in examples, tests, or issue reports.
- Do not commit credentials, production configuration, or camera-source URLs.
- Only submit code and materials that you have the right to contribute.

## Development setup

Requirements: Node.js 22 or later, PostgreSQL 16, and FFmpeg for stream-related development.

```bash
cp .env.example .env
docker compose up -d db
npm ci
npm run prisma:migrate
npm run seed
npm run start:dev
```

Edit `.env` with local-only values before running the seed command. Replace the example SuperAdmin password and JWT secret.

## Before opening a pull request

Run the relevant checks:

```bash
npx prisma migrate deploy
npx tsc -p tsconfig.build.json --noEmit
npm run build
npm test
```

For changes to authentication, permissions, user management, or streaming, add or update end-to-end coverage where practical:

```bash
npm run seed
node dist/main.js
npm run test:e2e
```

## Backend contribution guidelines

- Keep authorization and tenant-isolation checks in the backend.
- Validate input at API boundaries and preserve the existing response envelope.
- Include Prisma migrations for schema changes; do not edit generated Prisma files by hand.
- Add tests for permission boundaries, failure cases, and data handling.
- Keep API changes documented in the README and Swagger decorators.
- Treat camera-source URLs, signing material, and personal data as sensitive.
- Avoid logging credentials, tokens, or personal data.

## Pull request checklist

- [ ] The change and its user impact are explained.
- [ ] Related issue is linked, when applicable.
- [ ] Migrations are included for schema changes.
- [ ] Relevant tests and quality checks pass.
- [ ] API documentation is updated for contract changes.
- [ ] No production secrets, personal data, or live camera details are included.

The maintainer reviews contributions as availability allows; a response time is not guaranteed.
