// Only these known read-only public operations are eligible for the example.
export function buildInspectionInput(tool, raw, env) {
  const inspectedReadOnly = new Set([
    "get_scope", "list_capabilities", "list_ai_systems", "list_semantic_tasks",
    "list_behavior_points", "list_behavior_strategies", "list_packs",
    "get_task_run", "list_task_run_events", "get_task_run_evidence",
    "list_compound_task_plans", "get_compound_task_plan", "get_ai_usage_reconciliation",
    "get_connection_health", "list_connection_inventory", "list_inbox", "read_notification_updates",
    "get_conflict_inspection", "list_organization_units", "list_organization_unit_members",
    "list_project_organization_units", "list_ai_system_unit_grants", "list_organization_billing_admins",
    "list_notification_destinations", "preview_organization_unit_archive", "get_ai_credit_wallet",
    "list_ai_credit_budgets", "list_ai_usage_receipts", "get_ai_usage_summary", "get_job", "get_evaluation", "list_evaluations",
  ]);
  if (!inspectedReadOnly.has(tool?.name)
    || tool.annotations?.readOnlyHint === false
    || tool.annotations?.destructiveHint === true
    || tool.annotations?.openWorldHint === true) {
    throw new Error("This discovery example is read-only. Use the documented server-owned approval workflow for writes.");
  }
  const input = JSON.parse(raw);
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("VIRA_MCP_ARGUMENTS must be a JSON object");
  }
  if (tool.inputSchema?.type !== "object" || !tool.inputSchema.properties) {
    throw new Error("Missing supported live input schema");
  }
  const scopeFields = {
    organizationId: "VIRA_ORGANIZATION_ID", projectId: "VIRA_PROJECT_ID",
    environmentId: "VIRA_ENVIRONMENT_ID", organizationUnitId: "VIRA_ORGANIZATION_UNIT_ID",
  };
  for (const [field, key] of Object.entries(scopeFields)) {
    if (!Object.hasOwn(tool.inputSchema.properties, field)) {
      if (Object.hasOwn(input, field)) throw new Error(`Scope field not declared by live schema: ${field}`);
      continue;
    }
    const value = env[key];
    if (value && input[field] !== undefined && input[field] !== value) throw new Error(`Scope mismatch: ${field}`);
    if (!value && (input[field] !== undefined || tool.inputSchema.required?.includes(field))) throw new Error(`${key} is required`);
    if (value) input[field] = value;
  }
  // This constrained reader never forwards undeclared arguments, even when
  // the server's general object schema permits additional properties.
  for (const field of Object.keys(input)) if (!Object.hasOwn(tool.inputSchema.properties, field)) throw new Error(`Unknown argument: ${field}`);
  if (tool.name === "get_task_run_evidence" && Object.hasOwn(input,"includeResult")) throw new Error("Raw result retrieval is outside the read-only inspection example");
  for (const field of tool.inputSchema.required ?? []) {
    if (input[field] === undefined || input[field] === null) throw new Error(`Missing required argument: ${field}`);
  }
  // The server remains the full JSON Schema and authority validator.
  for (const field of ["taskRunId","planId","executionId","inspectionId","connectionId","unitId","targetProjectId","aiSystemId","jobId","evaluationId"]) {
    if (Object.hasOwn(input,field) && (typeof input[field] !== "string" || !input[field].trim())) throw new Error(`Invalid identifier: ${field}`);
  }
  return input;
}


// MCP catalogs can be paginated. Fail closed on malformed or repeated pages.
export async function discoverTools(client, maxPages = 32) {
  const names = new Set();
  const cursors = new Set();
  const tools = [];
  let cursor;
  for (let page = 0; page < maxPages; page++) {
    const response = await client.listTools(cursor === undefined ? {} : {cursor});
    if (!Array.isArray(response?.tools)) throw new Error("MCP_TOOL_DISCOVERY_INVALID");
    for (const tool of response.tools) {
      if (typeof tool?.name !== "string" || !tool.name.trim() || names.has(tool.name)) throw new Error("MCP_TOOL_DISCOVERY_DUPLICATE_OR_INVALID");
      names.add(tool.name);
      tools.push(tool);
    }
    const next = response.nextCursor;
    if (next === undefined) return tools;
    if (typeof next !== "string" || !next || cursors.has(next)) throw new Error("MCP_TOOL_DISCOVERY_CURSOR_INVALID");
    cursors.add(next);
    cursor = next;
  }
  throw new Error("MCP_TOOL_DISCOVERY_PAGE_LIMIT");
}
