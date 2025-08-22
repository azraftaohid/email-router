import { nanoid } from "nanoid";

function sanitize(input: string) {
	return input.replace(/\W/g, "_"); // replace anything that isn't a word character (alphanumeric and underscore)
}

/**
 * Format as YYYYMMDDTHHMMSS
 *
 * @param input A date
 * @returns A timestamp string
 */
function timestamp(input: Date) {
	return `${input.getFullYear()}${input.getMonth() + 1}${input.getDate()}`
		+ `T${input.getHours()}${input.getMinutes()}${input.getSeconds()}`;
}

export default {
	async email(message, env, ctx) {
		if (env.ENABLE_FORWARD !== "false") { // true by default
			const forwardAddresses = env.FORWARD_ADDRESSES.split(",");

			for (const address of forwardAddresses) {
				try {
					await message.forward(address);
					console.log(`Email from ${message.from} and to ${message.to} forwarded to ${address} successfully.`);
					return;
				} catch (error) {
					console.error(`Email from ${message.from} and to ${message.to} failed to forward to ${address}:`, error);
				}
			}

			message.setReject("None of the routing addresses accepted this email.");
		}

		console.log("Saving to R2.");

		const eml = message.raw;
		const folder = timestamp(new Date()) + "_" + sanitize(message.from).substring(0, 60) + "_" + nanoid(6);
		const key = `${folder}/raw.eml`;

		await env.DEADLETTER.put(key, eml, {
			httpMetadata: { contentType: "message/rfc822" },
		});

		console.log("Email saved to R2:", key);
	}
} satisfies ExportedHandler<Env>;
