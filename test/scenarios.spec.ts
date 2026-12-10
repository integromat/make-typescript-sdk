import { describe, expect, it } from '@jest/globals';
import { Make } from '../src/make.js';
import { mockFetch } from './test.utils.js';

import * as scenariosMock from './mocks/scenarios/list.json';
import * as scenarioInterfaceMock from './mocks/scenarios/interface.json';
import * as scenarioUpdateInterfaceMock from './mocks/scenarios/update-interface.json';
import * as scenarioRunMock from './mocks/scenarios/run.json';
import * as scenarioReplayMock from './mocks/scenarios/replay.json';
import * as scenarioActivateMock from './mocks/scenarios/activate.json';
import * as scenarioCreateMock from './mocks/scenarios/create.json';
import * as scenarioGetMock from './mocks/scenarios/get.json';
import * as scenarioUpdateMock from './mocks/scenarios/update.json';
import * as scenarioDeactivateMock from './mocks/scenarios/deactivate.json';
import * as scenarioValidateBlueprintMock from './mocks/scenarios/validate-blueprint.json';

const MAKE_API_KEY = 'api-key';
const MAKE_ZONE = 'make.local';

describe('Endpoints: Scenarios', () => {
    const make = new Make(MAKE_API_KEY, MAKE_ZONE);

    describe('Scenarios', () => {
        it('Should list scenarios in team', async () => {
            mockFetch('GET https://make.local/api/v2/scenarios?teamId=18&pg%5Blimit%5D=1000', scenariosMock);

            const result = await make.scenarios.list(18, {
                pg: {
                    limit: 1000,
                },
            });
            expect(result).toStrictEqual(scenariosMock.scenarios);
        });

        it('Should list scenarios in organization', async () => {
            mockFetch('GET https://make.local/api/v2/scenarios?organizationId=18&pg%5Blimit%5D=1000', scenariosMock);

            const result = await make.scenarios.listInOrganization(18, {
                pg: {
                    limit: 1000,
                },
            });
            expect(result).toStrictEqual(scenariosMock.scenarios);
        });

        it('Should list scenarios filtered by folder, subfolders and labels', async () => {
            mockFetch(
                'GET https://make.local/api/v2/scenarios?teamId=18&folderId=123&includeSubfolders=true&labelIds%5B%5D=7&labelIds%5B%5D=9',
                scenariosMock,
            );

            const result = await make.scenarios.list(18, {
                folderId: 123,
                includeSubfolders: true,
                labelIds: [7, 9],
            });
            expect(result).toStrictEqual(scenariosMock.scenarios);
        });

        it('Should list scenarios in organization filtered by labels', async () => {
            mockFetch(
                'GET https://make.local/api/v2/scenarios?organizationId=18&labelIds%5B%5D=7',
                scenariosMock,
            );

            const result = await make.scenarios.listInOrganization(18, { labelIds: [7] });
            expect(result).toStrictEqual(scenariosMock.scenarios);
        });

        it('Should get scenario interface', async () => {
            mockFetch('GET https://make.local/api/v2/scenarios/18/interface', scenarioInterfaceMock);

            const result = await make.scenarios.getInterface(18);
            expect(result).toStrictEqual({
                input: scenarioInterfaceMock.interface.input,
                output: [],
            });
        });

        it('Should update scenario interface', async () => {
            const body = {
                interface: {
                    input: [
                        {
                            name: 'userName',
                            type: 'text',
                            default: 'John Doe',
                            required: true,
                            multiline: false,
                        },
                        {
                            name: 'employeeID',
                            type: 'number',
                            required: false,
                        },
                    ],
                    output: [],
                },
            };

            mockFetch('PATCH https://make.local/api/v2/scenarios/18/interface', scenarioUpdateInterfaceMock, req => {
                expect(req.body).toStrictEqual(body);
                expect(req.headers.get('content-type')).toBe('application/json');
            });

            const result = await make.scenarios.setInterface(18, body);
            expect(result).toStrictEqual(scenarioUpdateInterfaceMock.interface);
        });

        it('Should run scenario', async () => {
            const data = { key: 'value' };

            mockFetch('POST https://make.local/api/v2/scenarios/18/run', scenarioRunMock, req => {
                expect(req.body).toStrictEqual({
                    data,
                    responsive: true,
                });
            });

            const result = await make.scenarios.run(18, data);
            expect(result).toStrictEqual(scenarioRunMock);
        });

        it('Should run scenario with callback URL', async () => {
            const data = { key: 'value' };
            const callbackUrl = 'https://example.com/callback';

            mockFetch('POST https://make.local/api/v2/scenarios/18/run', scenarioRunMock, req => {
                expect(req.body).toStrictEqual({
                    data,
                    responsive: false,
                    callbackUrl,
                });
            });

            const result = await make.scenarios.run(18, data, { responsive: false, callbackUrl });
            expect(result).toStrictEqual(scenarioRunMock);
        });

        it('Should replay scenario execution', async () => {
            const executionIds = ['509f0457d2804ba7b115faf1637beea6'];

            mockFetch('POST https://make.local/api/v2/scenarios/18/replay', scenarioReplayMock, req => {
                expect(req.body).toStrictEqual({ executionIds });
                expect(req.headers.get('content-type')).toBe('application/json');
            });

            const result = await make.scenarios.replay(18, executionIds);
            expect(result).toStrictEqual(scenarioReplayMock);
        });

        it('Should activate scenario', async () => {
            mockFetch('POST https://make.local/api/v2/scenarios/5/start', scenarioActivateMock, req => {
                expect(req.body).toBe('');
            });

            const result = await make.scenarios.activate(5);
            expect(result).toBe(true);
        });

        it('Should create a scenario', async () => {
            const body = {
                teamId: 18,
                folderId: 99,
                scheduling: '{"type":"immediately"}',
                blueprint:
                    '{"flow":[],"metadata":{},"interface":{"input":[{"name":"param","type":"text"}],"output":[]},"name":"Test Scenario"}',
            };

            mockFetch('POST https://make.local/api/v2/scenarios', scenarioCreateMock, req => {
                expect(req.body).toStrictEqual({
                    ...body,
                    blueprint: '{"flow":[],"metadata":{},"name":"Test Scenario"}',
                    metadata: {
                        input_spec: [{ name: 'param', type: 'text' }],
                        output_spec: [],
                    },
                });
            });

            const result = await make.scenarios.create(body);
            expect(result).toStrictEqual(scenarioCreateMock.scenario);
        });

        it('Should get scenario details', async () => {
            mockFetch('GET https://make.local/api/v2/scenarios/123456', scenarioGetMock);

            const result = await make.scenarios.get(123456);
            expect(result).toStrictEqual(scenarioGetMock.scenario);
        });

        it('Should update a scenario', async () => {
            const body = {
                name: 'Updated Test Scenario',
                folderId: 100,
            };

            mockFetch('PATCH https://make.local/api/v2/scenarios/123456', scenarioUpdateMock, req => {
                expect(req.body).toStrictEqual({ ...body });
            });

            const result = await make.scenarios.update(123456, body);
            expect(result).toStrictEqual(scenarioUpdateMock.scenario);
        });

        it('Should move a scenario out of its folder with folderId null', async () => {
            mockFetch('PATCH https://make.local/api/v2/scenarios/123456', scenarioUpdateMock, req => {
                expect(req.body).toStrictEqual({ folderId: null });
            });

            const result = await make.scenarios.update(123456, { folderId: null });
            expect(result).toStrictEqual(scenarioUpdateMock.scenario);
        });

        it('Should not send metadata when updating without an interface', async () => {
            mockFetch('PATCH https://make.local/api/v2/scenarios/123456', scenarioUpdateMock, req => {
                expect(req.body).not.toHaveProperty('metadata');
            });

            const result = await make.scenarios.update(123456, { name: 'Updated Test Scenario' });
            expect(result).toStrictEqual(scenarioUpdateMock.scenario);
        });

        it('Should not send metadata when updating a blueprint that carries no interface', async () => {
            mockFetch('PATCH https://make.local/api/v2/scenarios/123456', scenarioUpdateMock, req => {
                expect(req.body).toStrictEqual({
                    blueprint: '{"flow":[],"metadata":{},"name":"Test Scenario"}',
                });
            });

            const result = await make.scenarios.update(123456, {
                blueprint: '{"flow":[],"metadata":{},"name":"Test Scenario"}',
            });
            expect(result).toStrictEqual(scenarioUpdateMock.scenario);
        });

        it('Should send the interface hoisted out of the blueprint when updating', async () => {
            mockFetch('PATCH https://make.local/api/v2/scenarios/123456', scenarioUpdateMock, req => {
                expect(req.body).toStrictEqual({
                    blueprint: '{"flow":[],"name":"Test Scenario"}',
                    metadata: {
                        input_spec: [{ name: 'param', type: 'text' }],
                        output_spec: [],
                    },
                });
            });

            const result = await make.scenarios.update(123456, {
                blueprint:
                    '{"flow":[],"interface":{"input":[{"name":"param","type":"text"}],"output":[]},"name":"Test Scenario"}',
            });
            expect(result).toStrictEqual(scenarioUpdateMock.scenario);
        });

        it('Should clear the interface when an explicitly empty one is supplied', async () => {
            mockFetch('PATCH https://make.local/api/v2/scenarios/123456', scenarioUpdateMock, req => {
                expect(req.body).toStrictEqual({
                    blueprint: '{"flow":[],"name":"Test Scenario"}',
                    metadata: {
                        input_spec: [],
                        output_spec: [],
                    },
                });
            });

            const result = await make.scenarios.update(123456, {
                blueprint: '{"flow":[],"interface":{"input":[],"output":[]},"name":"Test Scenario"}',
            });
            expect(result).toStrictEqual(scenarioUpdateMock.scenario);
        });

        it('Should delete a scenario', async () => {
            mockFetch('DELETE https://make.local/api/v2/scenarios/1399', null);

            await make.scenarios.delete(1399);
        });

        it('Should deactivate a scenario', async () => {
            mockFetch('POST https://make.local/api/v2/scenarios/5/stop', scenarioDeactivateMock, req => {
                expect(req.body).toBe('');
            });

            const result = await make.scenarios.deactivate(5);
            expect(result).toBe(true);
        });

        it('Should validate the sent blueprint of a scenario', async () => {
            const blueprint = { flow: [{ id: 7, module: 'http:ActionSendData' }] };
            mockFetch(
                'POST https://make.local/api/v2/scenarios/v1/scenarios/18/blueprint/validate',
                scenarioValidateBlueprintMock,
                req => {
                    expect(req.body).toStrictEqual({ blueprint });
                },
            );

            const result = await make.scenarios.validateBlueprint(18, blueprint);
            expect(result).toStrictEqual(scenarioValidateBlueprintMock);
        });

        it('Should validate the stored blueprint of a scenario when none is sent', async () => {
            mockFetch(
                'POST https://make.local/api/v2/scenarios/v1/scenarios/18/blueprint/validate',
                scenarioValidateBlueprintMock,
                req => {
                    expect(req.body).toStrictEqual({});
                },
            );

            const result = await make.scenarios.validateBlueprint(18);
            expect(result.findings).toHaveLength(1);
        });

        it('Should validate the blueprint of a scenario that was never saved', async () => {
            const blueprint = { flow: [] };
            mockFetch(
                'POST https://make.local/api/v2/scenarios/v1/scenarios/teams/5/blueprint/validate',
                scenarioValidateBlueprintMock,
                req => {
                    expect(req.body).toStrictEqual({ blueprint });
                },
            );

            const result = await make.scenarios.validateNewBlueprint(5, blueprint);
            expect(result).toStrictEqual(scenarioValidateBlueprintMock);
        });
    });
});
