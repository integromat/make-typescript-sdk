import type { Make } from '../make.js';
import type { JSONValue } from '../types.js';
import type { MakeTool } from '../tools.js';

/**
 * An identifier of an undocumented format, kept to one path segment: no `/`, `\`, `?`, `#`, `%` or control characters,
 * no leading or trailing spaces, and not `.` or `..` (while still permitting `...` and internal spaces). Runs in linear time.
 */
const SAFE_SEGMENT = String.raw`(?:[^./\\?#%\x00-\x20\x7f][^/\\?#%\x00-\x20\x7f]*|\.[^./\\?#%\x00-\x20\x7f][^/\\?#%\x00-\x20\x7f]*|\.\.[^/\\?#%\x00-\x20\x7f]+|\.{1,2}\x20+[^/\\?#%\x00-\x20\x7f]+)(?:\x20+[^/\\?#%\x00-\x20\x7f]+)*`;

/** A record key: one or more `/`-separated safe segments, see {@link SAFE_SEGMENT}. The Make API routes it as `:key(\S+)`. */
const DATA_STORE_KEY_PATTERN = `^${SAFE_SEGMENT}(?:/${SAFE_SEGMENT})*$`;

export const tools: MakeTool[] = [
    {
        name: 'data-store-records_list',
        title: 'List data store records',
        description: 'List all records in a data store.',
        category: 'data-store-records',
        scope: 'datastores:read',
        scopeId: 'dataStoreId',
        identifier: 'dataStoreId',
        annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                dataStoreId: { type: 'number', description: 'The data store ID to list records from' },
                limit: { type: 'number', description: 'Maximum number of records to return' },
            },
            required: ['dataStoreId'],
        },
        examples: [{ dataStoreId: 137 }, { dataStoreId: 137, limit: 10 }],
        execute: async (make: Make, args: { dataStoreId: number; limit?: number }) => {
            return await make.dataStores.records.list(args.dataStoreId, { pg: { limit: args.limit } });
        },
    },
    {
        name: 'data-store-records_create',
        title: 'Create data store record',
        description: 'Create a new record in a data store.',
        category: 'data-store-records',
        scope: 'datastores:write',
        scopeId: 'dataStoreId',
        identifier: 'dataStoreId',
        annotations: {
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                dataStoreId: { type: 'number', description: 'The data store ID to create the record in' },
                key: { type: 'string', description: 'Unique key for the record (optional)' },
                data: { type: 'object', description: 'Record data' },
            },
            required: ['dataStoreId', 'data'],
        },
        examples: [
            {
                dataStoreId: 137,
                data: { name: 'John Doe', email: 'john.doe@example.com', status: 'active' },
            },
        ],
        execute: async (make: Make, args: { dataStoreId: number; data: Record<string, JSONValue>; key?: string }) => {
            if (args.key) {
                return await make.dataStores.records.create(args.dataStoreId, args.key, args.data);
            } else {
                return await make.dataStores.records.create(args.dataStoreId, args.data);
            }
        },
    },
    {
        name: 'data-store-records_update',
        title: 'Update data store record',
        description: 'Update an existing record in a data store.',
        category: 'data-store-records',
        scope: 'datastores:write',
        scopeId: 'dataStoreId',
        identifier: 'dataStoreId',
        resourceId: 'key',
        annotations: {
            readOnlyHint: false,
            destructiveHint: true,
            idempotentHint: true,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                dataStoreId: { type: 'number', description: 'The data store ID containing the record' },
                key: {
                    type: 'string',
                    pattern: DATA_STORE_KEY_PATTERN,
                    description: 'Unique key of the record to update',
                },
                data: { type: 'object', description: 'Updated record data' },
            },
            required: ['dataStoreId', 'key', 'data'],
        },
        examples: [{ dataStoreId: 137, key: 'ecc4819b2260', data: { status: 'inactive' } }],
        execute: async (make: Make, args: { dataStoreId: number; key: string; data: Record<string, JSONValue> }) => {
            return await make.dataStores.records.update(args.dataStoreId, args.key, args.data);
        },
    },
    {
        name: 'data-store-records_replace',
        title: 'Replace data store record',
        description: "Replace an existing record in a data store or create if it doesn't exist.",
        category: 'data-store-records',
        scope: 'datastores:write',
        scopeId: 'dataStoreId',
        identifier: 'dataStoreId',
        resourceId: 'key',
        annotations: {
            readOnlyHint: false,
            destructiveHint: true,
            idempotentHint: true,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                dataStoreId: { type: 'number', description: 'The data store ID containing the record' },
                key: {
                    type: 'string',
                    pattern: DATA_STORE_KEY_PATTERN,
                    description: 'Unique key of the record to replace',
                },
                data: { type: 'object', description: 'New record data' },
            },
            required: ['dataStoreId', 'key', 'data'],
        },
        examples: [
            {
                dataStoreId: 137,
                key: 'ecc4819b2260',
                data: { name: 'Jane Doe', email: 'jane.doe@example.com', status: 'active' },
            },
        ],
        execute: async (make: Make, args: { dataStoreId: number; key: string; data: Record<string, JSONValue> }) => {
            return await make.dataStores.records.replace(args.dataStoreId, args.key, args.data);
        },
    },
    {
        name: 'data-store-records_delete',
        title: 'Delete data store records',
        description: 'Delete specific records from a data store by keys.',
        category: 'data-store-records',
        scope: 'datastores:write',
        scopeId: 'dataStoreId',
        identifier: 'dataStoreId',
        annotations: {
            readOnlyHint: false,
            destructiveHint: true,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                dataStoreId: { type: 'number', description: 'The data store ID to delete records from' },
                keys: { type: 'array', items: { type: 'string' }, description: 'Array of record keys to delete' },
            },
            required: ['dataStoreId', 'keys'],
        },
        examples: [{ dataStoreId: 137, keys: ['ecc4819b2260', '8f7162828bc0'] }],
        execute: async (make: Make, args: { dataStoreId: number; keys: string[] }) => {
            await make.dataStores.records.delete(args.dataStoreId, args.keys);
            return `Records have been deleted.`;
        },
    },
];
