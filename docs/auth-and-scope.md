# Authentication and scope

Vira clients send requests to a Vira API deployment.

## Environment variables

Public examples use:

```dotenv
VIRA_API_URL=https://api.example.invalid
VIRA_API_KEY=<api-key>
VIRA_ORGANIZATION_ID=<organization>
VIRA_PROJECT_ID=<project>
VIRA_ENVIRONMENT_ID=<environment>
```

Never commit real values.

## API authentication

Use a Vira customer API key, not an identity-provider OAuth access token or a Studio session cookie. The maintained SDK sends the customer API key in `x-vira-api-key`. Prefer the installed SDK for credential handling; legacy bearer compatibility is not a reason to substitute an identity token.

Raw HTTP pattern:

```http
x-vira-api-key: <customer-api-key>
Content-Type: application/json
Idempotency-Key: <stable-key-for-retryable-mutation>
```

## Scope

Vira uses:

- `organizationId`
- `projectId`
- `environmentId`
- `organizationUnitId` when the project or operation requires an active department membership

Client-supplied scope must match the scope permitted by the credential. Set `VIRA_ORGANIZATION_UNIT_ID` for hosts requiring an active department selection. AI System grants and organization billing permissions are separate; a department role is not organization-wide access. Inspect granted capability before a write or provider-backed operation.

Do not use client-provided IDs to bypass credential scope.

## Rotating API keys

In supported SDK versions, JS `apiCredentialProvider: async () => key` and Python `api_credential_provider=lambda: key` obtain the current Vira API key from the application's secret manager. The older `accessTokenProvider` / `access_token_provider` aliases have the same API-key contract. Never print the returned key or expose it in browser code. Use HTTPS for customer deployments.

## Idempotency

Mutation calls that may be retried should use an idempotency key.

Good:

```text
connect:marketing-agent:v1
observation:evt-01J...
pack:import:marketing-starter:1.0.0
```

Bad:

```text
Date.now() used for every retry
```

A retry should identify the same logical mutation, not accidentally create a second one.

See [organization and billing operations](organization-and-billing.md) for department access, workspace authority, notification configuration and usage inspection.
