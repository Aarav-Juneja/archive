export interface PortalMail {
	messages: PortalMessage[];
	totalCount: number;
}

export interface PortalMessage {
	id: string;
	subject: string;
	body?: string;
	sentAt: string;
	sentAtLong: string;
	from: {
		name: string;
		type: string;
	};
	to: Array<{ name: string; type: string }>;
	attachments: Array<{ id: string; name: string }>;
}
