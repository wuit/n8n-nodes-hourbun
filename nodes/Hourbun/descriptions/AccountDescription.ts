import type { INodeProperties } from 'n8n-workflow';

export const accountOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['account'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get details for the authenticated workspace, member, and token',
				action: 'Get account details',
			},
		],
		default: 'get',
	},
];

export const accountFields: INodeProperties[] = [];
