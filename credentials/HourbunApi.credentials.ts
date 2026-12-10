import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class HourbunApi implements ICredentialType {
	name = 'hourbunApi';

	displayName = 'Hourbun API';

	icon: Icon = {
		light: 'file:../nodes/Hourbun/hourbun.svg',
		dark: 'file:../nodes/Hourbun/hourbun.dark.svg',
	};

	documentationUrl = 'https://hourbun.com/developers';

	properties: INodeProperties[] = [
		{
			displayName: 'API Token',
			name: 'apiToken',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'hb_...',
			description: 'Personal API token (starts with hb_). Create one in Hourbun at /app/api.',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			required: true,
			default: 'https://hourbun.com',
			placeholder: 'https://hourbun.com',
			description: 'Base URL of your Hourbun instance (without a trailing slash)',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiToken}}',
				Accept: 'application/json',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/api/v1/me',
			method: 'GET',
		},
	};
}
