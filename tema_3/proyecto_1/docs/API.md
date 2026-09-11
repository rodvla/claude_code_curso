# Snap API Documentation

API for the Snap URL shortener.

## Authentication

Most protected endpoints require a Bearer token in the `Authorization` header:
`Authorization: Bearer <your_jwt_token>`

---

## Auth Endpoints

### Register
`POST /auth/register`

Registers a new user.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

**Responses:**
- `201 Created`: User created successfully.
- `400 Bad Request`: Invalid email, password too short (< 8 chars), or missing name.
- `409 Conflict`: Email already registered.

---

### Login
`POST /auth/login`

Authenticates a user and returns a JWT.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Responses:**
- `200 OK`: Returns `{ "token": "...", "user": { "id": 1, "email": "...", "name": "..." } }`.
- `400 Bad Request`: Invalid email or missing password.
- `401 Unauthorized`: Invalid email or password.

---

### Dashboard
`GET /auth/dashboard` (Protected)

Returns a summary of the authenticated user's URL performance.

**Responses:**
- `200 OK`: 
  ```json
  {
    "summary": {
      "totalUrls": 15,
      "totalClicks": 342
    },
    "trends": [
      { "date": "2026-08-25", "clicks": 12 },
      { "date": "2026-08-26", "clicks": 45 }
    ]
  }
  ```
- `401 Unauthorized`: Missing or invalid token.

---

## URLs Endpoints

### Create Short URL
`POST /urls` (Protected)

Creates a short URL associated with the authenticated user.

**Request Body:**
```json
{
  "url": "https://example.com/very-long-page",
  "alias": "my-custom-link"
}
```
* `url` (Required): Target destination.
* `alias` (Optional): Custom short code (3-20 alphanumeric chars).

**Responses:**
- `201 Created`: Returns the created `Url` object.
- `400 Bad Request`: Invalid URL format, invalid alias, or alias already taken.
- `401 Unauthorized`: Missing or invalid token.

---

### List URLs
`GET /urls` (Protected)

Lists all shortened URLs belonging to the authenticated user.

**Responses:**
- `200 OK`: Returns an array of `Url` objects.
- `401 Unauthorized`: Missing or invalid token.

---

### Resolve Short URL
`GET /urls/:code` (Public)

Redirects the client to the target URL and records a click.

**Responses:**
- `302 Found`: Redirects to the target URL.
- `404 Not Found`: Short code does not exist.

---

### Delete URL
`DELETE /urls/:id` (Protected)

Deletes a specific URL. The user must be the owner of the URL.

**Responses:**
- `204 No Content`: Successfully deleted.
- `400 Bad Request`: Invalid ID.
- `401 Unauthorized`: Missing or invalid token.
- `403 Forbidden`: User is not the owner of the URL.
- `404 Not Found`: URL not found.

---

## System Endpoints

### Health Check
`GET /health` (Public)

Checks if the server is running.

**Responses:**
- `200 OK`: `{ "status": "ok" }`
