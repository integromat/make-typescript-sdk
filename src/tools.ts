import type { Make } from './make.js';
import type { JSONValue } from './types.js';

import { tools as SDKAppsTools } from './endpoints/sdk/apps.tools.js';
import { tools as SDKConnectionsTools } from './endpoints/sdk/connections.tools.js';
import { tools as SDKFunctionsTools } from './endpoints/sdk/functions.tools.js';
import { tools as SDKModulesTools } from './endpoints/sdk/modules.tools.js';
import { tools as SDKRPCsTools } from './endpoints/sdk/rpcs.tools.js';
import { tools as SDKWebhooksTools } from './endpoints/sdk/webhooks.tools.js';
import { tools as SDKEndpointsTools } from './endpoints/sdk/endpoints.tools.js';

import { tools as ScenariosTools } from './endpoints/scenarios.tools.js';
import { tools as ConnectionsTools } from './endpoints/connections.tools.js';
import { tools as CredentialRequestsTools } from './endpoints/credential-requests.tools.js';
import { tools as DataStoresTools } from './endpoints/data-stores.tools.js';
import { tools as DataStoreRecordsTools } from './endpoints/data-store-records.tools.js';
import { tools as TeamsTools } from './endpoints/teams.tools.js';
import { tools as OrganizationsTools } from './endpoints/organizations.tools.js';
import { tools as UsersTools } from './endpoints/users.tools.js';
import { tools as FunctionsTools } from './endpoints/functions.tools.js';
import { tools as FunctionsV2Tools } from './endpoints/functions-v2.tools.js';
import { tools as ExecutionsTools } from './endpoints/executions.tools.js';
import { tools as HooksTools } from './endpoints/hooks.tools.js';
import { tools as HookIncomingsTools } from './endpoints/hook-incomings.tools.js';
import { tools as DevicesTools } from './endpoints/devices.tools.js';
import { tools as KeysTools } from './endpoints/keys.tools.js';
import { tools as LockedEntitiesTools } from './endpoints/locked-entities.tools.js';
import { tools as FoldersTools } from './endpoints/folders.tools.js';
import { tools as ScenarioLabelsTools } from './endpoints/scenario-labels.tools.js';
import { tools as IncompleteExecutionsTools } from './endpoints/incomplete-executions.tools.js';
import { tools as DataStructuresTools } from './endpoints/data-structures.tools.js';
import { tools as EnumsTools } from './endpoints/enums.tools.js';
import { tools as OnPremAgentsTools } from './endpoints/on-prem-agents.tools.js';
import { tools as ConnectedSystemsTools } from './endpoints/connected-systems.tools.js';
import { tools as PublicTemplatesTools } from './endpoints/public-templates.tools.js';
import { tools as TemplatesTools } from './endpoints/templates.tools.js';
import { tools as PrivateSpacesTools } from './endpoints/private-spaces.tools.js';
import { tools as CustomPropertyStructuresTools } from './endpoints/custom-property-structures.tools.js';
import { tools as CustomPropertyStructureItemsTools } from './endpoints/custom-property-structure-items.tools.js';
import { tools as ScenarioCustomPropertiesTools } from './endpoints/scenario-custom-properties.tools.js';
import { tools as RolesTools } from './endpoints/roles.tools.js';
import { tools as CustomRolesTools } from './endpoints/custom-roles.tools.js';
import { tools as AuditLogsTools } from './endpoints/audit-logs.tools.js';
import { tools as EventSubscriptionsTools } from './endpoints/event-subscriptions.tools.js';
import { tools as EventSubscriptionDeliveriesTools } from './endpoints/event-subscription-deliveries.tools.js';

/**
 * JSON Schema definition for input parameters.
 */
export type JSONSchema = {
    /**
     * The type of the schema (object, string, number, integer, boolean, array, etc.).
     * Optional when the schema is expressed purely through composition
     * (`oneOf`/`anyOf`/`allOf`) or a `const` value.
     */
    type?: 'object' | 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'null';
    /** Properties definition for object types */
    properties?: Record<string, JSONSchema>;
    /** Schemas for properties whose names match a regex pattern (object types) */
    patternProperties?: Record<string, JSONSchema>;
    /** Required property names for object types */
    required?: string[];
    /** Items schema for array types */
    items?: JSONSchema;
    /** Description of the schema or property */
    description?: string;
    /** Enum values for restricted choices */
    enum?: JSONValue[];
    /** Constant literal value the schema must equal */
    const?: JSONValue;
    /** Value must match exactly one of these schemas */
    oneOf?: JSONSchema[];
    /** Value must match at least one of these schemas */
    anyOf?: JSONSchema[];
    /** Value must match all of these schemas */
    allOf?: JSONSchema[];
    /** Default value */
    default?: JSONValue;
    /** Minimum value for numbers */
    minimum?: number;
    /** Maximum value for numbers */
    maximum?: number;
    /** Minimum length for strings */
    minLength?: number;
    /** Maximum length for strings */
    maxLength?: number;
    /** Minimum number of items for arrays */
    minItems?: number;
    /** Maximum number of items for arrays */
    maxItems?: number;
    /** String format, such as uuid or date-time. */
    format?: string;
    /** Maximum number of properties in an object. */
    maxProperties?: number;
    /** Pattern for string validation */
    pattern?: string;
    /** Whether properties not listed in `properties` are allowed on object types */
    additionalProperties?: boolean;
};

