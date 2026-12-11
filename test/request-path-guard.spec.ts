import { describe, expect, it } from '@jest/globals';
import { Make } from '../src/make.js';
import { mockFetch } from './test.utils.js';

const MAKE_API_KEY = 'api-key';
const MAKE_ZONE = 'make.local';

describe('Request path guard', () => {
    const make = new Make(MAKE_API_KEY, MAKE_ZONE);

    it.each([
        '..',
        '.',
        '%2e%2e',
        '%2E%2e',
        '.%2e',
        '%2e.',
        '%2E',
        'a/../../users/lookup-by-ids',
        'a#',
        'a\\..',
        '.\t.',
        'a\n',
        'a\r',
        'a\u0000',
        'a\u007f',
    ])('refuses an identifier %j that URL parsing would rewrite, without sending a request', async requestId => {
        fetchMock.resetMocks();

        await expect(make.credentialRequests.getDetail(requestId)).rejects.toThrow(TypeError);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it.each(['a?organizationId=2&x=', 'a?'])(
        'refuses a `?` that an identifier %j would add to a request path, without sending a request',
        async requestId => {
            fetchMock.resetMocks();

            await expect(make.credentialRequests.getDetail(requestId)).rejects.toThrow(
                new TypeError(
                    'Refusing a request path with a `?`: endpoint methods pass query parameters separately, so it can only have come from an identifier',
                ),
            );
            expect(fetchMock).not.toHaveBeenCalled();
        },
    );

    it.each(['/scenarios/1/../../users/lookup-by-ids', '/scenarios/1/.. '])(
        'refuses a path %j passed to fetch directly that URL parsing would rewrite',
        async path => {
            fetchMock.resetMocks();

            await expect(make.fetch(path)).rejects.toThrow(TypeError);
            expect(fetchMock).not.toHaveBeenCalled();
        },
    );

    it('still sends a query string passed to fetch directly, dot-segments in it included', async () => {
        mockFetch('GET https://make.local/api/v2/scenarios?teamId=1&next=/../x', {});

        await expect(make.fetch('/scenarios?teamId=1&next=/../x')).resolves.toStrictEqual({});
    });

    it('still sends identifiers that only look like dot-segments', async () => {
        mockFetch('GET https://make.local/api/v2/credential-requests/requests/.../detail', { requestDetail: {} });

        await expect(make.credentialRequests.getDetail('...')).resolves.toStrictEqual({});
    });
});
