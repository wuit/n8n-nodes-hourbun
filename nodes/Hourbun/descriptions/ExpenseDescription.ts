import type { INodeProperties } from 'n8n-workflow';

export const expenseOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['expense'],
			},
		},
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Create a new expense',
				action: 'Create an expense',
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete an expense',
				action: 'Delete an expense',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get an expense by ID',
				action: 'Get an expense',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many expenses within a date range',
				action: 'Get many expenses',
			},
		],
		default: 'getAll',
	},
];

export const expenseFields: INodeProperties[] = [
	// ----------------------------------
	//       expense: get, delete
	// ----------------------------------
	{
		displayName: 'Expense ID',
		name: 'expenseId',
		type: 'string',
		required: true,
		default: '',
		placeholder: '00000000-0000-0000-0000-000000000000',
		displayOptions: {
			show: {
				resource: ['expense'],
				operation: ['delete', 'get'],
			},
		},
		description: 'UUID of the expense',
	},

	// ----------------------------------
	//         expense: create
	// ----------------------------------
	{
		displayName: 'Project',
		name: 'projectId',
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		displayOptions: {
			show: {
				resource: ['expense'],
				operation: ['create'],
			},
		},
		description: 'The active project for this expense',
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				typeOptions: {
					searchListMethod: 'searchProjects',
					searchable: true,
				},
			},
			{
				displayName: 'ID',
				name: 'id',
				type: 'string',
				placeholder: '00000000-0000-0000-0000-000000000000',
			},
		],
	},
	{
		displayName: 'Amount',
		name: 'amount',
		type: 'number',
		required: true,
		typeOptions: { minValue: 0, numberPrecision: 2 },
		default: 0,
		displayOptions: {
			show: {
				resource: ['expense'],
				operation: ['create'],
			},
		},
		description: 'Expense amount in the project currency',
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['expense'],
				operation: ['create'],
			},
		},
		options: [
			{
				displayName: 'Billable',
				name: 'billable',
				type: 'boolean',
				default: true,
				description: 'Whether the expense is billable',
			},
			{
				displayName: 'Category Name or ID',
				name: 'categoryId',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getExpenseCategories',
				},
				default: '',
				description:
					'Expense category. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Currency',
				name: 'currency',
				type: 'string',
				default: '',
				placeholder: 'USD',
				description: 'Optional currency guard (must match the project currency if supplied)',
			},
			{
				displayName: 'Note',
				name: 'note',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				description: 'Optional note for the expense',
			},
			{
				displayName: 'Spent On',
				name: 'spentOn',
				type: 'string',
				default: '',
				placeholder: '2026-01-15',
				description: 'Expense date in YYYY-MM-DD format (defaults to workspace today)',
			},
		],
	},

	// ----------------------------------
	//         expense: getAll
	// ----------------------------------
	{
		displayName: 'From Date',
		name: 'from',
		type: 'string',
		required: true,
		default: '',
		placeholder: '2026-01-01',
		displayOptions: {
			show: {
				resource: ['expense'],
				operation: ['getAll'],
			},
		},
		description: 'Start date (inclusive) in YYYY-MM-DD format',
	},
	{
		displayName: 'To Date',
		name: 'to',
		type: 'string',
		required: true,
		default: '',
		placeholder: '2026-01-31',
		displayOptions: {
			show: {
				resource: ['expense'],
				operation: ['getAll'],
			},
		},
		description: 'End date (inclusive) in YYYY-MM-DD format (range at most 366 days)',
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		displayOptions: {
			show: {
				resource: ['expense'],
				operation: ['getAll'],
			},
		},
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		displayOptions: {
			show: {
				resource: ['expense'],
				operation: ['getAll'],
				returnAll: [false],
			},
		},
		description: 'Max number of results to return',
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: {
			show: {
				resource: ['expense'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Billable',
				name: 'billable',
				type: 'options',
				options: [
					{ name: 'Billable Only', value: 'true' },
					{ name: 'Non-Billable Only', value: 'false' },
				],
				default: 'true',
				description: 'Filter by billable flag',
			},
			{
				displayName: 'Category Name or ID',
				name: 'categoryId',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getExpenseCategories',
				},
				default: '',
				description:
					'Filter expenses by category. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Client Name or ID',
				name: 'clientId',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getClients',
				},
				default: '',
				description:
					'Filter expenses by client. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Member ID',
				name: 'memberId',
				type: 'string',
				default: '',
				placeholder: '00000000-0000-0000-0000-000000000000',
				description: 'Filter expenses by member UUID',
			},
			{
				displayName: 'Project Name or ID',
				name: 'projectId',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getProjects',
				},
				default: '',
				description:
					'Filter expenses by project. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'State',
				name: 'state',
				type: 'options',
				options: [
					{ name: 'Approved', value: 'approved' },
					{ name: 'Billed Elsewhere', value: 'billed_elsewhere' },
					{ name: 'Draft', value: 'draft' },
					{ name: 'Locked', value: 'locked' },
					{ name: 'Open', value: 'open' },
					{ name: 'Submitted', value: 'submitted' },
				],
				default: 'open',
				description: 'Filter by expense lock or billing state',
			},
		],
	},
];
