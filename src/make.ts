import { Scenarios } from './endpoints/scenarios.js';
import { Users } from './endpoints/users.js';
import { DataStores } from './endpoints/data-stores.js';
import { Blueprints } from './endpoints/blueprints.js';
import { Executions } from './endpoints/executions.js';
import { DataStructures } from './endpoints/data-structures.js';
import { Folders } from './endpoints/folders.js';
import { ScenarioLabels } from './endpoints/scenario-labels.js';
import { ScenarioNotes } from './endpoints/scenario-notes.js';
import { Hooks } from './endpoints/hooks.js';
import { Teams } from './endpoints/teams.js';
import { IncompleteExecutions } from './endpoints/incomplete-executions.js';
import { Keys } from './endpoints/keys.js';
import { Connections } from './endpoints/connections.js';
import { LockedEntities } from './endpoints/locked-entities.js';
import { CredentialRequests } from './endpoints/credential-requests.js';
import { Devices } from './endpoints/devices.js';
import { Functions } from './endpoints/functions.js';
import { FunctionsV2 } from './endpoints/functions-v2.js';
import { Organizations } from './endpoints/organizations.js';
import { Enums } from './endpoints/enums.js';
import { OnPremAgents } from './endpoints/on-prem-agents.js';
import { ConnectedSystems } from './endpoints/connected-systems.js';
import { PublicTemplates } from './endpoints/public-templates.js';
import { Templates } from './endpoints/templates.js';
import { PrivateSpaces } from './endpoints/private-spaces.js';
import { CustomPropertyStructures } from './endpoints/custom-property-structures.js';
import { Roles } from './endpoints/roles.js';
import { CustomRoles } from './endpoints/custom-roles.js';
import { AuditLogs } from './endpoints/audit-logs.js';
import { EventSubscriptions } from './endpoints/event-subscriptions.js';
import { SDKApps } from './endpoints/sdk/apps.js';
import { SDKModules } from './endpoints/sdk/modules.js';
import { SDKConnections } from './endpoints/sdk/connections.js';
import { SDKFunctions } from './endpoints/sdk/functions.js';
import { SDKRPCs } from './endpoints/sdk/rpcs.js';
import { SDKWebhooks } from './endpoints/sdk/webhooks.js';
import { SDKEndpoints } from './endpoints/sdk/endpoints.js';
import { assertSafeRequestPath, buildUrl, createMakeError, isAPIKey, MakeError } from './utils.js';
import type { FetchFunction, FetchOptions, JSONValue, QueryValue, RetryOptions } from './types.js';
import { VERSION } from './version.js';

/**
 * The main Make SDK class that provides access to all Make API endpoints.
 * Acts as the entry point for interacting with the Make API.
 */
export class Make {
    readonly #token: string;

    /**
     * The Make zone (e.g. eu1.make.com)
     * Identifies the region of the Make servers to connect to
     */
    public readonly zone: string;

    /**
     * Request Headers
     * Can be used to set custom headers for all requests
     */
    private readonly headers: Record<string, string>;

    /**
     * The API version to use
     * Default is version 2 of the Make API
     */
    public readonly version: number;

    /**
     * The protocol to use (defaults to https)
     * Can be changed to http for testing in local environments
     */
    public protocol: string;

    /**
     * Retry configuration for handling rate limits and transient errors
     */
    private readonly retry: Required<RetryOptions>;

    /**
     * Access to user-related endpoints
     * Provides methods to get current user information
     */
    public readonly users: Users;

    /**
     * Access to audit-log-related endpoints
     * Audit logs record administrative and configuration events across an organization and its teams
     */
    public readonly auditLogs: AuditLogs;

    /**
     * Access to event-subscription-related endpoints
     * Event subscriptions send selected Make events to an HTTPS endpoint; includes their deliveries
     */
    public readonly eventSubscriptions: EventSubscriptions;

    /**
     * Access to scenario-related endpoints
     * Scenarios allow you to create and run automation tasks
     */
    public readonly scenarios: Scenarios;

    /**
     * Access to blueprint-related endpoints
     * Blueprints define the structure and workflow of scenarios
     */
    public readonly blueprints: Blueprints;

    /**
     * Access to data store-related endpoints
     * Data stores allow you to store and retrieve data within Make
     */
    public readonly dataStores: DataStores;

    /**
     * Access to execution-related endpoints
     * Executions represent the running instances of scenarios
     */
    public readonly executions: Executions;

