import { describe, expect, it } from '@jest/globals';
import { Make } from '../src/make.js';
import { MakeTools, type JSONSchema, type MakeTool } from '../src/tools.js';

/** Stands in for one input at a time; safe for the request path guard, so it reaches the path if the input does. */
const MARKER = 'zzmarkerzz';

/** Just the header of a 512x512 PNG: enough for `sdk-apps_set-icon` to send its request. */
const PNG_512_HEADER = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49, 0x48, 0x44, 0x52, 0, 0, 2, 0, 0, 0, 2, 0,
]).toString('base64');

/** Arguments a tool's first example lacks to get as far as its request. */
const ARGUMENT_OVERRIDES: Record<string, Record<string, unknown>> = {
    'sdk-apps_set-icon': { dataBase64: PNG_512_HEADER },
};

/** Records the path of every request and answers it with an empty object. */
class RecordingMake extends Make {
    readonly paths: string[] = [];

    protected override async handleRequest(url: string): Promise<Response> {
        this.paths.push(new URL(url).pathname);
        return new Response('{}', { headers: { 'content-type': 'application/json' } });
    }
}

function placeholder(schema: JSONSchema): unknown {
    if (schema.enum) return schema.enum[0];
    if (schema.const !== undefined) return schema.const;
    switch (schema.type) {
        case 'string':
            return 'x';
        case 'number':
        case 'integer':
            return 1;
        case 'boolean':
            return true;
        case 'array':
            return [];
        case 'object':
            return {};
    }
    const option = schema.anyOf?.[0] ?? schema.oneOf?.[0];
    return option ? placeholder(option) : 'x';
}

function baseArguments(tool: MakeTool): Record<string, unknown> {
    const properties = tool.inputSchema.properties ?? {};
    const required = tool.inputSchema.required ?? [];
    return {
        ...Object.fromEntries(required.map(key => [key, placeholder(properties[key] ?? {})])),
        ...tool.examples?.[0],
        ...ARGUMENT_OVERRIDES[tool.name],
    };
}

const isUnconstrainedString = (schema: JSONSchema) =>
    schema.type === 'string' && schema.pattern === undefined && schema.enum === undefined && schema.const === undefined;

const SAFE_SEGMENT = String.raw`(?:[^./\\?#%\x00-\x20\x7f][^/\\?#%\x00-\x20\x7f]*|\.[^./\\?#%\x00-\x20\x7f][^/\\?#%\x00-\x20\x7f]*|\.\.[^/\\?#%\x00-\x20\x7f]+|\.{1,2}\x20+[^/\\?#%\x00-\x20\x7f]+)(?:\x20+[^/\\?#%\x00-\x20\x7f]+)*`;
const UUID = '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
const UUID_DASHES_OPTIONAL = '^[0-9a-fA-F]{8}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{12}$';
const TEMPLATE_URL = String.raw`^[0-9][^/\\?#%\x00-\x20\x7f]*$`;

/**
 * Pinned patterns for the non-SDK tool path inputs that make-mcp-server-host originally constrained in #749
 * (before dropping its duplicate `PATH_INPUT_PATTERNS` table on 1.22.0). Keep these exact so no future change
 * weakens a path-input pattern silently.
 */
const PINNED_PATH_PATTERNS: Record<string, Record<string, string>> = {
    'executions_list-for-incomp-exec': { incompleteExecutionId: UUID_DASHES_OPTIONAL },
    'executions_get-for-incomp-exec': {
        incompleteExecutionId: UUID_DASHES_OPTIONAL,
        executionId: UUID_DASHES_OPTIONAL,
    },
    'executions_search-io-data-in-execution': { executionId: '^[0-9a-f]{32}$' },
    'incomplete-executions_get': { incompleteExecutionId: UUID_DASHES_OPTIONAL },
    'public-templates_get': { templateUrl: TEMPLATE_URL },
    'public-templates_get-blueprint': { templateUrl: TEMPLATE_URL },
    'credential-requests_get': { requestId: `^${SAFE_SEGMENT}$` },
    'credential-requests_delete': { requestId: `^${SAFE_SEGMENT}$` },
    'credential-requests_credential-decline': { credentialId: `^${SAFE_SEGMENT}$` },
    'credential-requests_credential-delete': { credentialId: `^${SAFE_SEGMENT}$` },
    'credential-requests_list-app-modules-with-creds': { appName: '^(?:app#)?[a-z][0-9a-z-]+[0-9a-z]$' },
    'data-store-records_update': { key: `^${SAFE_SEGMENT}(?:/${SAFE_SEGMENT})*$` },
    'data-store-records_replace': { key: `^${SAFE_SEGMENT}(?:/${SAFE_SEGMENT})*$` },
    'on-prem-agent_get': { agentId: UUID },
    'on-prem-agent_update': { agentId: UUID },
    'on-prem-agent_delete': { agentId: UUID },
    'on-prem-agent_get-app-config': { agentId: UUID, appName: '^[a-z][0-9a-z-]+[0-9a-z]$' },
    'connected-system_get': { connectedSystemId: UUID },
    'connected-system_update': { connectedSystemId: UUID },
    'connected-system_delete': { connectedSystemId: UUID },
    'audit-logs_get': { uuid: UUID_DASHES_OPTIONAL },
};

