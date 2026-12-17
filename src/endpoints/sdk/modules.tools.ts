import type { Make } from '../../make.js';
import type { MakeTool } from '../../tools.js';

/** The Make API's `:app`, `:connection` and `:webhook` route parameters of the SDK app routes. */
const APP_NAME_PATTERN = '^[a-z][0-9a-z-]+[0-9a-z]$';

/** The Make API's `:module`, `:rpc`, `:function` and `:endpoint` route parameters of the SDK app routes. */
const COMPONENT_NAME_PATTERN = '^[a-zA-Z][0-9a-zA-Z]+[0-9a-zA-Z]$';

export const tools: MakeTool[] = [
    {
        name: 'sdk-modules_list',
        title: 'List SDK modules',
        description: 'List modules for the app with optional filtering.',
        category: 'sdk-modules',
        scope: 'sdk-apps:read',
        scopeId: undefined,
        identifier: undefined,
        annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                appName: { type: 'string', pattern: APP_NAME_PATTERN, description: 'The name of the app' },
                appVersion: { type: 'number', description: 'The version of the app' },
            },
            required: ['appName', 'appVersion'],
        },
        examples: [{ appName: 'my-app', appVersion: 1 }],
        execute: async (make: Make, args: { appName: string; appVersion: number }) => {
            return await make.sdk.modules.list(args.appName, args.appVersion);
        },
    },
    {
        name: 'sdk-modules_get',
        title: 'Get SDK module',
        description: 'Get a single module by name.',
        category: 'sdk-modules',
        scope: 'sdk-apps:read',
        scopeId: undefined,
        identifier: undefined,
        annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                appName: { type: 'string', pattern: APP_NAME_PATTERN, description: 'The name of the app' },
                appVersion: { type: 'number', description: 'The version of the app' },
                moduleName: { type: 'string', pattern: COMPONENT_NAME_PATTERN, description: 'The name of the module' },
            },
            required: ['appName', 'appVersion', 'moduleName'],
        },
        examples: [{ appName: 'my-app', appVersion: 1, moduleName: 'listItems' }],
        execute: async (make: Make, args: { appName: string; appVersion: number; moduleName: string }) => {
            return await make.sdk.modules.get(args.appName, args.appVersion, args.moduleName);
        },
    },
    {
        name: 'sdk-modules_create',
        title: 'Create SDK module',
        description: 'Create a new module.',
        category: 'sdk-modules',
        scope: 'sdk-apps:write',
        scopeId: undefined,
        identifier: undefined,
        annotations: {
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                appName: { type: 'string', pattern: APP_NAME_PATTERN, description: 'The name of the app' },
                appVersion: { type: 'number', description: 'The version of the app' },
                name: { type: 'string', description: 'The name of the module' },
                typeId: { type: 'number', description: 'The type ID of the module' },
                label: { type: 'string', description: 'The label of the module visible in the scenario builder' },
                description: { type: 'string', description: 'The description of the module' },
                moduleInitMode: {
                    type: 'string',
                    enum: ['blank', 'example', 'module'],
                    description: 'Module initialization mode',
                },
            },
            required: ['appName', 'appVersion', 'name', 'typeId', 'label', 'description'],
        },
        examples: [
            {
                appName: 'my-app',
                appVersion: 1,
                name: 'listItems',
                typeId: 4,
                label: 'List Items',
                description: 'Returns a list of items from the API.',
            },
        ],
        execute: async (
            make: Make,
            args: {
                appName: string;
                appVersion: number;
                name: string;
                typeId: number;
                label: string;
                description: string;
                moduleInitMode?: 'blank' | 'example' | 'module';
            },
        ) => {
            const { appName, appVersion, ...body } = args;
            return await make.sdk.modules.create(appName, appVersion, body);
        },
    },
    {
        name: 'sdk-modules_update',
        title: 'Update SDK module',
        description: 'Update an existing module.',
        category: 'sdk-modules',
        scope: 'sdk-apps:write',
        scopeId: undefined,
        identifier: undefined,
        annotations: {
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                appName: { type: 'string', pattern: APP_NAME_PATTERN, description: 'The name of the app' },
                appVersion: { type: 'number', description: 'The version of the app' },
                moduleName: { type: 'string', pattern: COMPONENT_NAME_PATTERN, description: 'The name of the module' },
                label: { type: 'string', description: 'The label of the module visible in the scenario builder' },
                description: { type: 'string', description: 'The description of the module' },
                connection: { type: 'string', description: 'Connection name' },
            },
            required: ['appName', 'appVersion', 'moduleName'],
        },
        examples: [{ appName: 'my-app', appVersion: 1, moduleName: 'listItems', label: 'List Items (Updated)' }],
        execute: async (
            make: Make,
            args: {
                appName: string;
                appVersion: number;
                moduleName: string;
                label?: string;
                description?: string;
                connection?: string;
            },
        ) => {
            const { appName, appVersion, moduleName, ...body } = args;
            return await make.sdk.modules.update(appName, appVersion, moduleName, body);
        },
    },
    {
        name: 'sdk-modules_delete',
        title: 'Delete SDK module',
        description: 'Delete a module.',
        category: 'sdk-modules',
        scope: 'sdk-apps:write',
        scopeId: undefined,
        identifier: undefined,
        annotations: {
            readOnlyHint: false,
            destructiveHint: true,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                appName: { type: 'string', pattern: APP_NAME_PATTERN, description: 'The name of the app' },
                appVersion: { type: 'number', description: 'The version of the app' },
                moduleName: { type: 'string', pattern: COMPONENT_NAME_PATTERN, description: 'The name of the module' },
            },
            required: ['appName', 'appVersion', 'moduleName'],
        },
        examples: [{ appName: 'my-app', appVersion: 1, moduleName: 'listItems' }],
        execute: async (make: Make, args: { appName: string; appVersion: number; moduleName: string }) => {
            await make.sdk.modules.delete(args.appName, args.appVersion, args.moduleName);
            return `Module has been deleted.`;
        },
    },
    {
        name: 'sdk-modules_get-section',
        title: 'Get SDK module section',
        description: 'Get a specific section of a module.',
        category: 'sdk-modules',
        scope: 'sdk-apps:read',
        scopeId: undefined,
        identifier: undefined,
        annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                appName: { type: 'string', pattern: APP_NAME_PATTERN, description: 'The name of the app' },
                appVersion: { type: 'number', description: 'The version of the app' },
                moduleName: { type: 'string', pattern: COMPONENT_NAME_PATTERN, description: 'The name of the module' },
                section: {
                    type: 'string',
                    enum: ['api', 'epoch', 'parameters', 'expect', 'interface', 'samples', 'scope'],
                    description: 'The section to get',
                },
            },
            required: ['appName', 'appVersion', 'moduleName', 'section'],
        },
        examples: [{ appName: 'my-app', appVersion: 1, moduleName: 'listItems', section: 'api' }],
        execute: async (
            make: Make,
            args: {
                appName: string;
                appVersion: number;
                moduleName: string;
                section: 'api' | 'epoch' | 'parameters' | 'expect' | 'interface' | 'samples' | 'scope';
            },
        ) => {
            return await make.sdk.modules.getSection(args.appName, args.appVersion, args.moduleName, args.section);
        },
    },
    {
        name: 'sdk-modules_set-public',
        title: 'Set SDK module public',
        description: 'Mark an SDK app module as public.',
        category: 'sdk-modules',
        scope: 'sdk-apps:write',
        scopeId: undefined,
        identifier: undefined,
        annotations: {
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                appName: { type: 'string', pattern: APP_NAME_PATTERN, description: 'The name of the app' },
                appVersion: { type: 'number', description: 'The version of the app' },
                moduleName: { type: 'string', pattern: COMPONENT_NAME_PATTERN, description: 'The name of the module' },
            },
            required: ['appName', 'appVersion', 'moduleName'],
        },
        examples: [{ appName: 'my-app', appVersion: 1, moduleName: 'listItems' }],
        execute: async (make: Make, args: { appName: string; appVersion: number; moduleName: string }) => {
            await make.sdk.modules.makePublic(args.appName, args.appVersion, args.moduleName);
            return `Module has been made public.`;
        },
    },
    {
        name: 'sdk-modules_set-private',
        title: 'Set SDK module private',
        description: 'Mark an SDK app module as private.',
        category: 'sdk-modules',
        scope: 'sdk-apps:write',
        scopeId: undefined,
        identifier: undefined,
        annotations: {
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                appName: { type: 'string', pattern: APP_NAME_PATTERN, description: 'The name of the app' },
                appVersion: { type: 'number', description: 'The version of the app' },
                moduleName: { type: 'string', pattern: COMPONENT_NAME_PATTERN, description: 'The name of the module' },
            },
            required: ['appName', 'appVersion', 'moduleName'],
        },
        examples: [{ appName: 'my-app', appVersion: 1, moduleName: 'listItems' }],
        execute: async (make: Make, args: { appName: string; appVersion: number; moduleName: string }) => {
            await make.sdk.modules.makePrivate(args.appName, args.appVersion, args.moduleName);
            return `Module has been made private.`;
        },
    },
    {
        name: 'sdk-modules_set-section',
        title: 'Set SDK module section',
        description: 'Set/update a specific section of a module.',
        category: 'sdk-modules',
        scope: 'sdk-apps:write',
        scopeId: undefined,
        identifier: undefined,
        annotations: {
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                appName: { type: 'string', pattern: APP_NAME_PATTERN, description: 'The name of the app' },
                appVersion: { type: 'number', description: 'The version of the app' },
                moduleName: { type: 'string', pattern: COMPONENT_NAME_PATTERN, description: 'The name of the module' },
                section: {
                    type: 'string',
                    enum: ['api', 'epoch', 'parameters', 'expect', 'interface', 'samples', 'scope'],
                    description: 'The section to set',
                },
                body: { type: 'string', description: 'The section data to set in JSONC format' },
            },
            required: ['appName', 'appVersion', 'moduleName', 'section', 'body'],
        },
        examples: [
            {
                appName: 'my-app',
                appVersion: 1,
                moduleName: 'listItems',
                section: 'api',
                body: '{"url": "/items", "method": "GET"}',
            },
        ],
        execute: async (
            make: Make,
            args: {
                appName: string;
                appVersion: number;
                moduleName: string;
                section: 'api' | 'epoch' | 'parameters' | 'expect' | 'interface' | 'samples' | 'scope';
                body: string;
            },
        ) => {
            await make.sdk.modules.setSection(args.appName, args.appVersion, args.moduleName, args.section, args.body);
            return `Section '${args.section}' has been set.`;
        },
    },
];
