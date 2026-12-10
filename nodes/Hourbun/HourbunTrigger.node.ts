import { createHmac, timingSafeEqual } from 'node:crypto';
import type {
	IDataObject,
	IHookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes } from 'n8n-workflow';

import { hourbunApiRequest } from './GenericFunctions';

const DEFAULT_SIGNATURE_TOLERANCE_SECONDS = 300;

interface HourbunWebhookRecord {
	id: string;
	url: string;
	events: string[];
	state: string;
	secret?: string;
}

function sameEventSet(a: string[], b: string[]): boolean {
	if (a.length !== b.length) {
		return false;
	}
	const sortedA = [...a].sort();
	const sortedB = [...b].sort();
	return sortedA.every((value, index) => value === sortedB[index]);
}

function getHeaderValue(headers: IDataObject, targetName: string): string | undefined {
	const lowerTarget = targetName.toLowerCase();
	for (const [key, value] of Object.entries(headers)) {
		if (key.toLowerCase() === lowerTarget) {
			if (typeof value === 'string') {
				return value;
			}
			if (Array.isArray(value) && typeof value[0] === 'string') {
				return value[0];
			}
		}
	}
	return undefined;
}

export function verifyHourbunSignature(
	signatureHeader: string,
	secret: string,
	rawBody: Buffer | string,
	nowSeconds = Math.floor(Date.now() / 1000),
	toleranceSeconds = DEFAULT_SIGNATURE_TOLERANCE_SECONDS,
): boolean {
	const parts: Record<string, string> = {};
	for (const segment of signatureHeader.split(',')) {
		const eqIndex = segment.indexOf('=');
		if (eqIndex === -1) {
			continue;
		}
		const key = segment.slice(0, eqIndex).trim();
		const value = segment.slice(eqIndex + 1).trim();
		if (key && value) {
			parts[key] = value;
		}
	}

	if (!parts.t || !parts.v1) {
		return false;
	}

	if (!/^\d+$/.test(parts.t)) {
		return false;
	}

	const timestamp = Number.parseInt(parts.t, 10);
	if (!Number.isSafeInteger(timestamp) || Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
		return false;
	}

	const bodyText = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody;
	const expected = createHmac('sha256', secret).update(`${timestamp}.${bodyText}`).digest('hex');

	const expectedBuf = Buffer.from(expected, 'utf8');
	const givenBuf = Buffer.from(parts.v1, 'utf8');

	if (expectedBuf.length !== givenBuf.length) {
		return false;
	}

	return timingSafeEqual(expectedBuf, givenBuf);
}

function isNotFoundError(error: unknown): boolean {
	if (!error || typeof error !== 'object') {
		return false;
	}
	const errObj = error as {
		httpCode?: string | number;
		statusCode?: number;
		cause?: { statusCode?: number };
	};
	return (
		String(errObj.httpCode) === '404' ||
		errObj.statusCode === 404 ||
		errObj.cause?.statusCode === 404
	);
}

export class HourbunTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Hourbun Trigger',
		name: 'hourbunTrigger',
		icon: { light: 'file:hourbun.svg', dark: 'file:hourbun.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["events"].join(", ")}}',
		description: 'Starts the workflow when Hourbun webhook events occur',
		defaults: {
			name: 'Hourbun Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'hourbunApi',
				required: true,
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				required: true,
				default: [],
				description: 'The Hourbun webhook events to listen for',
				options: [
					{
						name: 'Estimate Accepted',
						value: 'estimate.accepted',
						description: 'Triggered when an estimate is accepted',
					},
					{
						name: 'Estimate Declined',
						value: 'estimate.declined',
						description: 'Triggered when an estimate is declined',
					},
					{
						name: 'Expense Created',
						value: 'expense.created',
						description: 'Triggered when a new expense is created',
					},
					{
						name: 'Expense Deleted',
						value: 'expense.deleted',
						description: 'Triggered when an expense is deleted',
					},
					{
						name: 'Expense Updated',
						value: 'expense.updated',
						description: 'Triggered when an expense is updated',
					},
					{
						name: 'Invoice Issued',
						value: 'invoice.issued',
						description: 'Triggered when an invoice is issued',
					},
					{
						name: 'Invoice Paid',
						value: 'invoice.paid',
						description: 'Triggered when an invoice is paid',
					},
					{
						name: 'Time Entry Created',
						value: 'time_entry.created',
						description: 'Triggered when a new time entry is created',
					},
					{
						name: 'Time Entry Deleted',
						value: 'time_entry.deleted',
						description: 'Triggered when a time entry is deleted',
					},
					{
						name: 'Time Entry Updated',
						value: 'time_entry.updated',
						description: 'Triggered when a time entry is updated',
					},
				],
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const webhookData = this.getWorkflowStaticData('node');
				const webhookUrl = this.getNodeWebhookUrl('default');
				const events = this.getNodeParameter('events') as string[];

				const response = await hourbunApiRequest.call(this, 'GET', '/webhooks');
				const webhooks = Array.isArray(response.data)
					? (response.data as HourbunWebhookRecord[])
					: [];

				const existing = webhooks.find(
					(webhook) =>
						webhook.url === webhookUrl &&
						webhook.state === 'active' &&
						sameEventSet(webhook.events ?? [], events),
				);

				if (existing) {
					webhookData.webhookId = existing.id;
					return true;
				}

				return false;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const webhookData = this.getWorkflowStaticData('node');
				const webhookUrl = this.getNodeWebhookUrl('default');
				const events = this.getNodeParameter('events') as string[];

				const response = (await hourbunApiRequest.call(this, 'POST', '/webhooks', {
					url: webhookUrl,
					events,
				})) as unknown as HourbunWebhookRecord;

				if (!response.id) {
					return false;
				}

				webhookData.webhookId = response.id;
				if (response.secret) {
					webhookData.secret = response.secret;
				}

				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const webhookData = this.getWorkflowStaticData('node');
				const webhookId = webhookData.webhookId as string | undefined;

				if (!webhookId) {
					return true;
				}

				try {
					await hourbunApiRequest.call(
						this,
						'DELETE',
						`/webhooks/${encodeURIComponent(webhookId)}`,
					);
				} catch (error) {
					if (!isNotFoundError(error)) {
						throw error instanceof NodeApiError
							? error
							: new NodeApiError(this.getNode(), error as JsonObject);
					}
				}

				delete webhookData.webhookId;
				delete webhookData.secret;
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const req = this.getRequestObject() as { rawBody?: Buffer | string };
		const res = this.getResponseObject();
		const headers = this.getHeaderData() as IDataObject;
		const body = this.getBodyData() as IDataObject;
		const webhookData = this.getWorkflowStaticData('node');

		const secret = typeof webhookData.secret === 'string' ? webhookData.secret : undefined;
		const rawBody = req.rawBody;

		if (secret && rawBody !== undefined && rawBody !== null) {
			const signatureHeader = getHeaderValue(headers, 'hourbun-signature');
			if (!signatureHeader || !verifyHourbunSignature(signatureHeader, secret, rawBody)) {
				res.status(401).json({ error: 'Invalid Hourbun webhook signature' });
				return { noWebhookResponse: true };
			}
		}

		return {
			workflowData: [this.helpers.returnJsonArray(body)],
		};
	}
}