/** Data store keys are `/`-separated paths by design: the Make API routes the key as `:key(\S+)`. */
const MAY_CONTAIN_SLASHES = new Set(['data-store-records_update.key', 'data-store-records_replace.key']);

describe('Tool inputs that end up in a request path', () => {
    // An unconstrained string there lets `/`, `?`, `#` or dot-segments move the request to another route.
    it('constrain every string input that reaches a request path with a pattern', async () => {
        const unconstrained: string[] = [];
        const unprobed: string[] = [];

        const pathsSentBy = async (tool: MakeTool, args: Record<string, unknown>) => {
            const make = new RecordingMake('api-key', 'make.local');
            await tool.execute(make, args as never).catch(() => undefined);
            return make.paths;
        };

        for (const tool of MakeTools) {
            const inputs = Object.entries(tool.inputSchema.properties ?? {}).filter(([, schema]) =>
                isUnconstrainedString(schema),
            );
            if (inputs.length === 0) continue;

            // Without a request for valid arguments, no input of the tool can be seen reaching a path.
            if ((await pathsSentBy(tool, baseArguments(tool))).length === 0) {
                unprobed.push(tool.name);
                continue;
            }
            for (const [key] of inputs) {
                const paths = await pathsSentBy(tool, { ...baseArguments(tool), [key]: MARKER });
                if (paths.some(path => path.includes(MARKER))) unconstrained.push(`${tool.name}.${key}`);
            }
        }

        expect(unconstrained).toStrictEqual([]);
        // A tool that sends no request for its first example cannot be probed: complete it in ARGUMENT_OVERRIDES.
        expect(unprobed).toStrictEqual([]);
    });

    // Numbers, enums and unions reach request paths too: a harness that does not coerce or validate them (a CLI) would
    // otherwise pass `3/filters` as an organization ID, or `access` as an app section.
    it('let no value outside its input schema into a request path, whatever the input type', async () => {
        const leaks: string[] = [];
        const constrainsSegment = (schema: JSONSchema) =>
            schema.enum !== undefined ||
            schema.const !== undefined ||
            schema.anyOf !== undefined ||
            schema.oneOf !== undefined ||
            schema.type === 'number' ||
            schema.type === 'integer';

        for (const tool of MakeTools) {
            for (const [key, schema] of Object.entries(tool.inputSchema.properties ?? {})) {
                if (schema.type === 'object' || schema.type === 'array' || schema.type === 'boolean') continue;
                const hostile = [
                    ...(MAY_CONTAIN_SLASHES.has(`${tool.name}.${key}`) ? [] : ['zz/marker']),
                    ...(constrainsSegment(schema) ? ['zzmarkerzz'] : []),
                ];
                for (const value of hostile) {
                    const make = new RecordingMake('api-key', 'make.local');
                    await tool.execute(make, { ...baseArguments(tool), [key]: value } as never).catch(() => undefined);
                    if (make.paths.some(path => path.includes('zz'))) leaks.push(`${tool.name}.${key} <- ${value}`);
                }
            }
        }

        expect(leaks).toStrictEqual([]);
    });

    it('accept every tool example in execute', async () => {
        const refused: string[] = [];

        for (const tool of MakeTools) {
            for (const example of tool.examples ?? []) {
                const make = new RecordingMake('api-key', 'make.local');
                const error = await tool.execute(make, { ...example, ...ARGUMENT_OVERRIDES[tool.name] } as never).then(
                    () => undefined,
                    (reason: unknown) => reason,
                );
                if (error instanceof TypeError && error.message.includes('does not match its input schema')) {
                    refused.push(`${tool.name}: ${error.message}`);
                }
            }
        }

        expect(refused).toStrictEqual([]);
    });

    it('keep every tool example within the declared patterns', () => {
        const mismatches: string[] = [];

        for (const tool of MakeTools) {
            for (const example of tool.examples ?? []) {
                for (const [key, value] of Object.entries(example)) {
                    const pattern = tool.inputSchema.properties?.[key]?.pattern;
                    if (pattern !== undefined && typeof value === 'string' && !new RegExp(pattern, 'u').test(value)) {
                        mismatches.push(`${tool.name}.${key}: ${value}`);
                    }
                }
            }
        }

        expect(mismatches).toStrictEqual([]);
    });

    it('keeps the pinned path-input patterns intact', () => {
        for (const [toolName, patterns] of Object.entries(PINNED_PATH_PATTERNS)) {
            const properties = MakeTools.find(tool => tool.name === toolName)?.inputSchema.properties;
            for (const [key, pattern] of Object.entries(patterns)) {
                expect({ input: `${toolName}.${key}`, pattern: properties?.[key]?.pattern }).toStrictEqual({
                    input: `${toolName}.${key}`,
                    pattern,
                });
            }
        }
    });

    it('declare only patterns that keep a value to its path segment', () => {
        const weak: string[] = [];

        for (const tool of MakeTools) {
            for (const [key, schema] of Object.entries(tool.inputSchema.properties ?? {})) {
                if (schema.pattern === undefined) continue;
                const pattern = new RegExp(schema.pattern, 'u');
                const input = `${tool.name}.${key}`;
                const hostile = ['.', '..', '%2e%2e', 'a?b', 'a#b', 'a\\b', 'a\tb', ' a', 'a '];
                if (!MAY_CONTAIN_SLASHES.has(input)) hostile.push('a/b');
                for (const value of hostile)
                    if (pattern.test(value)) weak.push(`${input} accepts ${JSON.stringify(value)}`);
            }
        }

        expect(weak).toStrictEqual([]);
    });

    it.each([
        ['credential-requests_get', { requestId: '../../users/lookup-by-ids' }],
        ['data-store-records_replace', { dataStoreId: 1, key: 'a/../../../users/lookup-by-ids', data: {} }],
        ['public-templates_get', { templateUrl: '1?organizationId=2&x=' }],
        ['sdk-apps_get', { name: 'any-app/1/access', version: 1 }],
        ['sdk-modules_get', { appName: 'my-app', appVersion: 1, moduleName: 'x/y' }],
        ['audit-logs_list', { organizationId: '3/filters' }],
        ['functions_v2_get', { functionId: '42/versions' }],
        ['credential-requests_list-app-modules-with-creds', { appName: 'slack', appVersion: '1/injected' }],
        ['sdk-apps_get-section', { name: 'my-app', version: 1, section: 'access' }],
        ['credential-requests_get', { requestId: ['cr_AbC-123'] }],
        ['credential-requests_get', { requestId: null }],
        ['credential-requests_get', { requestId: true }],
        ['credential-requests_get', { requestId: 123 }],
        ['audit-logs_get', { organizationId: null, uuid: 'c37c7292-35cd-4dc4-9113-21b23beaea7d' }],
        ['public-templates_get', { templateUrl: null }],
        ['sdk-apps_get-section', { name: 'my-app', version: 1, section: ['base'] }],
        ['credential-requests_list-app-modules-with-creds', { appName: 'slack', appVersion: ['latest'] }],
        ['audit-logs_list', { organizationId: Number.NaN }],
        ['audit-logs_list', { organizationId: Number.POSITIVE_INFINITY }],
    ])('%s refuses %j before sending any request, even without schema validation', async (toolName, args) => {
        const tool = MakeTools.find(entry => entry.name === toolName);
        const make = new RecordingMake('api-key', 'make.local');

        await expect(tool?.execute(make, args as never)).rejects.toThrow(/does not match its input schema/);
        expect(make.paths).toStrictEqual([]);
    });

    it.each([
        ['sdk-apps_get', { name: 'my-app', version: 1 }, '/api/v2/sdk/apps/my-app/1'],
        [
            'data-store-records_replace',
            { dataStoreId: 1, key: 'folder/file.txt', data: {} },
            '/api/v2/data-stores/1/data/folder/file.txt',
        ],
        [
            'credential-requests_get',
            { requestId: 'cr_AbC-123' },
            '/api/v2/credential-requests/requests/cr_AbC-123/detail',
        ],
        // A CLI passes `integer` and `oneOf` arguments on as text.
        ['functions_v2_get', { functionId: '42' }, '/api/v2/functions/v2/42'],
        [
            'credential-requests_list-app-modules-with-creds',
            { appName: 'slack', appVersion: 'latest' },
            '/api/v2/credential-requests/apps/slack/latest/modules-with-credentials',
        ],
        [
            'credential-requests_list-app-modules-with-creds',
            { appName: 'app#my-app', appVersion: 'latest' },
            '/api/v2/credential-requests/apps/app%23my-app/latest/modules-with-credentials',
        ],
        ['audit-logs_get-filters', { organizationId: 3 }, '/api/v2/audit-logs/v2/organization/3/filters'],
        // Explicit `null` still passes for nullable union inputs (oneOf / anyOf with `{ type: 'null' }`).
        ['private-spaces_update', { privateSpaceId: 7, operationsLimit: null }, '/api/v2/private-spaces/7'],
        ['functions_v2_update', { functionId: 42, description: null, etag: '"1"' }, '/api/v2/functions/v2/42'],
    ])('%s still sends %j', async (toolName, args, path) => {
        const tool = MakeTools.find(entry => entry.name === toolName);
        const make = new RecordingMake('api-key', 'make.local');

        await tool?.execute(make, args).catch(() => undefined);
        expect(make.paths).toStrictEqual([path]);
    });
});