/**
 * Harness-agnostic definition of a Make SDK tool.
 *
 * A tool describes a single callable operation backed by the Make SDK. The same
 * definitions power the MCP server, the Make CLI, and any future integrations
 * (OpenAPI, LLM function calling, etc.) — nothing in this shape is specific to
 * MCP.
 */
export type MakeTool = {
    /** Unique identifier for the tool */
    name: string;

    /** Human-readable title for display purposes */
    title: string;

    /** Detailed description of what the tool does */
    description: string;

    /** Category for organizing tools (e.g., 'scenarios', 'teams', 'sdk.apps') */
    category: string;

    /** Required scope/permission for executing this tool */
    scope?: string;

    /**
     * Input-schema property that names the **scope** this tool runs in —
     * typically the parent / routing id consumers use for API routing and
     * access control (e.g. `teamId`, `organizationId`, or `scenarioId` for a
     * sub-resource).
     *
     * Distinct from {@link resourceId}, which names the single resource the
     * tool acts on. A single tool may have both:
     *   - `executions_get`: `scopeId = 'scenarioId'`, `resourceId = 'executionId'`
     *   - `data-structures_get`: `scopeId = 'dataStructureId'`, `resourceId = 'dataStructureId'`
     *
     * Distinct also from {@link scope}, which is the OAuth permission string
     * required to run the tool (e.g. `scenarios:read`); `scopeId` names the
     * input property, `scope` names the permission.
     *
     * The value SHOULD be a key in {@link inputSchema}.properties when set.
     */
    scopeId?: string;

    /**
     * @deprecated Use {@link scopeId} instead. Kept as an alias for backward
     * compatibility with consumers built against earlier SDK versions. When
     * both are set they MUST have the same value.
     */
    identifier?: string;

    /**
     * Input-schema property that names the **resource** this tool operates on.
     *
     * Populate when the tool acts on a single, already-existing resource
     * (get/update/delete/run-style actions). Leave undefined for
     * collection-scoped actions (list/create) and for tools that don't act
     * on a single resource (e.g. auth, health, enums).
     *
     * The value MUST be a key in {@link inputSchema}.properties.
     *
     * Distinct from {@link scopeId}, which names the scope/parent id used for
     * client routing and access control. A single tool may have both:
     *   - `executions_get`: `scopeId = 'scenarioId'`, `resourceId = 'executionId'`
     *   - `data-structures_get`: `scopeId = 'dataStructureId'`, `resourceId = 'dataStructureId'`
     */
    resourceId?: string;

    /** Behavioral hints about the tool's operations */
    annotations?: {
        /**
         * If true, the tool may perform destructive updates to its environment.
         * If false, the tool performs only additive updates.
         * This property is meaningful only when readOnlyHint == false.
         * @default true
         */
        destructiveHint?: boolean;

        /**
         * If true, calling the tool repeatedly with the same arguments will have
         * no additional effect on its environment.
         * This property is meaningful only when readOnlyHint == false.
         * @default false
         */
        idempotentHint?: boolean;

        /**
         * If true, the tool does not modify its environment.
         * @default false
         */
        readOnlyHint?: boolean;

        /**
         * If true, the tool may interact with an "open world" of external
         * entities. If false, the tool's domain of interaction is closed.
         * @default true
         */
        openWorldHint?: boolean;
    };

    /** JSON Schema defining the input parameters */
    inputSchema: JSONSchema;

    /** Example input payloads illustrating how to use the tool */
    examples?: Record<string, JSONValue>[];

    /**
     * Function that executes the tool's operation.
     * @param make The Make SDK client instance
     * @param args The input arguments matching the inputSchema
     * @returns Promise resolving to the operation result
     */
    execute(make: Make, args: Record<string, JSONValue>): Promise<JSONValue>;
};

/** Numbers as text, the way a harness that does not coerce its arguments (a CLI) passes them. */
const DECIMAL_TEXT = /^-?\d+(?:\.\d+)?$/;
const INTEGER_TEXT = /^-?\d+$/;

