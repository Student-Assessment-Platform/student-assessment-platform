# PostgreSQL Local Configuration

Application data is stored in **PostgreSQL** and accessed through **Prisma ORM**.

## Local Development Setup

1. Copy `.env.example` to `.env` and set local values for `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `DATABASE_URL`.
2. Start PostgreSQL from the repository root:
   ```bash
   docker compose --env-file .env -f infrastructure/docker-compose.yml up -d postgres
   ```
3. Verify the container healthcheck reports `healthy`:
   ```bash
   docker compose --env-file .env -f infrastructure/docker-compose.yml ps
   ```
4. Resetting local dev data (destructive to local data only):
   ```bash
   docker compose --env-file .env -f infrastructure/docker-compose.yml down -v
   ```

## Security Rules

- Bound strictly to `127.0.0.1` in `infrastructure/docker-compose.yml` so PostgreSQL is never exposed to the local network by default.
- Use least-privilege database accounts in staging/production (separate migration role vs. runtime application role; never use the `postgres` superuser for the API).
- Never store user passwords or sensitive tokens as plaintext in PostgreSQL (Keycloak owns identity credentials).
- Never commit `.env` files, database dumps containing personal data, or production connection strings.

## Local Backup & Restore (Development Only)

```bash
# Backup local DB (keep output under ignored backups/ directory)
mkdir -p backups
docker exec sap-postgres pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" > backups/local-backup.sql

# Restore local DB
cat backups/local-backup.sql | docker exec -i sap-postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"
```

_(In production, use encrypted automated backups stored outside the repository with tested restore drills and restricted IAM access.)_
