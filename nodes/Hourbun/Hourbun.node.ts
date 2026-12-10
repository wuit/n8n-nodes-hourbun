import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodeListSearchItems,
	INodeListSearchResult,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import {
	cleanObject,
	extractResourceId,
	formatDateParam,
	hourbunApiRequest,
	hourbunApiRequestAllPages,
} from './GenericFunctions';
import { accountFields, accountOperations } from './descriptions/AccountDescription';
import { clientFields, clientOperations } from './descriptions/ClientDescription';
import { estimateFields, estimateOperations } from './descriptions/EstimateDescription';
import { expenseFields, expenseOperations } from './descriptions/ExpenseDescription';
import { invoiceFields, invoiceOperations } from './descriptions/InvoiceDescription';
import { projectFields, projectOperations } from './descriptions/ProjectDescription';
import { timeEntryFields, timeEntryOperations } from './descriptions/TimeEntryDescription';

interface HourbunProjectTask {
	project_task_id: string;
	name: string;
}

interface HourbunProject {
	id: string;
	name: string;
	client_name?: string;
	tasks?: HourbunProjectTask[];
}

interface HourbunClient {
	id: string;
	name: string;
}

interface HourbunExpenseCategory {
	id: string;
	name: string;
}

function toBooleanFilter(value: unknown): boolean | undefined {
	if (value === true || value === 'true') {
		return true;
	}
	if (value === false || value === 'false') {
		return false;
	}
	return undefined;
}

function buildClientPayload(fields: IDataObject): IDataObject {
	return cleanObject({
		name: fields.name,
		address: fields.address,
		currency: fields.currency,
		hourly_rate: fields.hourlyRate,
		payment_terms_days: fields.paymentTermsDays,
		payment_instructions: fields.paymentInstructions,
	});
}

function buildProjectPayload(fields: IDataObject): IDataObject {
	return cleanObject({
		client_id: fields.clientId,
		name: fields.name,
		billing: fields.billing,
		currency: fields.currency,
		hourly_rate: fields.hourlyRate,
		fee: fields.fee,
	});
}

