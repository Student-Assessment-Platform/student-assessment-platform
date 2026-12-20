# Keycloak Local Configuration (OpenID Connect)

Identity management, authentication, password handling, and role issuance are handled exclusively by **Keycloak** (owned by **Team B**).

## Local Development Setup

1. Copy `.env.example` to `.env` and set non-empty local values for `KEYCLOAK_ADMIN` and `KEYCLOAK_ADMIN_PASSWORD` (mapped to Keycloak 26's `KC_BOOTSTRAP_ADMIN_USERNAME` and `KC_BOOTSTRAP_ADMIN_PASSWORD` in Docker Compose).
2. Start services from the repository root:
   ```bash
   docker compose --env-file .env -f infrastructure/docker-compose.yml up -d keycloak
   ```
3. Open the Keycloak Admin Console at `http://localhost:8080` (or the configured `KEYCLOAK_PORT`).
4. Create realm: `student-assessment`.
5. Create realm roles (exact names, uppercase):
   - `ADMIN`
   - `TEACHER`
   - `STUDENT`
6. Create clients:
   - `assessment-web` — Public client (Authorization Code flow with PKCE), valid redirect URIs matching `NEXT_PUBLIC_APP_URL`.
   - `assessment-api` — Confidential client / bearer-only validation resource for NestJS JWT verification.
7. Never commit exported realms containing real user credentials or client secrets.
