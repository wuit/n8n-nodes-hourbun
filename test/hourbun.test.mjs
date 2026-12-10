import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';

const require = createRequire(import.meta.url);
const { HourbunApi } = require('../dist/credentials/HourbunApi.credentials.js');
const { Hourbun } = require('../dist/nodes/Hourbun/Hourbun.node.js');
const {
	HourbunTrigger,
	verifyHourbunSignature,
} = require('../dist/nodes/Hourbun/HourbunTrigger.node.js');

function createExecuteContext({
	params,
	items = [{ json: {} }],
	credentials = { apiToken: 'hb_test_token', baseUrl: 'https://hourbun.com/' },
	httpHandler,
	continueOnFail = false,
}) {
	const requests = [];
	const node = {
		id: 'test-node-id',
		name: 'Hourbun',
		type: 'n8n-nodes-hourbun.hourbun',
		typeVersion: 1,
		position: [0, 0],
		parameters: {},
	};

	const context = {
		getInputData: () => items,
		getNode: () => node,
		getCredentials: async (name) => {
			assert.equal(name, 'hourbunApi');
			return credentials;
		},
		getNodeParameter: (name, itemIndex, fallback) => {
			const source = typeof params === 'function' ? params(itemIndex) : params;
			return name in source ? source[name] : fallback;
		},
		continueOnFail: () => continueOnFail,
		helpers: {
			httpRequestWithAuthentication: async function (credName, options) {
				assert.equal(credName, 'hourbunApi');
				requests.push(options);
				return httpHandler(options, requests.length);
			},
			returnJsonArray: (data) => {
				const arr = Array.isArray(data) ? data : [data];
				return arr.map((entry) => ({ json: entry }));
			},
			constructExecutionMetaData: (executionData, { itemData }) =>
				executionData.map((entry) => ({ ...entry, pairedItem: itemData })),
		},
	};

	return { context, requests };
}

describe('HourbunApi credentials', () => {
	it('defines expected metadata, password token, bearer auth, and /api/v1/me test', () => {
		const cred = new HourbunApi();
		assert.equal(cred.name, 'hourbunApi');
		assert.equal(cred.displayName, 'Hourbun API');
		assert.equal(cred.documentationUrl, 'https://hourbun.com/developers');

		const apiTokenField = cred.properties.find((p) => p.name === 'apiToken');
		const baseUrlField = cred.properties.find((p) => p.name === 'baseUrl');
		assert.equal(apiTokenField.typeOptions.password, true);
		assert.equal(apiTokenField.required, true);
		assert.equal(baseUrlField.default, 'https://hourbun.com');

		assert.deepEqual(cred.authenticate, {
			type: 'generic',
			properties: {
				headers: {
					Authorization: '=Bearer {{$credentials.apiToken}}',
					Accept: 'application/json',
				},
			},
		});
		assert.deepEqual(cred.test, {
			request: {
				baseURL: '={{$credentials.baseUrl}}',
				url: '/api/v1/me',
				method: 'GET',
			},
		});
	});
});

