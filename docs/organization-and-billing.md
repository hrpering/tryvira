# Organization, AI System access and AI credit operations

Vira supports customer-scoped administration through the published SDKs and selected MCP tools. These operations are optional for an application integration; an existing authorized AI System and connection may be sufficient. Studio is not required for every administrative operation.

## Start by inspecting your actual scope

In the current JavaScript SDK, use `resolveCredentialScope(expected, {requireDepartment:true})` when a department is required. The Python equivalent is `resolve_credential_scope(expected, require_department=True)`. For MCP, start with the advertised `get_scope` and scoped capability reads. Keep all credentials in the host's secret manager. A supplied organization, project, environment or department identifier is not a grant.

Use only the roles and operations granted to your account. A Department Admin is not necessarily a workspace owner or an organization Billing Admin.

## Customer-facing operation map

| Goal | MCP discovery | JavaScript SDK | Python SDK |
| --- | --- | --- | --- |
| Inspect unit hierarchy | `list_organization_units` | `listOrganizationUnits()` | `list_organization_units()` |
| Inspect members/project bindings | `list_organization_unit_members`, `list_project_organization_units` | `listOrganizationUnitMembers(unitId)`, `listProjectOrganizationUnits(projectId)` | `list_organization_unit_members(unit_id)`, `list_project_organization_units(project_id)` |
| Create a unit | `create_organization_unit` | `createOrganizationUnit(input, options)` | `create_organization_unit(name, kind, ...)` |
| Preview and archive a unit | `preview_organization_unit_archive`, `archive_organization_unit` | `previewOrganizationUnitArchive(unitId)`, `archiveOrganizationUnit(unitId, {confirm:true, idempotencyKey})` | `preview_organization_unit_archive(unit_id)`, `archive_organization_unit(unit_id, confirm=True, ...)` |
| Manage membership | `set_organization_unit_member` | `setOrganizationUnitMember(unitId, actorId, input, options)` | `set_organization_unit_member(unit_id, actor_id, role, ...)` |
| Bind project to unit | `bind_project_organization_unit` | `bindProjectOrganizationUnit(projectId, unitId, input, options)` | `bind_project_organization_unit(project_id, unit_id, ...)` |
| Inspect, grant or revoke AI System access | `list_ai_system_unit_grants`, `grant_ai_system_unit_access`, `revoke_ai_system_unit_access` | `listAISystemUnitGrants`, `grantAISystemUnitAccess`, `revokeAISystemUnitAccess` | `grant_ai_system_unit_access(ai_system_id, unit_id, permissions, ...)`, `revoke_ai_system_unit_access(ai_system_id, unit_id, ...)`; `list_ai_system_unit_grants(ai_system_id)` |
| Billing administrator membership | `list_organization_billing_admins`, `set_organization_billing_admin` | `listOrganizationBillingAdmins`, `setOrganizationBillingAdmin` | `list_organization_billing_admins`, `set_organization_billing_admin` |
| Notifications | `list_notification_destinations`, `create_notification_destination`, `revoke_notification_destination` | `listNotificationDestinations`, `createNotificationDestination`, `revokeNotificationDestination` | Corresponding installed snake-case methods |

Read actual members, project bindings and current grants before proposing a change. Require explicit human authorization for membership changes, access grants/revocation, notification configuration and archive. For archival, first review its effect on descendants, membership and project ownership; preview is not archive. For notifications, the Slack or Microsoft Teams workflow endpoint is a secret: never log it, put it into a Pack or commit it. A tool's existence does not mean the account is permitted to invoke it.

## AI credits and billing visibility

Authorized organization billing readers can inspect the wallet, budgets, usage receipts and summary through the installed JS/Python SDK or matching MCP tools.

| Operation | JavaScript | Python |
| --- | --- | --- |
| Wallet | `getAICreditWallet()` | `get_ai_credit_wallet()` |
| Budgets | `listAICreditBudgets()` | `list_ai_credit_budgets()` |
| Usage receipts | `listAIUsageReceipts({organizationUnitId, limit})` | `list_ai_usage_receipts(organization_unit_id=..., limit=...)` |
| Usage summary | `getAIUsageSummary({organizationUnitId})` | `get_ai_usage_summary(organization_unit_id=...)` |
| Reserve/release credits | `reserveAICredits`, `releaseAICreditReservation` | `reserve_ai_credits`, `release_ai_credit_reservation` |

Credits are reported in integer microcredits; provider currency costs and customer credit amounts are distinct. A reservation is an authorized upper-bound hold, not a completed charge; release unused reservations only through the supported operation. Neither an execution receipt nor a non-billable usage preview is an invoice. Provider-backed routing can consume credits. Use the actual account budget and server admission, not a fabricated balance.

## Safe read-only starting point

For MCP, discover live `tools/list`, then select an advertised read tool in the [MCP inspection example](../examples/frameworks/mcp-client/README.md). For JS, use [SDK Operator](../skills/vira-operator/SKILL.md) with `catalog --installed` and an explicitly configured credential scope; inspect an authorized read before planning changes. Never substitute an SDK operation after an MCP authorization denial.

[Authentication and scope](auth-and-scope.md) · [MCP reference](reference/mcp-tools.md) · [JavaScript reference](reference/javascript-sdk.md) · [Python reference](reference/python-sdk.md)
