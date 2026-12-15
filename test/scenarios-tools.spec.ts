import { describe, expect, it } from '@jest/globals';
import { Make } from '../src/make.js';
import { MakeTools } from '../src/tools.js';
import { mockFetch } from './test.utils.js';

import * as scenariosMock from './mocks/scenarios/list.json';
import * as validateBlueprintMock from './mocks/scenarios/validate-blueprint.json';

const MAKE_API_KEY = 'api-key';
const MAKE_ZONE = 'make.local';
const TEAM_ID = 18;

function getTool(name: string) {
    const tool = MakeTools.find(entry => entry.name === name);
    if (!tool) {
        throw new Error(`Missing MCP tool: ${name}`);
    }
    return tool;
}

describe('MCP tools: scenarios', () => {
    const make = new Make(MAKE_API_KEY, MAKE_ZONE);

    it('Should execute scenarios_list without filters (unchanged default request)', async () => {
        mockFetch(`GET https://make.local/api/v2/scenarios?teamId=${TEAM_ID}&cols%5B%5D=*`, scenariosMock);

        const tool = getTool('scenarios_list');
        const result = await tool.execute(make, { teamId: TEAM_ID });

        expect(result).toStrictEqual(scenariosMock.scenarios);
    });

    it('Should execute scenarios_list with folder and label filters', async () => {
        mockFetch(
            `GET https://make.local/api/v2/scenarios?teamId=${TEAM_ID}&folderId=123&includeSubfolders=true&labelIds%5B%5D=7&labelIds%5B%5D=9&cols%5B%5D=*`,
            scenariosMock,
        );

        const tool = getTool('scenarios_list');
        const result = await tool.execute(make, {
            teamId: TEAM_ID,
            folderId: 123,
            includeSubfolders: true,
            labelIds: [7, 9],
        });

        expect(result).toStrictEqual(scenariosMock.scenarios);
    });

    it('Should declare the scenarios_list filter parameters as optional', () => {
        const tool = getTool('scenarios_list');

        expect(tool.inputSchema.required).toStrictEqual(['teamId']);
        expect(Object.keys(tool.inputSchema.properties ?? {})).toStrictEqual([
            'teamId',
            'folderId',
            'includeSubfolders',
            'labelIds',
        ]);
        expect(tool.inputSchema.properties?.labelIds?.items?.type).toBe('number');
    });

    it('Should execute scenarios_validate-blueprint against the public validate route', async () => {
        const blueprint = { flow: [{ id: 7, module: 'http:ActionSendData' }] };
        mockFetch(
            'POST https://make.local/api/v2/scenarios/v1/scenarios/18/blueprint/validate',
            validateBlueprintMock,
            req => {
                expect(req.body).toStrictEqual({ blueprint });
            },
        );

        const tool = getTool('scenarios_validate-blueprint');
        const result = await tool.execute(make, { scenarioId: 18, blueprint });

        expect(result).toStrictEqual(validateBlueprintMock);
    });

    it('Should execute scenarios_validate-new-blueprint for a team', async () => {
        const blueprint = { flow: [] };
        mockFetch(
            'POST https://make.local/api/v2/scenarios/v1/scenarios/teams/5/blueprint/validate',
            validateBlueprintMock,
            req => {
                expect(req.body).toStrictEqual({ blueprint });
            },
        );

        const tool = getTool('scenarios_validate-new-blueprint');
        const result = await tool.execute(make, { teamId: 5, blueprint });

        expect(result).toStrictEqual(validateBlueprintMock);
    });

    it('Should declare the blueprint validation tools as read-only and scenarios:write scoped', () => {
        for (const name of ['scenarios_validate-blueprint', 'scenarios_validate-new-blueprint']) {
            const tool = getTool(name);
            expect(tool.scope).toBe('scenarios:write');
            expect(tool.annotations?.readOnlyHint).toBe(true);
        }
        expect(getTool('scenarios_validate-blueprint').inputSchema.required).toStrictEqual(['scenarioId']);
        expect(getTool('scenarios_validate-new-blueprint').inputSchema.required).toStrictEqual(['teamId', 'blueprint']);
    });
});
