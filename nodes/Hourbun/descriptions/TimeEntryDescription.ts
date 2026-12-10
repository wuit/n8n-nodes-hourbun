import type { INodeProperties } from 'n8n-workflow';

export const timeEntryOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['timeEntry'],
			},
		},
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Create a new time entry',
				action: 'Create a time entry',
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete a time entry',
				action: 'Delete a time entry',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a time entry by ID',
				action: 'Get a time entry',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many time entries within a date range',
				action: 'Get many time entries',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Update an existing time entry',
				action: 'Update a time entry',
			},
		],
		default: 'getAll',
	},
];

export const timeEntryFields: INodeProperties[] = [
	// ----------------------------------
	//     timeEntry: get, update, delete
	// ----------------------------------
	{
		displayName: 'Time Entry ID',
		name: 'timeEntryId',
		type: 'string',
		required: true,
		default: '',
		placeholder: '00000000-0000-0000-0000-000000000000',
		displayOptions: {
			show: {
				resource: ['timeEntry'],
				operation: ['delete', 'get', 'update'],
			},
		},
		description: 'UUID of the time entry',
	},

	// ----------------------------------
	//         timeEntry: create
	// ----------------------------------
	{
		displayName: 'Project Task',
		name: 'projectTaskId',
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		displayOptions: {
			show: {
				resource: ['timeEntry'],
				operation: ['create'],
			},
		},
		description: 'The project task to track time against',
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				typeOptions: {
					searchListMethod: 'searchProjectTasks',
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
		displayName: 'Duration Type',
		name: 'durationType',
		type: 'options',
		options: [
			{ name: 'Duration in Seconds', value: 'durationSeconds' },
			{ name: 'Hours', value: 'hours' },
		],
		default: 'hours',
		displayOptions: {
			show: {
				resource: ['timeEntry'],
				operation: ['create'],
			},
		},
		description: 'Whether to specify duration in hours/shorthand or exact seconds',
	},
	{
		displayName: 'Hours',
		name: 'hours',
		type: 'string',
		required: true,
		default: '1',
		placeholder: '1.5',
		displayOptions: {
			show: {
				resource: ['timeEntry'],
				operation: ['create'],
				durationType: ['hours'],
			},
		},
		description: 'Duration as decimal hours or shorthand (e.g. 1.5, 2h, 1:30, 90m)',
	},
	{
		displayName: 'Duration Seconds',
		name: 'durationSeconds',
		type: 'number',
		required: true,
		typeOptions: { minValue: 1, maxValue: 86400 },
		default: 3600,
		displayOptions: {
			show: {
				resource: ['timeEntry'],
				operation: ['create'],
				durationType: ['durationSeconds'],
			},
		},
		description: 'Exact duration in whole seconds (1 to 86400)',
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['timeEntry'],
				operation: ['create'],
			},
		},
		options: [
			{
				displayName: 'Member ID',
				name: 'memberId',
				type: 'string',
				default: '',
				placeholder: '00000000-0000-0000-0000-000000000000',
				description: 'Teammate UUID whose time this token may change (defaults to token owner)',
			},
			{
				displayName: 'Notes',
				name: 'notes',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				description: 'Optional work notes for the time entry',
			},
			{
				displayName: 'Spent On',
				name: 'spentOn',
				type: 'string',
				default: '',
				placeholder: '2026-01-15',
				description: 'Entry date in YYYY-MM-DD format (defaults to workspace today)',
			},
			{
				displayName: 'Start Time',
				name: 'startTime',
				type: 'string',
				default: '',
				placeholder: '09:00',
				description: 'Optional workspace-local start time in 24-hour HH:MM format',
			},
		],
	},

	// ----------------------------------
	//         timeEntry: getAll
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
				resource: ['timeEntry'],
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
				resource: ['timeEntry'],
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
				resource: ['timeEntry'],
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
				resource: ['timeEntry'],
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
				resource: ['timeEntry'],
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
				displayName: 'Client Name or ID',
				name: 'clientId',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getClients',
				},
				default: '',
				description:
					'Filter entries by client. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Member ID',
				name: 'memberId',
				type: 'string',
				default: '',
				placeholder: '00000000-0000-0000-0000-000000000000',
				description: 'Filter entries by member UUID',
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
					'Filter entries by project. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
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
					{ name: 'Written Off', value: 'written_off' },
				],
				default: 'open',
				description: 'Filter by time entry lock or billing state',
			},
			{
				displayName: 'Task ID',
				name: 'taskId',
				type: 'string',
				default: '',
				placeholder: '00000000-0000-0000-0000-000000000000',
				description: 'Filter entries by workspace task UUID',
			},
		],
	},

	// ----------------------------------
	//         timeEntry: update
	// ----------------------------------
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['timeEntry'],
				operation: ['update'],
			},
		},
		options: [
			{
				displayName: 'Duration Seconds',
				name: 'durationSeconds',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 86400 },
				default: 3600,
				description: 'Exact duration in whole seconds (1 to 86400). Mutually exclusive with Hours.',
			},
			{
				displayName: 'Hours',
				name: 'hours',
				type: 'string',
				default: '',
				placeholder: '1.5',
				description:
					'Duration as decimal hours or shorthand (e.g. 1.5, 2h, 1:30). Mutually exclusive with Duration Seconds.',
			},
			{
				displayName: 'Notes',
				name: 'notes',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				description: 'Work notes for the time entry',
			},
			{
				displayName: 'Project Task Name or ID',
				name: 'projectTaskId',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getProjectTasks',
				},
				default: '',
				description:
					'Project task for the entry. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Spent On',
				name: 'spentOn',
				type: 'string',
				default: '',
				placeholder: '2026-01-15',
				description: 'Entry date in YYYY-MM-DD format',
			},
			{
				displayName: 'Start Time',
				name: 'startTime',
				type: 'string',
				default: '',
				placeholder: '09:00',
				description: 'Workspace-local start time in 24-hour HH:MM format',
			},
		],
	},
];