describe('Hourbun action node', () => {
	const node = new Hourbun();

	it('is usable as an AI tool and exposes all expected resources', () => {
		assert.equal(node.description.name, 'hourbun');
		assert.equal(node.description.usableAsTool, true);
		const resourceProp = node.description.properties.find((p) => p.name === 'resource');
		const values = resourceProp.options.map((o) => o.value).sort();
		assert.deepEqual(values, [
			'account',
			'client',
			'estimate',
			'expense',
			'invoice',
			'project',
			'timeEntry',
		]);
	});

	it('executes Account:get against GET /api/v1/me and trims trailing slash from baseUrl', async () => {
		const { context, requests } = createExecuteContext({
			params: { resource: 'account', operation: 'get' },
			httpHandler: async () => ({
				workspace: { id: 'ws-1', name: 'Acme' },
				member: { id: 'm-1', role: 'owner' },
			}),
		});

		const result = await node.execute.call(context);
		assert.equal(requests.length, 1);
		assert.equal(requests[0].method, 'GET');
		assert.equal(requests[0].url, 'https://hourbun.com/api/v1/me');
		assert.equal(result[0][0].json.workspace.name, 'Acme');
		assert.deepEqual(result[0][0].pairedItem, { item: 0 });
	});

	it('executes Client:create and Client:update with snake_case body fields', async () => {
		const { context, requests } = createExecuteContext({
			params: {
				resource: 'client',
				operation: 'create',
				name: 'Globex Corp',
				additionalFields: {
					currency: 'AUD',
					hourlyRate: 180,
					paymentTermsDays: 14,
					address: '123 Collins St',
					paymentInstructions: 'Bank transfer',
				},
			},
			httpHandler: async () => ({ id: 'c-1', name: 'Globex Corp' }),
		});

		await node.execute.call(context);
		assert.equal(requests[0].method, 'POST');
		assert.equal(requests[0].url, 'https://hourbun.com/api/v1/clients');
		assert.deepEqual(requests[0].body, {
			name: 'Globex Corp',
			currency: 'AUD',
			hourly_rate: 180,
			payment_terms_days: 14,
			address: '123 Collins St',
			payment_instructions: 'Bank transfer',
		});

		const updateRun = createExecuteContext({
			params: {
				resource: 'client',
				operation: 'update',
				clientId: { mode: 'list', value: 'c-1' },
				updateFields: { name: 'Globex International', paymentTermsDays: 30 },
			},
			httpHandler: async () => ({ id: 'c-1', name: 'Globex International' }),
		});
		await node.execute.call(updateRun.context);
		assert.equal(updateRun.requests[0].method, 'PATCH');
		assert.equal(updateRun.requests[0].url, 'https://hourbun.com/api/v1/clients/c-1');
		assert.deepEqual(updateRun.requests[0].body, {
			name: 'Globex International',
			payment_terms_days: 30,
		});
	});

	it('executes Project:create and Project:getAll with filters and limit', async () => {
		const createRun = createExecuteContext({
			params: {
				resource: 'project',
				operation: 'create',
				clientId: { mode: 'id', value: 'c-1' },
				name: 'Website Redesign',
				additionalFields: { billing: 'fixed_fee', fee: 12000, currency: 'USD' },
			},
			httpHandler: async () => ({ id: 'p-1', name: 'Website Redesign' }),
		});
		await node.execute.call(createRun.context);
		assert.equal(createRun.requests[0].method, 'POST');
		assert.equal(createRun.requests[0].url, 'https://hourbun.com/api/v1/projects');
		assert.deepEqual(createRun.requests[0].body, {
			client_id: 'c-1',
			name: 'Website Redesign',
			billing: 'fixed_fee',
			fee: 12000,
			currency: 'USD',
		});

		const listRun = createExecuteContext({
			params: {
				resource: 'project',
				operation: 'getAll',
				returnAll: false,
				limit: 1,
				filters: { clientId: 'c-1', status: 'active', q: 'web' },
			},
			httpHandler: async () => ({
				data: [
					{ id: 'p-1', name: 'Website Redesign' },
					{ id: 'p-2', name: 'Web App' },
				],
				default_project_task_id: 'pt-1',
			}),
		});
		const listRes = await node.execute.call(listRun.context);
		assert.deepEqual(listRun.requests[0].qs, {
			client_id: 'c-1',
			status: 'active',
			q: 'web',
		});
		assert.equal(listRes[0].length, 1);
		assert.equal(listRes[0][0].json.id, 'p-1');
	});

	it('paginates TimeEntry:getAll across next_page when returnAll is true', async () => {
		const { context, requests } = createExecuteContext({
			params: {
				resource: 'timeEntry',
				operation: 'getAll',
				from: '2026-01-01T00:00:00.000Z',
				to: '2026-01-31',
				returnAll: true,
				filters: { billable: 'true', state: 'open', projectId: 'p-1' },
			},
			httpHandler: async (opts) => {
				if (opts.qs.page === 1) {
					return {
						data: [{ id: 'te-1' }, { id: 'te-2' }],
						page: 1,
						per_page: 100,
						next_page: 2,
					};
				}
				return {
					data: [{ id: 'te-3' }],
					page: 2,
					per_page: 100,
					next_page: null,
				};
			},
		});

		const result = await node.execute.call(context);
		assert.equal(requests.length, 2);
		assert.deepEqual(requests[0].qs, {
			from: '2026-01-01',
			to: '2026-01-31',
			billable: true,
			state: 'open',
			project_id: 'p-1',
			page: 1,
			per_page: 100,
		});
		assert.equal(requests[1].qs.page, 2);
		assert.deepEqual(
			result[0].map((item) => item.json.id),
			['te-1', 'te-2', 'te-3'],
		);
	});

	it('creates TimeEntry with either hours or duration_seconds and rejects both on update', async () => {
		const hoursRun = createExecuteContext({
			params: {
				resource: 'timeEntry',
				operation: 'create',
				projectTaskId: { mode: 'id', value: 'pt-1' },
				durationType: 'hours',
				hours: '1.5',
				additionalFields: { spentOn: '2026-01-15', startTime: '09:30', notes: 'API work' },
			},
			httpHandler: async () => ({ id: 'te-1' }),
		});
		await node.execute.call(hoursRun.context);
		assert.deepEqual(hoursRun.requests[0].body, {
			project_task_id: 'pt-1',
			hours: '1.5',
			spent_on: '2026-01-15',
			start_time: '09:30',
			notes: 'API work',
		});

		const secondsRun = createExecuteContext({
			params: {
				resource: 'timeEntry',
				operation: 'create',
				projectTaskId: { mode: 'id', value: 'pt-1' },
				durationType: 'durationSeconds',
				durationSeconds: 5400,
				additionalFields: {},
			},
			httpHandler: async () => ({ id: 'te-2' }),
		});
		await node.execute.call(secondsRun.context);
		assert.deepEqual(secondsRun.requests[0].body, {
			project_task_id: 'pt-1',
			duration_seconds: 5400,
		});

		const invalidUpdate = createExecuteContext({
			params: {
				resource: 'timeEntry',
				operation: 'update',
				timeEntryId: 'te-1',
				updateFields: { hours: '1.5', durationSeconds: 5400 },
			},
			httpHandler: async () => ({}),
		});
		await assert.rejects(() => node.execute.call(invalidUpdate.context), /not both/i);
	});

	it('executes Expense, Invoice, and Estimate operations', async () => {
		const expCreate = createExecuteContext({
			params: {
				resource: 'expense',
				operation: 'create',
				projectId: { mode: 'id', value: 'p-1' },
				amount: 42.5,
				additionalFields: {
					categoryId: 'cat-1',
					spentOn: '2026-02-01',
					billable: false,
					note: 'Domain renewal',
					currency: 'USD',
				},
			},
			httpHandler: async () => ({ id: 'ex-1' }),
		});
		await node.execute.call(expCreate.context);
		assert.equal(expCreate.requests[0].url, 'https://hourbun.com/api/v1/expenses');
		assert.deepEqual(expCreate.requests[0].body, {
			project_id: 'p-1',
			amount: 42.5,
			category_id: 'cat-1',
			spent_on: '2026-02-01',
			billable: false,
			note: 'Domain renewal',
			currency: 'USD',
		});

		const invList = createExecuteContext({
			params: {
				resource: 'invoice',
				operation: 'getAll',
				returnAll: false,
				limit: 25,
				filters: { status: 'overdue', clientId: 'c-1', from: '2026-01-01', to: '2026-03-01' },
			},
			httpHandler: async () => ({
				data: [{ id: 'inv-1' }],
				page: 1,
				per_page: 25,
				next_page: null,
			}),
		});
		await node.execute.call(invList.context);
		assert.equal(invList.requests[0].url, 'https://hourbun.com/api/v1/invoices');
		assert.deepEqual(invList.requests[0].qs, {
			status: 'overdue',
			client_id: 'c-1',
			from: '2026-01-01',
			to: '2026-03-01',
			page: 1,
			per_page: 25,
		});

		const estGet = createExecuteContext({
			params: {
				resource: 'estimate',
				operation: 'get',
				estimateId: 'est-99',
			},
			httpHandler: async () => ({ id: 'est-99', status: 'accepted' }),
		});
		const estRes = await node.execute.call(estGet.context);
		assert.equal(estGet.requests[0].url, 'https://hourbun.com/api/v1/estimates/est-99');
		assert.equal(estRes[0][0].json.status, 'accepted');
	});

	it('loads dynamic project tasks via searchProjectTasks', async () => {
		const { context } = createExecuteContext({
			params: {},
			httpHandler: async () => ({
				data: [
					{
						id: 'p-1',
						name: 'Website',
						client_name: 'Acme',
						tasks: [
							{ project_task_id: 'pt-1', name: 'Design' },
							{ project_task_id: 'pt-2', name: 'Engineering' },
						],
					},
				],
			}),
		});

		const all = await node.methods.listSearch.searchProjectTasks.call(context);
		assert.deepEqual(all.results, [
			{ name: 'Acme - Website / Design', value: 'pt-1' },
			{ name: 'Acme - Website / Engineering', value: 'pt-2' },
		]);

		const filtered = await node.methods.listSearch.searchProjectTasks.call(context, 'eng');
		assert.deepEqual(filtered.results, [{ name: 'Acme - Website / Engineering', value: 'pt-2' }]);
	});
});