    /**
     * Access to data structure-related endpoints
     * Data structures define the structure of data being used in Make
     */
    public readonly dataStructures: DataStructures;

    /**
     * Access to folder-related endpoints
     * Folders help organize scenarios
     */
    public readonly folders: Folders;

    /**
     * Access to scenario label-related endpoints
     * Scenario labels are team-scoped tags with a many-to-many relationship to scenarios
     */
    public readonly scenarioLabels: ScenarioLabels;

    /**
     * Access to scenario note-related endpoints
     * Scenario notes are scenario-scoped annotations, optionally anchored to specific modules
     */
    public readonly scenarioNotes: ScenarioNotes;

    /**
     * Access to webhook-related endpoints
     * Hooks (webhooks and mailhooks) notify you when certain changes occur in connected apps or services
     */
    public readonly hooks: Hooks;

    /**
     * Access to team-related endpoints
     * Teams control access to Make scenarios, connections, data stores, and other resources
     */
    public readonly teams: Teams;

    /**
     * Access to incomplete execution-related endpoints
     * Incomplete executions are scenario runs that didn't complete successfully
     */
    public readonly incompleteExecutions: IncompleteExecutions;

    /**
     * Access to key-related endpoints
     * Keys store secrets that can be used in apps
     */
    public readonly keys: Keys;

    /**
     * Access to connection-related endpoints
     * Connections link Make to external apps and services
     */
    public readonly connections: Connections;

    /**
     * Access to locked-entity-related endpoints
     * Locked connections and keys are visible only to the members of their access list
     */
    public readonly lockedEntities: LockedEntities;

    /**
     * Access to credential request-related endpoints
     * Credential requests allow you to manage requests for credentials (connections/keys) for users and teams
     */
    public readonly credentialRequests: CredentialRequests;

    /**
     * Access to function-related endpoints
     * Functions are custom code snippets that can be used in scenarios
     */
    public readonly functions: Functions;

    /** Versioned Functions authoring and durable execution, separate from legacy Functions. */
    public readonly functionsV2: FunctionsV2;

    /**
     * Access to organization-related endpoints
     * Organizations are top-level entities that contain teams and manage overall account settings
     */
    public readonly organizations: Organizations;

    /**
     * Access to device-related endpoints
     * Devices are mobile phones or tablets connected to Make that can trigger or interact with scenarios
     */
    public readonly devices: Devices;

    /**
     * Access to enum-related endpoints
     * Enums provide access to standardized lists like countries, regions, and timezones
     */
    public readonly enums: Enums;

    /**
     * Access to on-prem bridge agent endpoints
     * On-prem agents run on customer infrastructure and connect to Make via the agency service
     */
    public readonly onPremAgents: OnPremAgents;

    /**
     * Access to on-prem connected system endpoints
     * Connected systems link on-prem agents to external apps (HTTP, SAP, etc.)
     */
    public readonly connectedSystems: ConnectedSystems;

    /**
     * Access to public template endpoints.
     * Public templates are approved, read-only scenario configurations discoverable and usable by any Make user.
     */
    public readonly publicTemplates: PublicTemplates;

    /**
     * Access to template endpoints.
     * Templates are a team's own saved scenario configurations, usable as a reference or copied into new scenarios.
     */
    public readonly templates: Templates;

    /**
     * Access to private space endpoints.
     * Private spaces are per-user personal workspaces within an organization; they are
     * provisioned automatically and cannot be created or deleted through the API.
     */
    public readonly privateSpaces: PrivateSpaces;

    /**
     * Access to custom property structure endpoints.
     * Custom property structures define which entity type (currently only scenarios) can carry
     * custom metadata for an organization; use `.items` to manage the individual field
     * definitions within a structure. Structures cannot be deleted through the API.
     */
    public readonly customPropertyStructures: CustomPropertyStructures;

    /**
     * Access to role-related endpoints
     * Roles define a set of permissions and can be assigned to users at the organization or team
     * level; includes both built-in system roles and, when enabled, custom roles
     */
    public readonly roles: Roles;

    /**
     * Access to custom role-related endpoints
     * Custom roles are user-defined organization or team roles managed through Roleman
     */
    public readonly customRoles: CustomRoles;

