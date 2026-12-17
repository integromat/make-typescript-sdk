import type { Make } from '../make.js';
import type { MakeTool } from '../tools.js';

/** A UUID with or without its dashes, so 32 hex digits pass too. */
const UUID_DASHES_OPTIONAL_PATTERN =
    '^[0-9a-fA-F]{8}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{12}$';

export const tools: MakeTool[] = [
    {
        name: 'incomplete-executions_list',
        title: 'List incomplete executions',
        description: 'List all incomplete executions.',
        category: 'incomplete-executions',
        scope: 'dlqs:read',
        scopeId: 'scenarioId',
        identifier: 'scenarioId',
        annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                scenarioId: { type: 'number', description: 'The scenario ID to list incomplete executions for' },
            },
            required: ['scenarioId'],
        },
        examples: [{ scenarioId: 925 }],
        execute: async (make: Make, args: { scenarioId: number }) => {
            return await make.incompleteExecutions.list(args.scenarioId);
        },
    },
    {
        name: 'incomplete-executions_get',
        title: 'Get incomplete execution',
        description: 'Get details of a specific incomplete execution.',
        category: 'incomplete-executions',
        scope: 'dlqs:read',
        scopeId: 'incompleteExecutionId',
        identifier: 'incompleteExecutionId',
        resourceId: 'incompleteExecutionId',
        annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            openWorldHint: false,
        },
        inputSchema: {
            type: 'object',
            properties: {
                incompleteExecutionId: {
                    type: 'string',
                    pattern: UUID_DASHES_OPTIONAL_PATTERN,
                    description: 'The incomplete execution ID to retrieve',
                },
            },
            required: ['incompleteExecutionId'],
        },
        examples: [{ incompleteExecutionId: 'a07e16f2ad134bf49cf83a00aa95c0a5' }],
        execute: async (make: Make, args: { incompleteExecutionId: string }) => {
            return await make.incompleteExecutions.get(args.incompleteExecutionId);
        },
    },
];