describe('HourbunTrigger node', () => {
	const trigger = new HourbunTrigger();

	it('verifies Hourbun-Signature HMAC-SHA256 headers accurately', () => {
		const secret = 'whsec_test_12345';
		const rawBody = JSON.stringify({ id: 'evt-1', type: 'invoice.paid', data: { id: 'inv-1' } });
		const ts = 1770000000;
		const digest = createHmac('sha256', secret).update(`${ts}.${rawBody}`).digest('hex');
		const header = `t=${ts},v1=${digest}`;

		assert.equal(verifyHourbunSignature(header, secret, rawBody, ts + 10), true);
		assert.equal(verifyHourbunSignature(header, secret, Buffer.from(rawBody), ts + 10), true);
		assert.equal(verifyHourbunSignature(header, 'wrong_secret', rawBody, ts + 10), false);
		assert.equal(verifyHourbunSignature(header, secret, `${rawBody} `, ts + 10), false);
		assert.equal(verifyHourbunSignature(header, secret, rawBody, ts + 400), false);
		assert.equal(verifyHourbunSignature('invalid', secret, rawBody, ts), false);
	});

	it('manages webhook lifecycle (checkExists, create, delete)', async () => {
		const staticData = {};
		const requests = [];
		const webhookUrl = 'https://n8n.example.com/webhook/hourbun-1';
		const events = ['invoice.paid', 'time_entry.created'];

		let remoteWebhooks = [];
		const hookContext = {
			getWorkflowStaticData: () => staticData,
			getNodeWebhookUrl: () => webhookUrl,
			getNodeParameter: (name) => (name === 'events' ? events : undefined),
			getCredentials: async () => ({ apiToken: 'hb_tok', baseUrl: 'https://hourbun.com' }),
			getNode: () => ({ name: 'Hourbun Trigger', type: 'n8n-nodes-hourbun.hourbunTrigger' }),
			helpers: {
				httpRequestWithAuthentication: async (_cred, opts) => {
					requests.push(opts);
					if (opts.method === 'GET' && opts.url.endsWith('/webhooks')) {
						return { data: remoteWebhooks };
					}
					if (opts.method === 'POST' && opts.url.endsWith('/webhooks')) {
						const created = {
							id: 'wh-1',
							url: opts.body.url,
							events: opts.body.events,
							state: 'active',
							secret: 'whsec_generated',
						};
						remoteWebhooks = [created];
						return created;
					}
					if (opts.method === 'DELETE' && opts.url.endsWith('/webhooks/wh-1')) {
						remoteWebhooks = [];
						return { id: 'wh-1', deleted: true };
					}
					throw new Error(`Unexpected request: ${opts.method} ${opts.url}`);
				},
			},
		};

		assert.equal(await trigger.webhookMethods.default.checkExists.call(hookContext), false);
		assert.equal(await trigger.webhookMethods.default.create.call(hookContext), true);
		assert.equal(staticData.webhookId, 'wh-1');
		assert.equal(staticData.secret, 'whsec_generated');

		// Now checkExists should match even if event order differs
		remoteWebhooks[0].events = ['time_entry.created', 'invoice.paid'];
		assert.equal(await trigger.webhookMethods.default.checkExists.call(hookContext), true);

		assert.equal(await trigger.webhookMethods.default.delete.call(hookContext), true);
		assert.equal(staticData.webhookId, undefined);
		assert.equal(staticData.secret, undefined);
	});

	it('accepts valid signed webhooks, rejects invalid signatures, and handles missing rawBody gently', async () => {
		const secret = 'whsec_live';
		const payload = { id: 'evt-1', type: 'time_entry.created', data: { id: 'te-1' } };
		const rawBody = JSON.stringify(payload);
		const now = Math.floor(Date.now() / 1000);
		const validSig = `t=${now},v1=${createHmac('sha256', secret).update(`${now}.${rawBody}`).digest('hex')}`;

		const makeWebhookCtx = ({ headerSig, rawBodyVal, storedSecret }) => {
			let statusCode = 200;
			let sentBody;
			return {
				getStatus: () => ({ statusCode, sentBody }),
				ctx: {
					getRequestObject: () => ({ rawBody: rawBodyVal }),
					getResponseObject: () => ({
						status: (code) => {
							statusCode = code;
							return {
								json: (data) => {
									sentBody = data;
								},
							};
						},
					}),
					getHeaderData: () => (headerSig ? { 'hourbun-signature': headerSig } : {}),
					getBodyData: () => payload,
					getWorkflowStaticData: () => (storedSecret ? { secret: storedSecret } : {}),
					helpers: {
						returnJsonArray: (data) => [{ json: data }],
					},
				},
			};
		};

		const valid = makeWebhookCtx({
			headerSig: validSig,
			rawBodyVal: rawBody,
			storedSecret: secret,
		});
		const validRes = await trigger.webhook.call(valid.ctx);
		assert.equal(validRes.workflowData[0][0].json.id, 'evt-1');

		const invalid = makeWebhookCtx({
			headerSig: `t=${now},v1=0000`,
			rawBodyVal: rawBody,
			storedSecret: secret,
		});
		const invalidRes = await trigger.webhook.call(invalid.ctx);
		assert.equal(invalidRes.noWebhookResponse, true);
		assert.equal(invalid.getStatus().statusCode, 401);

		const noRawBody = makeWebhookCtx({
			headerSig: undefined,
			rawBodyVal: undefined,
			storedSecret: secret,
		});
		const noRawBodyRes = await trigger.webhook.call(noRawBody.ctx);
		assert.equal(noRawBodyRes.workflowData[0][0].json.id, 'evt-1');
	});
});