    /**
     * Access to SDK-related endpoints
     */
    public readonly sdk: {
        /**
         * Access to App-related endpoints
         * Apps allow you to create and manage custom applications for Make
         */
        readonly apps: SDKApps;
        /**
         * Access to Module-related endpoints
         * Modules are the building blocks of apps
         */
        readonly modules: SDKModules;
        /**
         * Access to Connection-related endpoints
         * Connections manage authentication and authorization for apps
         */
        readonly connections: SDKConnections;
        /**
         * Access to Function-related endpoints
         * Functions are reusable code blocks within apps
         */
        readonly functions: SDKFunctions;
        /**
         * Access to RPC-related endpoints
         * RPCs are the building blocks of apps
         */
        readonly rpcs: SDKRPCs;
        /**
         * Access to Webhook-related endpoints
         * Webhooks are used to listen for external events in apps
         */
        readonly webhooks: SDKWebhooks;
        /**
         * Access to Endpoint-related endpoints
         * Endpoints expose app functionality to AI agents
         */
        readonly endpoints: SDKEndpoints;
    };

    /**
     * Create a new Make SDK instance
     * @param token Your Make API key or OAuth2 access token
     * @param zone The Make zone (e.g. eu1.make.com)
     * @param options Optional configuration
     * @param options.version API version to use (defaults to 2)
     * @param options.headers Custom headers to include in all requests
     * @param options.retry Configuration for retry behavior with exponential backoff
     */
    constructor(
        token: string,
        zone: string,
        options: {
            version?: number;
            headers?: Record<string, string>;
            retry?: RetryOptions;
        } = {},
    ) {
        this.#token = token;
        this.zone = zone;
        this.version = options.version ?? 2;
        this.headers = options.headers ?? {};
        this.protocol = 'https';
        this.retry = {
            maxRetries: options.retry?.maxRetries ?? 3,
            baseDelay: options.retry?.baseDelay ?? 1000,
            maxDelay: options.retry?.maxDelay ?? 30000,
            backoffMultiplier: options.retry?.backoffMultiplier ?? 2,
            onRateLimit: options.retry?.onRateLimit ?? false,
            onServerError: options.retry?.onServerError ?? false,
        };

        // Endpoint methods pass query parameters through `options.query`, never as part of the path.
        const endpointFetch: FetchFunction = this.#endpointFetch.bind(this);

        this.users = new Users(endpointFetch);
        this.scenarios = new Scenarios(endpointFetch);
        this.blueprints = new Blueprints(endpointFetch);
        this.dataStores = new DataStores(endpointFetch);
        this.executions = new Executions(endpointFetch);
        this.dataStructures = new DataStructures(endpointFetch);
        this.folders = new Folders(endpointFetch);
        this.scenarioLabels = new ScenarioLabels(endpointFetch);
        this.scenarioNotes = new ScenarioNotes(endpointFetch);
        this.hooks = new Hooks(endpointFetch);
        this.teams = new Teams(endpointFetch);
        this.incompleteExecutions = new IncompleteExecutions(endpointFetch);
        this.keys = new Keys(endpointFetch);
        this.connections = new Connections(endpointFetch);
        this.lockedEntities = new LockedEntities(endpointFetch);
        this.devices = new Devices(endpointFetch);
        this.functions = new Functions(endpointFetch);
        this.functionsV2 = new FunctionsV2(endpointFetch);
        this.organizations = new Organizations(endpointFetch);
        this.enums = new Enums(endpointFetch);
        this.onPremAgents = new OnPremAgents(endpointFetch);
        this.connectedSystems = new ConnectedSystems(endpointFetch);
        this.credentialRequests = new CredentialRequests(endpointFetch);
        this.publicTemplates = new PublicTemplates(endpointFetch);
        this.templates = new Templates(endpointFetch);
        this.privateSpaces = new PrivateSpaces(endpointFetch);
        this.customPropertyStructures = new CustomPropertyStructures(endpointFetch);
        this.roles = new Roles(endpointFetch);
        this.customRoles = new CustomRoles(endpointFetch);
        this.auditLogs = new AuditLogs(endpointFetch);
        this.eventSubscriptions = new EventSubscriptions(endpointFetch);
        this.sdk = {
            apps: new SDKApps(endpointFetch),
            modules: new SDKModules(endpointFetch),
            connections: new SDKConnections(endpointFetch),
            functions: new SDKFunctions(endpointFetch),
            rpcs: new SDKRPCs(endpointFetch),
            webhooks: new SDKWebhooks(endpointFetch),
            endpoints: new SDKEndpoints(endpointFetch),
        };
    }

