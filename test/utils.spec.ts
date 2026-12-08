import { describe, expect, it } from '@jest/globals';
import { buildUrl, createMakeError, isAPIKey } from '../src/utils.js';

describe('Utils', () => {
    describe('isAPIKey', () => {
        it('should accept a UUIDv4', () => {
            expect(isAPIKey('2b58802d-d95a-4715-acd5-b65acaaef470')).toBe(true);
        });

        it('should accept an mku_ key followed by a UUIDv4', () => {
            expect(isAPIKey('mku_2b58802d-d95a-4715-acd5-b65acaaef470')).toBe(true);
        });

        it('should accept an mku_ key followed by an uppercase UUIDv4', () => {
            expect(isAPIKey('mku_2B58802D-D95A-4715-ACD5-B65ACAAEF470')).toBe(true);
        });

        it('should accept an mku_ key in the checksummed form', () => {
            expect(isAPIKey('mku_2b58802dd95a4715acd5b65acaaef4701nJqvq')).toBe(true);
        });

        it('should accept a checksummed-shape key without verifying the checksum', () => {
            expect(isAPIKey('mku_2b58802dd95a4715acd5b65acaaef4701nJqvr')).toBe(true);
        });

        it.each([
            ['an uppercase prefix', 'MKU_2b58802d-d95a-4715-acd5-b65acaaef470'],
            ['an undashed 32 hex body', 'mku_2b58802dd95a4715acd5b65acaaef470'],
            ['a non-v4 UUID', 'mku_2b58802d-d95a-1715-acd5-b65acaaef470'],
            ['an extra trailing character', 'mku_2b58802d-d95a-4715-acd5-b65acaaef470a'],
            ['no UUID', 'mku_'],
            ['an uppercased checksummed body', 'mku_2B58802DD95A4715ACD5B65ACAAEF4701nJqvq'],
            ['a non-hex letter in the checksummed body', 'mku_2b58802dd95a4715acd5b65acaaef47g1nJqvq'],
            ['a 5-character checksum', 'mku_2b58802dd95a4715acd5b65acaaef4701nJqv'],
            ['a 7-character checksum', 'mku_2b58802dd95a4715acd5b65acaaef4701nJqvqx'],
            ['a non-base62 checksum character', 'mku_2b58802dd95a4715acd5b65acaaef4701nJq-q'],
            ['an underscore in the checksum', 'mku_2b58802dd95a4715acd5b65acaaef4701nJq_q'],
            ['a dashed UUID followed by a checksum', 'mku_2b58802d-d95a-4715-acd5-b65acaaef4701nJqvq'],
            ['a trailing newline', 'mku_2b58802d-d95a-4715-acd5-b65acaaef470\n'],
            ['a trailing newline after the checksummed form', 'mku_2b58802dd95a4715acd5b65acaaef4701nJqvq\n'],
            ['a leading space before the checksummed form', ' mku_2b58802dd95a4715acd5b65acaaef4701nJqvq'],
        ])('should reject an mku_ key with %s', (_label, value) => {
            expect(isAPIKey(value)).toBe(false);
        });

        it('should reject a checksummed body without the mku_ prefix', () => {
            expect(isAPIKey('2b58802dd95a4715acd5b65acaaef4701nJqvq')).toBe(false);
        });

        it('should reject a JWT-shaped token', () => {
            expect(isAPIKey('eyJhbGciOi.x.y')).toBe(false);
        });

        it('should reject an empty string', () => {
            expect(isAPIKey('')).toBe(false);
        });
    });

    describe('buildUrl', () => {
        it('Should build URL without parameters', () => {
            expect(buildUrl('https://example.com')).toBe('https://example.com');
        });

        it('Should build URL with simple parameters', () => {
            expect(buildUrl('https://example.com', { name: 'John', age: 30 })).toBe(
                'https://example.com?name=John&age=30',
            );
        });

        it('Should build URL with array parameters', () => {
            expect(buildUrl('https://example.com', { tags: ['a', 'b', 'c'] })).toBe(
                'https://example.com?tags%5B%5D=a&tags%5B%5D=b&tags%5B%5D=c',
            );
        });

        it('Should skip undefined array elements', () => {
            expect(buildUrl('https://example.com', { tags: ['a', undefined, 'b'] })).toBe(
                'https://example.com?tags%5B%5D=a&tags%5B%5D=b',
            );
        });

        it('Should build URL with nested parameters', () => {
            expect(
                buildUrl('https://example.com', {
                    pg: {
                        limit: 10,
                        offset: 0,
                    },
                }),
            ).toBe('https://example.com?pg%5Blimit%5D=10&pg%5Boffset%5D=0');
        });

        it('Should handle URL with existing query string', () => {
            expect(buildUrl('https://example.com?existing=1', { name: 'John' })).toBe(
                'https://example.com?existing=1&name=John',
            );
        });

        it('Should skip undefined values', () => {
            expect(
                buildUrl('https://example.com', {
                    name: 'John',
                    age: undefined,
                    city: undefined,
                }),
            ).toBe('https://example.com?name=John');
        });
    });

    describe('createMakeError', () => {
        it('Should create error with message from response', async () => {
            const res = new Response(JSON.stringify({ message: 'Not found' }), {
                status: 404,
                statusText: 'Not Found',
            });

            const error = await createMakeError(res);
            expect(error.message).toBe('Not found');
            expect(error.statusCode).toBe(404);
            expect(error.name).toBe('MakeError');
        });

        it('Should create error with detail from response', async () => {
            const res = new Response(
                JSON.stringify({
                    message: 'Error',
                    detail: 'Detailed error message',
                }),
                {
                    status: 400,
                    statusText: 'Bad Request',
                },
            );

            const error = await createMakeError(res);
            expect(error.message).toBe('Detailed error message');
            expect(error.statusCode).toBe(400);
            expect(error.toString()).toBe('MakeError: Detailed error message');
        });

        it('Should create error with sub-errors', async () => {
            const res = new Response(
                JSON.stringify({
                    message: 'Validation failed',
                    suberrors: [{ message: 'Name is required' }, { message: 'Email is invalid' }],
                }),
                {
                    status: 422,
                    statusText: 'Unprocessable Entity',
                },
            );

            const error = await createMakeError(res);
            expect(error.message).toBe('Validation failed\n - Name is required\n - Email is invalid');
            expect(error.statusCode).toBe(422);
        });

        it('Should handle non-JSON response', async () => {
            const res = new Response('Plain text error', {
                status: 500,
                statusText: 'Internal Server Error',
            });

            const error = await createMakeError(res);
            expect(error.message).toBe('Internal Server Error');
            expect(error.statusCode).toBe(500);
        });

        it('Should handle invalid JSON response', async () => {
            const res = new Response('Invalid JSON', {
                status: 500,
                statusText: 'Internal Server Error',
            });

            const error = await createMakeError(res);
            expect(error.message).toBe('Internal Server Error');
            expect(error.statusCode).toBe(500);
        });
    });
});