export class Hourbun implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Hourbun',
		name: 'hourbun',
		icon: { light: 'file:hourbun.svg', dark: 'file:hourbun.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Track time, manage clients, projects, expenses, invoices, and estimates in Hourbun',
		defaults: {
			name: 'Hourbun',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [
			{
				name: 'hourbunApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Account', value: 'account' },
					{ name: 'Client', value: 'client' },
					{ name: 'Estimate', value: 'estimate' },
					{ name: 'Expense', value: 'expense' },
					{ name: 'Invoice', value: 'invoice' },
					{ name: 'Project', value: 'project' },
					{ name: 'Time Entry', value: 'timeEntry' },
				],
				default: 'timeEntry',
			},
			...accountOperations,
			...accountFields,
			...clientOperations,
			...clientFields,
			...projectOperations,
			...projectFields,
			...timeEntryOperations,
			...timeEntryFields,
			...expenseOperations,
			...expenseFields,
			...invoiceOperations,
			...invoiceFields,
			...estimateOperations,
			...estimateFields,
		],
	};

	methods = {
		loadOptions: {
			async getClients(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const response = await hourbunApiRequest.call(this, 'GET', '/clients', undefined, {
					status: 'active',
				});
				const clients = Array.isArray(response.data) ? (response.data as HourbunClient[]) : [];
				return clients.map((client) => ({
					name: client.name,
					value: client.id,
				}));
			},

			async getProjects(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const response = await hourbunApiRequest.call(this, 'GET', '/projects', undefined, {
					status: 'active',
				});
				const projects = Array.isArray(response.data) ? (response.data as HourbunProject[]) : [];
				return projects.map((project) => ({
					name: project.client_name ? `${project.client_name} - ${project.name}` : project.name,
					value: project.id,
				}));
			},

			async getProjectTasks(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const response = await hourbunApiRequest.call(this, 'GET', '/projects', undefined, {
					status: 'active',
				});
				const projects = Array.isArray(response.data) ? (response.data as HourbunProject[]) : [];
				const options: INodePropertyOptions[] = [];

				for (const project of projects) {
					const prefix = project.client_name
						? `${project.client_name} - ${project.name}`
						: project.name;
					for (const task of project.tasks ?? []) {
						options.push({
							name: `${prefix} / ${task.name}`,
							value: task.project_task_id,
						});
					}
				}

				return options;
			},

			async getExpenseCategories(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const response = await hourbunApiRequest.call(this, 'GET', '/expense_categories');
				const categories = Array.isArray(response.data)
					? (response.data as HourbunExpenseCategory[])
					: [];
				return categories.map((category) => ({
					name: category.name,
					value: category.id,
				}));
			},
		},

		listSearch: {
			async searchClients(
				this: ILoadOptionsFunctions,
				filter?: string,
			): Promise<INodeListSearchResult> {
				const qs: IDataObject = { status: 'active' };
				if (filter && filter.trim().length > 0) {
					qs.q = filter.trim();
				}
				const response = await hourbunApiRequest.call(this, 'GET', '/clients', undefined, qs);
				const clients = Array.isArray(response.data) ? (response.data as HourbunClient[]) : [];
				const results: INodeListSearchItems[] = clients.map((client) => ({
					name: client.name,
					value: client.id,
				}));
				return { results };
			},

			async searchProjects(
				this: ILoadOptionsFunctions,
				filter?: string,
			): Promise<INodeListSearchResult> {
				const qs: IDataObject = { status: 'active' };
				if (filter && filter.trim().length > 0) {
					qs.q = filter.trim();
				}
				const response = await hourbunApiRequest.call(this, 'GET', '/projects', undefined, qs);
				const projects = Array.isArray(response.data) ? (response.data as HourbunProject[]) : [];
				const results: INodeListSearchItems[] = projects.map((project) => ({
					name: project.client_name ? `${project.client_name} - ${project.name}` : project.name,
					value: project.id,
				}));
				return { results };
			},

			async searchProjectTasks(
				this: ILoadOptionsFunctions,
				filter?: string,
			): Promise<INodeListSearchResult> {
				const response = await hourbunApiRequest.call(this, 'GET', '/projects', undefined, {
					status: 'active',
				});
				const projects = Array.isArray(response.data) ? (response.data as HourbunProject[]) : [];
				const query = filter?.trim().toLowerCase() ?? '';
				const results: INodeListSearchItems[] = [];

				for (const project of projects) {
					const prefix = project.client_name
						? `${project.client_name} - ${project.name}`
						: project.name;
					for (const task of project.tasks ?? []) {
						const label = `${prefix} / ${task.name}`;
						if (!query || label.toLowerCase().includes(query)) {
							results.push({
								name: label,
								value: task.project_task_id,
							});
						}
					}
				}

				return { results };
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;

				let responseData: IDataObject | IDataObject[];

				if (resource === 'account') {
					if (operation === 'get') {
						responseData = await hourbunApiRequest.call(this, 'GET', '/me');
					} else {
						throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, {
							itemIndex: i,
						});
					}
				} else if (resource === 'client') {
					if (operation === 'create') {
						const name = this.getNodeParameter('name', i) as string;
						const additionalFields = this.getNodeParameter(
							'additionalFields',
							i,
							{},
						) as IDataObject;
						const body = buildClientPayload({ ...additionalFields, name });
						responseData = await hourbunApiRequest.call(this, 'POST', '/clients', body);
					} else if (operation === 'get') {
						const clientId = extractResourceId(this.getNodeParameter('clientId', i));
						responseData = await hourbunApiRequest.call(
							this,
							'GET',
							`/clients/${encodeURIComponent(clientId)}`,
						);
					} else if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
						const qs = cleanObject({
							status: filters.status,
							q: filters.q,
						});
						const response = await hourbunApiRequest.call(this, 'GET', '/clients', undefined, qs);
						const list = Array.isArray(response.data) ? (response.data as IDataObject[]) : [];
						if (returnAll) {
							responseData = list;
						} else {
							const limit = this.getNodeParameter('limit', i) as number;
							responseData = list.slice(0, limit);
						}
					} else if (operation === 'update') {
						const clientId = extractResourceId(this.getNodeParameter('clientId', i));
						const updateFields = this.getNodeParameter('updateFields', i, {}) as IDataObject;
						const body = buildClientPayload(updateFields);
						responseData = await hourbunApiRequest.call(
							this,
							'PATCH',
							`/clients/${encodeURIComponent(clientId)}`,
							body,
						);
					} else {
						throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, {
							itemIndex: i,
						});
					}
				} else if (resource === 'project') {
					if (operation === 'create') {
						const clientId = extractResourceId(this.getNodeParameter('clientId', i));
						const name = this.getNodeParameter('name', i) as string;
						const additionalFields = this.getNodeParameter(
							'additionalFields',
							i,
							{},
						) as IDataObject;
						const body = buildProjectPayload({ ...additionalFields, clientId, name });
						responseData = await hourbunApiRequest.call(this, 'POST', '/projects', body);
					} else if (operation === 'get') {
						const projectId = extractResourceId(this.getNodeParameter('projectId', i));
						responseData = await hourbunApiRequest.call(
							this,
							'GET',
							`/projects/${encodeURIComponent(projectId)}`,
						);
					} else if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
						const qs = cleanObject({
							status: filters.status,
							q: filters.q,
							client_id: filters.clientId,
						});
						const response = await hourbunApiRequest.call(this, 'GET', '/projects', undefined, qs);
						const list = Array.isArray(response.data) ? (response.data as IDataObject[]) : [];
						if (returnAll) {
							responseData = list;
						} else {
							const limit = this.getNodeParameter('limit', i) as number;
							responseData = list.slice(0, limit);
						}
					} else if (operation === 'update') {
						const projectId = extractResourceId(this.getNodeParameter('projectId', i));
						const updateFields = this.getNodeParameter('updateFields', i, {}) as IDataObject;
						const body = buildProjectPayload(updateFields);
						responseData = await hourbunApiRequest.call(
							this,
							'PATCH',
							`/projects/${encodeURIComponent(projectId)}`,
							body,
						);
					} else {
						throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, {
							itemIndex: i,
						});
					}
				} else if (resource === 'timeEntry') {
					if (operation === 'create') {
						const projectTaskId = extractResourceId(this.getNodeParameter('projectTaskId', i));
						const durationType = this.getNodeParameter('durationType', i) as string;
						const additionalFields = this.getNodeParameter(
							'additionalFields',
							i,
							{},
						) as IDataObject;

						const body: IDataObject = {
							project_task_id: projectTaskId,
						};

						if (durationType === 'durationSeconds') {
							body.duration_seconds = this.getNodeParameter('durationSeconds', i) as number;
						} else {
							body.hours = this.getNodeParameter('hours', i) as string;
						}

						Object.assign(
							body,
							cleanObject({
								spent_on: formatDateParam(additionalFields.spentOn),
								start_time: additionalFields.startTime,
								notes: additionalFields.notes,
								member_id: additionalFields.memberId,
							}),
						);

						responseData = await hourbunApiRequest.call(this, 'POST', '/time_entries', body);
					} else if (operation === 'delete') {
						const timeEntryId = (this.getNodeParameter('timeEntryId', i) as string).trim();
						responseData = await hourbunApiRequest.call(
							this,
							'DELETE',
							`/time_entries/${encodeURIComponent(timeEntryId)}`,
						);
					} else if (operation === 'get') {
						const timeEntryId = (this.getNodeParameter('timeEntryId', i) as string).trim();
						responseData = await hourbunApiRequest.call(
							this,
							'GET',
							`/time_entries/${encodeURIComponent(timeEntryId)}`,
						);
					} else if (operation === 'getAll') {
						const from = formatDateParam(this.getNodeParameter('from', i));
						const to = formatDateParam(this.getNodeParameter('to', i));
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = returnAll ? undefined : (this.getNodeParameter('limit', i) as number);
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;

						const qs = cleanObject({
							from,
							to,
							client_id: filters.clientId,
							project_id: filters.projectId,
							task_id: filters.taskId,
							member_id: filters.memberId,
							billable: toBooleanFilter(filters.billable),
							state: filters.state,
						});

						responseData = await hourbunApiRequestAllPages.call(
							this,
							'/time_entries',
							qs,
							returnAll,
							limit,
						);
					} else if (operation === 'update') {
						const timeEntryId = (this.getNodeParameter('timeEntryId', i) as string).trim();
						const updateFields = this.getNodeParameter('updateFields', i, {}) as IDataObject;

						const hasHours =
							typeof updateFields.hours === 'string' && updateFields.hours.trim().length > 0;
						const hasDurationSeconds =
							typeof updateFields.durationSeconds === 'number' && updateFields.durationSeconds > 0;

						if (hasHours && hasDurationSeconds) {
							throw new NodeOperationError(
								this.getNode(),
								'Provide either Hours or Duration Seconds, not both',
								{ itemIndex: i },
							);
						}

						const body = cleanObject({
							project_task_id: updateFields.projectTaskId,
							hours: hasHours ? updateFields.hours : undefined,
							duration_seconds: hasDurationSeconds ? updateFields.durationSeconds : undefined,
							spent_on: formatDateParam(updateFields.spentOn),
							start_time: updateFields.startTime,
							notes: updateFields.notes,
						});

						responseData = await hourbunApiRequest.call(
							this,
							'PATCH',
							`/time_entries/${encodeURIComponent(timeEntryId)}`,
							body,
						);
					} else {
						throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, {
							itemIndex: i,
						});
					}
				} else if (resource === 'expense') {
					if (operation === 'create') {
						const projectId = extractResourceId(this.getNodeParameter('projectId', i));
						const amount = this.getNodeParameter('amount', i) as number;
						const additionalFields = this.getNodeParameter(
							'additionalFields',
							i,
							{},
						) as IDataObject;

						const body = cleanObject({
							project_id: projectId,
							amount,
							category_id: additionalFields.categoryId,
							spent_on: formatDateParam(additionalFields.spentOn),
							billable: additionalFields.billable,
							note: additionalFields.note,
							currency: additionalFields.currency,
						});

						responseData = await hourbunApiRequest.call(this, 'POST', '/expenses', body);
					} else if (operation === 'delete') {
						const expenseId = (this.getNodeParameter('expenseId', i) as string).trim();
						responseData = await hourbunApiRequest.call(
							this,
							'DELETE',
							`/expenses/${encodeURIComponent(expenseId)}`,
						);
					} else if (operation === 'get') {
						const expenseId = (this.getNodeParameter('expenseId', i) as string).trim();
						responseData = await hourbunApiRequest.call(
							this,
							'GET',
							`/expenses/${encodeURIComponent(expenseId)}`,
						);
					} else if (operation === 'getAll') {
						const from = formatDateParam(this.getNodeParameter('from', i));
						const to = formatDateParam(this.getNodeParameter('to', i));
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = returnAll ? undefined : (this.getNodeParameter('limit', i) as number);
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;

						const qs = cleanObject({
							from,
							to,
							client_id: filters.clientId,
							project_id: filters.projectId,
							category_id: filters.categoryId,
							member_id: filters.memberId,
							billable: toBooleanFilter(filters.billable),
							state: filters.state,
						});

						responseData = await hourbunApiRequestAllPages.call(
							this,
							'/expenses',
							qs,
							returnAll,
							limit,
						);
					} else {
						throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, {
							itemIndex: i,
						});
					}
				} else if (resource === 'invoice') {
					if (operation === 'get') {
						const invoiceId = (this.getNodeParameter('invoiceId', i) as string).trim();
						responseData = await hourbunApiRequest.call(
							this,
							'GET',
							`/invoices/${encodeURIComponent(invoiceId)}`,
						);
					} else if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = returnAll ? undefined : (this.getNodeParameter('limit', i) as number);
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;

						const qs = cleanObject({
							status: filters.status,
							client_id: filters.clientId,
							from: formatDateParam(filters.from),
							to: formatDateParam(filters.to),
						});

						responseData = await hourbunApiRequestAllPages.call(
							this,
							'/invoices',
							qs,
							returnAll,
							limit,
						);
					} else {
						throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, {
							itemIndex: i,
						});
					}
				} else if (resource === 'estimate') {
					if (operation === 'get') {
						const estimateId = (this.getNodeParameter('estimateId', i) as string).trim();
						responseData = await hourbunApiRequest.call(
							this,
							'GET',
							`/estimates/${encodeURIComponent(estimateId)}`,
						);
					} else if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = returnAll ? undefined : (this.getNodeParameter('limit', i) as number);
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;

						const qs = cleanObject({
							status: filters.status,
							client_id: filters.clientId,
						});

						responseData = await hourbunApiRequestAllPages.call(
							this,
							'/estimates',
							qs,
							returnAll,
							limit,
						);
					} else {
						throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, {
							itemIndex: i,
						});
					}
				} else {
					throw new NodeOperationError(this.getNode(), `Unsupported resource: ${resource}`, {
						itemIndex: i,
					});
				}

				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(responseData),
					{ itemData: { item: i } },
				);
				returnData.push(...executionData);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				if (error instanceof NodeApiError) {
					throw new NodeApiError(this.getNode(), error as unknown as JsonObject, {
						itemIndex: i,
					});
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