    /**
     * `fetch` as handed to the endpoint classes. Their methods pass query parameters through `options.query` and never
     * build a `?` into the path, so one there can only have come from a caller-supplied identifier, where it would cut
     * the path short or add query parameters. Refused before any request.
     */
    async #endpointFetch<T = unknown>(url: string, options?: FetchOptions): Promise<T> {
        if (url.includes('?')) {
            throw new TypeError(
                'Refusing a request path with a `?`: endpoint methods pass query parameters separately, so it can only have come from an identifier',
            );
        }
        // Also checked in `prepareURL`; repeated here so that a subclass overriding it cannot drop the check.
        assertSafeRequestPath(url);
        return this.fetch<T>(url, options);
    }

    /**
     * Make API requests with authentication
     *
     * Handles URL construction, authentication, and error handling for all API calls.
     * This method is used internally by all endpoint classes.
     * Implements exponential backoff retry logic for rate limits (429) and optionally server errors (5xx).
     *
     * @template T The expected response type
     * @param url The endpoint URL (relative or absolute)
     * @param options Request options (method, headers, body, query parameters)
     * @returns Promise resolving to the parsed response data
     * @throws {MakeError} If the API returns an error response after all retries are exhausted
     * @throws {TypeError} If a relative path is one URL parsing would rewrite (see `prepareURL`)
     * @internal
     */
    public async fetch<T = unknown>(url: string, options?: FetchOptions): Promise<T> {
        const headers = this.prepareHeaders(options?.headers);
        const body = this.prepareBody(options?.body, headers);
        url = this.prepareURL(url, options?.query);

        let lastError: MakeError | null = null;
        let attempt = 0;

        while (attempt <= this.retry.maxRetries) {
            const res = await this.handleRequest(url, {
                headers,
                body,
                method: options?.method,
            });

            // Success case
            if (res.status < 400) {
                options?.onResponse?.(res);
                return this.handleResponse<T>(res);
            }

            // Create error for potential retry
            const error = await this.handleError(res);
            lastError = error;

            // Check if we should retry
            const shouldRetry = options?.retry !== false && this.shouldRetry(res.status, attempt);
            if (!shouldRetry) {
                throw error;
            }

            // Calculate delay before retry
            const delay = this.calculateRetryDelay(res, attempt);
            await this.sleep(delay);

            attempt++;
        }

        // All retries exhausted
        throw lastError!;
    }

    /**
     * Determine if a request should be retried based on status code and attempt count
     * @param statusCode HTTP status code from the response
     * @param attempt Current attempt number (0-indexed)
     * @returns True if the request should be retried
     * @protected
     */
    protected shouldRetry(statusCode: number, attempt: number): boolean {
        if (attempt >= this.retry.maxRetries) {
            return false;
        }

        // Retry on rate limit (429)
        if (statusCode === 429 && this.retry.onRateLimit) {
            return true;
        }

        // Retry on server errors (5xx) if enabled
        if (statusCode >= 500 && statusCode < 600 && this.retry.onServerError) {
            return true;
        }

        return false;
    }

    /**
     * Calculate the delay before retrying a request
     * Uses exponential backoff with jitter, respecting Retry-After header if present
     * @param response The HTTP response that triggered the retry
     * @param attempt Current attempt number (0-indexed)
     * @returns Delay in milliseconds
     * @protected
     */
    protected calculateRetryDelay(response: Response, attempt: number): number {
        // Check for Retry-After header (in seconds)
        const retryAfter = response.headers.get('Retry-After');
        if (retryAfter) {
            const retryAfterSeconds = parseInt(retryAfter, 10);
            if (!isNaN(retryAfterSeconds) && retryAfterSeconds > 0) {
                // Use Retry-After value, but cap at maxDelay
                return Math.min(retryAfterSeconds * 1000, this.retry.maxDelay);
            }
        }

        // Exponential backoff: baseDelay * (backoffMultiplier ^ attempt)
        const exponentialDelay = this.retry.baseDelay * Math.pow(this.retry.backoffMultiplier, attempt);

        // Add jitter (±20%) to prevent thundering herd
        const jitter = exponentialDelay * 0.2 * (Math.random() * 2 - 1);
        const delay = exponentialDelay + jitter;

        // Ensure non-negative delay and cap at maxDelay
        return Math.min(Math.max(delay, 0), this.retry.maxDelay);
    }

    /**
     * Sleep for a specified number of milliseconds
     * @param ms Milliseconds to sleep
     * @returns Promise that resolves after the delay
     * @protected
     */
    protected sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Prepare the request body for API calls
     *
     * Objects and arrays are JSON-serialized (setting the JSON content-type),
     * strings are passed through unchanged, and raw binary payloads
     * (`Uint8Array`/`ArrayBuffer`) are returned as-is so the caller controls the
     * content-type.
     *
     * @param body The request body - an object/array, string, raw binary payload, or undefined
     * @param headers The headers object to potentially modify the content-type
     * @returns The JSON string for objects/arrays, or the string/binary/undefined body unchanged
     * @protected
     */
    protected prepareBody(
        body: Record<string, JSONValue> | Array<JSONValue> | string | Uint8Array | ArrayBuffer | undefined,
        headers: Record<string, string>,
    ): string | Uint8Array | ArrayBuffer | undefined {
        if (body instanceof Uint8Array || body instanceof ArrayBuffer) {
            return body;
        }
        if (body && typeof body !== 'string') {
            headers['content-type'] = 'application/json';
            return JSON.stringify(body);
        }
        return body as string | undefined;
    }

    /**
     * Prepare headers for API requests
     *
     * @param headers Request-specific headers to prepare
     * @returns Headers object ready for the request
     * @protected
     */
    protected prepareHeaders(headers?: Record<string, string>): Record<string, string> {
        return {
            'user-agent': `MakeTypeScriptSDK/${VERSION}`,
            ...this.headers,
            authorization: `${isAPIKey(this.#token) ? 'Token' : 'Bearer'} ${this.#token}`,
            ...headers,
        };
    }

    /**
     * Prepare the full URL for API requests
     *
     * @param url The URL - can be relative or absolute
     * @param query Query parameters to append
     * @returns The complete URL ready for the request
     * @throws {TypeError} If a relative path contains a `.` or `..` segment, `#`, `\`, a control character, or a
     * leading or trailing space: URL parsing would rewrite it, moving the request to another route
     * @protected
     */
    protected prepareURL(url: string, query?: Record<string, QueryValue>): string {
        if (url.charAt(0) === '/') {
            if (url.charAt(1) === '/') {
                url = `${this.protocol}:${url}`;
            } else {
                // Endpoint methods build relative paths from identifiers; absolute URLs are taken as given.
                assertSafeRequestPath(url);
                url = `${this.protocol}://${this.zone}/api/v${this.version}${url}`;
            }
        }
        return this.prepareQuery(url, query);
    }

    /**
     * Add query parameters to a URL
     *
     * @param url The base URL
     * @param query Query parameters to append
     * @returns The URL with query parameters appended
     * @protected
     */
    protected prepareQuery(url: string, query?: Record<string, QueryValue>): string {
        if (!query) return url;
        return buildUrl(url, query);
    }

    /**
     * Execute the HTTP request
     *
     * Makes the actual fetch request with the provided URL and options.
     * This method can be overridden in subclasses for custom request handling.
     *
     * @param url The complete URL to request
     * @param options Fetch options including headers, body, and method
     * @returns Promise resolving to the Response object
     * @protected
     */
    protected async handleRequest(url: string, options?: RequestInit): Promise<Response> {
        return fetch(url, options);
    }

    /**
     * Handle API error responses
     *
     * Converts error responses into MakeError instances with proper error details.
     * This method processes the response body to extract error information.
     *
     * @param response The error response from the API
     * @returns Promise resolving to a MakeError instance
     * @protected
     */
    protected async handleError(response: Response): Promise<MakeError> {
        return await createMakeError(response);
    }

    /**
     * Handle successful API responses
     *
     * Parses the response based on the content-type header: JSON responses are
     * parsed as objects, binary responses (e.g. `image/*` or
     * `application/octet-stream`) as an ArrayBuffer, and everything else as text.
     *
     * @template T The expected response type
     * @param response The successful response from the API
     * @returns Promise resolving to the parsed response data
     * @protected
     */
    protected async handleResponse<T>(response: Response): Promise<T> {
        const contentType = response.headers.get('content-type');
        const isJsonType: boolean = Boolean(
            contentType === 'application/json' || contentType?.startsWith('application/json;'),
        ); //prevent application/jsonc to be parsed as json
        const isBinaryType: boolean = Boolean(
            contentType?.startsWith('image/') || contentType?.startsWith('application/octet-stream'),
        );

        if (isJsonType) {
            return (await response.json()) as T;
        }
        if (isBinaryType) {
            return (await response.arrayBuffer()) as T;
        }
        return (await response.text()) as T;
    }
}
