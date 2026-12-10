import type {
	IDataObject,
	IExecuteFunctions,
	IHookFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	IWebhookFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

const DEFAULT_BASE_URL = 'https://hourbun.com';
const MAX_PER_PAGE = 100;

export type HourbunContext =
	| IExecuteFunctions
	| IHookFunctions
	| ILoadOptionsFunctions
	| IWebhookFunctions;

export function normalizeBaseUrl(rawUrl: unknown): string {
	const value =
		typeof rawUrl === 'string' && rawUrl.trim().length > 0 ? rawUrl.trim() : DEFAULT_BASE_URL;
	return value.replace(/\/+$/, '');
}

export function extractResourceId(value: unknown): string {
	if (typeof value === 'string') {
		return value.trim();
	}
	if (value && typeof value === 'object' && 'value' in value) {
		const raw = (value as { value?: unknown }).value;
		return typeof raw === 'string' ? raw.trim() : String(raw ?? '').trim();
	}
	return '';
}

export function formatDateParam(value: unknown): string | undefined {
	if (typeof value !== 'string') {
		return undefined;
	}
	const trimmed = value.trim();
	if (trimmed.length === 0) {
		return undefined;
	}
	// If an ISO date-time string is provided (e.g. from a dateTime picker), extract YYYY-MM-DD.
	const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
	return match ? match[1] : trimmed;
}

export function cleanObject(input: IDataObject): IDataObject {
	const result: IDataObject = {};
	for (const [key, value] of Object.entries(input)) {
		if (value === undefined || value === null || value === '') {
			continue;
		}
		result[key] = value;
	}
	return result;
}

export async function hourbunApiRequest(
	this: HourbunContext,
	method: IHttpRequestMethods,
	endpoint: string,
	body?: IDataObject,
	qs?: IDataObject,
): Promise<IDataObject> {
	const credentials = await this.getCredentials('hourbunApi');
	const baseUrl = normalizeBaseUrl(credentials.baseUrl);

	const options: IHttpRequestOptions = {
		method,
		url: `${baseUrl}/api/v1${endpoint}`,
		json: true,
	};

	if (qs && Object.keys(qs).length > 0) {
		options.qs = qs;
	}

	if (body && Object.keys(body).length > 0) {
		options.body = body;
	}

	try {
		return (await this.helpers.httpRequestWithAuthentication.call(
			this,
			'hourbunApi',
			options,
		)) as IDataObject;
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject);
	}
}

export async function hourbunApiRequestAllPages(
	this: IExecuteFunctions,
	endpoint: string,
	qs: IDataObject,
	returnAll: boolean,
	limit = 50,
): Promise<IDataObject[]> {
	const items: IDataObject[] = [];
	let page = 1;

	while (true) {
		const remaining = returnAll ? MAX_PER_PAGE : Math.max(1, limit - items.length);
		const perPage = Math.min(MAX_PER_PAGE, remaining);

		const response = await hourbunApiRequest.call(this, 'GET', endpoint, undefined, {
			...qs,
			page,
			per_page: perPage,
		});

		const pageData = Array.isArray(response.data) ? (response.data as IDataObject[]) : [];
		items.push(...pageData);

		if (!returnAll && items.length >= limit) {
			return items.slice(0, limit);
		}

		const nextPage = response.next_page;
		if (typeof nextPage !== 'number' || nextPage <= page || pageData.length === 0) {
			break;
		}

		page = nextPage;
	}

	return items;
}