const compiledPatterns = new Map<string, RegExp>();

/** The input pattern as a regular expression, compiled once (JSON Schema patterns are ECMA-262 with the `u` flag). */
function compilePattern(pattern: string): RegExp {
    let compiled = compiledPatterns.get(pattern);
    if (compiled === undefined) {
        compiled = new RegExp(pattern, 'u');
        compiledPatterns.set(pattern, compiled);
    }
    return compiled;
}

const isPrimitive = (value: JSONValue): value is string | number | boolean =>
    typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';

/**
 * Whether a value satisfies the parts of its input schema that decide what it can put into a request path: `pattern`,
 * `enum`, `const`, `anyOf`/`oneOf` and the `number` and `integer` types. Numbers may come as decimal text. Objects,
 * arrays, booleans and strings without a pattern are not checked here.
 */
function satisfies(schema: JSONSchema, value: JSONValue): boolean {
    const variants = schema.anyOf ?? schema.oneOf;
    if (variants !== undefined && !variants.some(variant => satisfies(variant, value))) return false;
    if (schema.const !== undefined && !(isPrimitive(value) && String(value) === String(schema.const))) return false;
    if (
        schema.enum !== undefined &&
        !(isPrimitive(value) && schema.enum.some(option => String(option) === String(value)))
    ) {
        return false;
    }

    switch (schema.type) {
        case 'number':
            return (
                (typeof value === 'number' && Number.isFinite(value)) ||
                (typeof value === 'string' && DECIMAL_TEXT.test(value))
            );
        case 'integer':
            return Number.isInteger(value) || (typeof value === 'string' && INTEGER_TEXT.test(value));
        case 'string':
            return (
                schema.pattern === undefined ||
                (isPrimitive(value) && compilePattern(schema.pattern).test(String(value)))
            );
        case 'null':
            return value === null;
        default:
            return true;
    }
}

/**
 * The tool with its `execute` refusing, before the operation runs, a top-level argument that does not satisfy its input
 * schema (see {@link satisfies}). Harnesses that skip JSON Schema validation (a CLI, a bare MCP server) would otherwise
 * hand such a value to an endpoint method that puts it into a request path, where for example a `/` adds path segments.
 */
function enforceInputSchemas(tool: MakeTool): MakeTool {
    const properties = Object.entries(tool.inputSchema.properties ?? {});
    for (const [, schema] of properties) if (schema.pattern !== undefined) compilePattern(schema.pattern);

    return {
        ...tool,
        execute: async (make, args) => {
            for (const [key, schema] of properties) {
                const value = args?.[key];
                if (value === undefined || value === null) continue;
                if (!satisfies(schema, value)) {
                    throw new TypeError(`\`${key}\` of ${tool.name} does not match its input schema`);
                }
            }
            return await tool.execute(make, args);
        },
    };
}

/**
 * Aggregated list of every tool definition exposed by the Make SDK.
 *
 * Consumed by the MCP server (via `./mcp`), the Make CLI, and any other harness
 * that wants a uniform view of SDK operations.
 */
export const MakeTools = (
    [
        // SDK Tools
        ...SDKAppsTools,
        ...SDKConnectionsTools,
        ...SDKFunctionsTools,
        ...SDKModulesTools,
        ...SDKRPCsTools,
        ...SDKWebhooksTools,
        ...SDKEndpointsTools,

        // Core Endpoint Tools
        ...ScenariosTools,
        ...ExecutionsTools,
        ...IncompleteExecutionsTools,
        ...FoldersTools,
        ...ScenarioLabelsTools,
        ...FunctionsTools,
        ...FunctionsV2Tools,
        ...HooksTools,
        ...HookIncomingsTools,
        ...DevicesTools,
        ...DataStructuresTools,
        ...ConnectionsTools,
        ...KeysTools,
        ...LockedEntitiesTools,
        ...CredentialRequestsTools,
        ...DataStoresTools,
        ...DataStoreRecordsTools,
        ...TeamsTools,
        ...OrganizationsTools,
        ...UsersTools,
        ...OnPremAgentsTools,
        ...ConnectedSystemsTools,
        ...EnumsTools,
        ...PublicTemplatesTools,
        ...TemplatesTools,
        ...PrivateSpacesTools,
        ...CustomPropertyStructuresTools,
        ...CustomPropertyStructureItemsTools,
        ...ScenarioCustomPropertiesTools,
        ...RolesTools,
        ...CustomRolesTools,
        ...AuditLogsTools,
        ...EventSubscriptionsTools,
        ...EventSubscriptionDeliveriesTools,
    ] as MakeTool[]
).map(enforceInputSchemas);
