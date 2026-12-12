import nodemailer from 'nodemailer';
import {SMTP_CONFIG, MAIL_FROM} from '../configs/basics.ts';

const transport = nodemailer.createTransport({
	host: SMTP_CONFIG.host,
	port: SMTP_CONFIG.port,
	secure: SMTP_CONFIG.secure,
	requireTLS: true,
	connectionTimeout: 5000,
	greetingTimeout: 5000,
	socketTimeout: 10000,
	auth: {
		user: SMTP_CONFIG.user,
		pass: SMTP_CONFIG.pass,
	},
	tls: {
		rejectUnauthorized: true,
		minVersion: 'TLSv1.2',
	},
});

export const sendMail = async (to: string, subject: string, text: string) => {
	await transport.sendMail({from: MAIL_FROM, to, subject, text});
};
