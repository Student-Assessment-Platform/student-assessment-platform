---
name: API Contract Request
about: Propose or update a shared REST API contract under /api/v1
title: '[API] '
labels: api-contract
assignees: ''
---

## Requesting Team

## Owning Team (if different)

## Proposed Endpoint

- **Method & Path:** <!-- e.g., GET /api/v1/questions -->
- **Purpose:**
- **Authentication Required:** Yes / No
- **Allowed Roles:** `ADMIN` / `TEACHER` / `STUDENT`

## Request Body / Query Parameters

```json
{}
```

## Response Body

```json
{}
```

## Validation Rules & Error Responses

- `400 Bad Request`:
- `401 Unauthorized`:
- `403 Forbidden`:
- `404 Not Found`:

## Security Check

- [ ] Confirmed no answer-key or unauthorized result data can leak to `STUDENT` role.
