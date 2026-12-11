import type { QueryValue, JSONValue } from './types.js';

/** Regular expression to validate a UUIDv4 string format */
const UUIDv4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Prefix of Make API keys in the `mku_<uuid>` format. Case-sensitive, unlike the UUID that follows it. */
const MKU_API_KEY_PREFIX = 'mku_';

/**
 * Shape of the checksummed `mku_` form: 32 lowercase hex characters (the UUID without dashes) and a 6-character
 * base62 checksum. Only the shape is checked; the server verifies the checksum, and computing it here would need
 * a CRC-32 implementation in runtimes where `node:zlib` is unavailable.
 */
const MKU_CHECKSUMMED_API_KEY_RE = /^mku_[0-9a-f]{32}[0-9A-Za-z]{6}$/;

/**
 * What a request URL must not carry: URL parsing drops ASCII tabs and newlines anywhere (so `.\t.` becomes `..`) and
 * trims leading and trailing spaces (which could leave a trailing `..`), `#` starts a fragment that is never sent
 * (cutting off the rest of the path), and `\` counts as `/` in an HTTP(S) path.
 */
// eslint-disable-next-line no-control-regex -- matching control characters is the point.
const UNSAFE_REQUEST_URL_CHARACTERS = /[\u0000-\u001f\u007f#\\]|^ | $/;

/** The single- and double-dot path segments URL parsing resolves, in every spelling it recognises (compared lowercased). */
const DOT_SEGMENTS = new Set(['.', '%2e', '..', '.%2e', '%2e.', '%2e%2e']);

/**
 * Refuse a relative API request path that URL parsing would rewrite. Endpoint methods put caller-supplied identifiers
 * into request paths, so a dot-segment, `#`, `\` or a stripped character in such a value would move the request to
 * another route. Checks the raw string, as a parsed URL has the dot-segments resolved already. Dot-segments after the
 * first `?` are plain query data and pass.
 * @param path The relative request path, starting with a single `/`
 * @throws {TypeError} If URL parsing would rewrite the path
 */
export function assertSafeRequestPath(path: string): void {
    const [pathname = ''] = path.split('?', 1);
    if (
        UNSAFE_REQUEST_URL_CHARACTERS.test(path) ||
        pathname.split('/').some(segment => DOT_SEGMENTS.has(segment.toLowerCase()))
    ) {
        throw new TypeError(
            'Refusing a request path that URL parsing would rewrite: it contains a `.` or `..` segment, `#`, `\\`, a control character, or a leading or trailing space',
        );
    }
}

/**
 * Check if a value is an object (not null and not an array)
 * @param value Value to check
 * @returns True if the value is an object
 */
export function isObject(value: unknown): value is object {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Determine if a string is in API key format: a UUIDv4, an `mku_` prefixed key (`mku_` + UUIDv4), or the
 * checksummed `mku_` form (`mku_` + 32 lowercase hex characters + 6 base62 checksum characters).
 * The prefixed UUID form accepts whatever the bare form accepts, including an uppercase UUID.
 * The checksummed form is matched by shape only; its checksum is not verified.
 * @param value The string to check
 * @returns True if the string matches one of the API key formats, which are sent with the `Token` scheme
 */
export function isAPIKey(value: string): boolean {
    const uuid = value.startsWith(MKU_API_KEY_PREFIX) ? value.slice(MKU_API_KEY_PREFIX.length) : value;
    return UUIDv4_RE.test(uuid) || MKU_CHECKSUMMED_API_KEY_RE.test(value);
}

/**
 * Build a URL with query parameters
 * @param baseUrl The base URL
 * @param params Object containing query parameters
 * @returns URL with query parameters properly encoded and appended
 */
export function buildUrl(baseUrl: string, params: Record<string, QueryValue> = {}): string {
    const searchParams = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null) {
            continue;
        }

        if (Array.isArray(value)) {
            value.forEach(item => {
                if (item !== undefined && item !== null) {
                    searchParams.append(`${key}[]`, String(item));
                }
            });
        } else if (isObject(value)) {
            for (const [subKey, subValue] of Object.entries(value)) {
                if (subValue !== undefined && subValue !== null) {
                    searchParams.append(`${key}[${subKey}]`, String(subValue));
                }
            }
        } else {
            searchParams.append(key, String(value));
        }
    }

    const queryString = searchParams.toString();
    return queryString ? `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}${queryString}` : baseUrl;
}

/**
 * Create a MakeError from a fetch Response
 * Attempts to extract error information from JSON response
 * @param res The Response object from fetch
 * @returns A MakeError instance with appropriate message and status code
 */
export async function createMakeError(res: Response): Promise<MakeError> {
    try {
        const body: unknown = await res.clone().json();
        if (isObject(body) && 'message' in body && typeof body.message === 'string') {
            let message = 'detail' in body && typeof body.detail === 'string' ? body.detail : body.message;
            if ('suberrors' in body && Array.isArray(body.suberrors)) {
                body.suberrors
                    .filter(suberr => {
                        return isObject(suberr) && 'message' in suberr && typeof suberr.message === 'string';
                    })
                    .forEach(suberr => {
                        message += `\n - ${suberr.message}`;
                    });
            }
            const error = new MakeError(message, res.status);
            error.apiError = body as Record<string, JSONValue>;
            return error;
        }
    } catch (err: unknown) {
        // Do nothing.
    }

    return new MakeError(res.statusText, res.status);
}

/**
 * Error class for handling Make API errors
 * Contains the error message and HTTP status code
 */
export class MakeError extends Error {
    /** HTTP status code returned by the API */
    statusCode?: number;
    /** Original structured API error, including validation diagnostics. Never log blindly. */
    apiError?: Record<string, JSONValue>;
    /** List of sub-errors if provided by the API */
    subErrors?: string[];

    /**
     * Create a new MakeError
     * @param message Error message
     * @param statusCode HTTP status code
     */
    constructor(message: string, statusCode?: number) {
        super(message);

        this.name = 'MakeError';
        // Diagnostics can contain customer data. Keep explicit access without adding them to ordinary JSON logs.
        Object.defineProperty(this, 'apiError', {
            value: undefined,
            writable: true,
            configurable: true,
            enumerable: false,
        });
        this.statusCode = statusCode;
    }
}

/**
 * JSON.stringify if the value is not a string
 * @param value The value to stringify
 * @returns The stringified value
 */
export function JSONStringifyIfNotString(value: unknown): string {
    return typeof value === 'string' ? value : JSON.stringify(value);
}
