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

/**
 * Forwards an email message to one or more destination addresses using the specified strategy.
 *
 * - In "failover" strategy, the function returns `true` as soon as forwarding to any address succeeds.
 * - In "all" strategy, the function returns `true` only if forwarding to all addresses succeeds.
 * - If all attempts fail, the function returns `false`.
 *
 * @param message - The email message to be forwarded.
 * @param destination - An array of destination email addresses.
 * @param strategy - The forwarding strategy: "failover" (stop on first success) or "all" (require all to succeed).
 * @returns A promise that resolves to `true` if forwarding was successful according to the strategy, or `false` otherwise.
 */
async function forward(message: ForwardableEmailMessage, destination: string[], strategy: ForwardStrategy) {
	let success: boolean | undefined = undefined;
	for (const address of destination) {
		try {
			await message.forward(address);
			console.log(`Email forwarded to ${address} successfully.`);

			if (strategy === "failover") return true;
			success = success !== false;
		} catch (error) {
			console.error(`Email failed to forward to ${address}:`, error);
			success = false;
		}
	}

	return success;
}

export default {
	async email(message, env) {
		const forwardAddresses = env.FORWARD_ADDRESS.split(",");
		const keepCopy = (env.KEEP_COPY || "never") as KeepCopyStrategy;
		const forwardStrategy = (env.FORWARD_STRATEGY || "failover") as ForwardStrategy;

		const forwardSuccessful = await forward(message, forwardAddresses, forwardStrategy);

		if (!forwardSuccessful) message.setReject("None of the forwarding addresses accepted this email.");
		if (keepCopy === "never" || (keepCopy === "undeliverable-only" && forwardSuccessful)) return;

		console.log("Saving to R2.");

		const emlStream = new FixedLengthStream(message.rawSize);
		message.raw.pipeTo(emlStream.writable);

		const folder = timestamp(new Date()) + "_" + sanitize(message.from).substring(0, 60) + "_" + nanoid(6);
		const key = `${folder}/raw.eml`;

		await env.DEADLETTER.put(key, emlStream.readable, {
			httpMetadata: {
				contentType: "message/rfc822",
			},
		});

		console.log("Email saved to R2:", key);
	}
} satisfies ExportedHandler<Env>;

type ForwardStrategy = "failover" | "all";
type KeepCopyStrategy = "always" | "never" | "undeliverable-only";
