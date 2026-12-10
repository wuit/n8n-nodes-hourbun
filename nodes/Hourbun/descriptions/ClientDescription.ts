import type { INodeProperties } from 'n8n-workflow';

const paymentTermsOptions = [
	{ name: 'Net 7', value: 7 },
	{ name: 'Net 14', value: 14 },
	{ name: 'Net 15', value: 15 },
	{ name: 'Net 30', value: 30 },
	{ name: 'Net 45', value: 45 },
	{ name: 'Net 60', value: 60 },
	{ name: 'Upon Receipt', value: 0 },
];

export const clientOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['client'],
			},
		},
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Create a new client',
				action: 'Create a client',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a client by ID',
				action: 'Get a client',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many clients',
				action: 'Get many clients',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Update an existing client',
				action: 'Update a client',
			},
		],
		default: 'getAll',
	},
];

export const clientFields: INodeProperties[] = [
	// ----------------------------------
	//         client: get, update
	// ----------------------------------
	{
		displayName: 'Client',
		name: 'clientId',
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		displayOptions: {
			show: {
				resource: ['client'],
				operation: ['get', 'update'],
			},
		},
		description: 'The client to operate on',
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				typeOptions: {
					searchListMethod: 'searchClients',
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

	// ----------------------------------
	//         client: create
	// ----------------------------------
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		displayOptions: {
			show: {
				resource: ['client'],
				operation: ['create'],
			},
		},
		description: 'Display name for the client (unique per workspace)',
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['client'],
				operation: ['create'],
			},
		},
		options: [
			{
				displayName: 'Address',
				name: 'address',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				description: 'Billing address shown on invoices and estimates',
			},
			{
				displayName: 'Currency',
				name: 'currency',
				type: 'string',
				default: '',
				placeholder: 'USD',
				description: 'ISO 4217 currency code (defaults to workspace currency)',
			},
			{
				displayName: 'Hourly Rate',
				name: 'hourlyRate',
				type: 'number',
				typeOptions: { minValue: 0, numberPrecision: 2 },
				default: 0,
				description: 'Default hourly rate for client projects',
			},
			{
				displayName: 'Payment Instructions',
				name: 'paymentInstructions',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				description: 'Payment instructions shown on invoices',
			},
			{
				displayName: 'Payment Terms',
				name: 'paymentTermsDays',
				type: 'options',
				options: paymentTermsOptions,
				default: 30,
				description: 'Preset payment terms in days',
			},
		],
	},

	// ----------------------------------
	//         client: getAll
	// ----------------------------------
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		displayOptions: {
			show: {
				resource: ['client'],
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
				resource: ['client'],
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
				resource: ['client'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Search Query',
				name: 'q',
				type: 'string',
				default: '',
				description: 'Case-insensitive substring search filter',
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Active', value: 'active' },
					{ name: 'All', value: 'all' },
					{ name: 'Archived', value: 'archived' },
				],
				default: 'active',
				description: 'Filter clients by archive status',
			},
		],
	},

	// ----------------------------------
	//         client: update
	// ----------------------------------
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['client'],
				operation: ['update'],
			},
		},
		options: [
			{
				displayName: 'Address',
				name: 'address',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				description: 'Billing address shown on invoices and estimates',
			},
			{
				displayName: 'Currency',
				name: 'currency',
				type: 'string',
				default: '',
				placeholder: 'USD',
				description: 'ISO 4217 currency code',
			},
			{
				displayName: 'Hourly Rate',
				name: 'hourlyRate',
				type: 'number',
				typeOptions: { minValue: 0, numberPrecision: 2 },
				default: 0,
				description: 'Default hourly rate for client projects',
			},
			{
				displayName: 'Name',
				name: 'name',
				type: 'string',
				default: '',
				description: 'Display name for the client (unique per workspace)',
			},
			{
				displayName: 'Payment Instructions',
				name: 'paymentInstructions',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				description: 'Payment instructions shown on invoices',
			},
			{
				displayName: 'Payment Terms',
				name: 'paymentTermsDays',
				type: 'options',
				options: paymentTermsOptions,
				default: 30,
				description: 'Preset payment terms in days',
			},
		],
	},
];
