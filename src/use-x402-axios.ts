import {
	type Embed,
	FarcasterNetwork,
	Message,
	NobleEd25519Signer,
	ReactionType,
	makeCastAdd,
	makeReactionAdd,
} from "@farcaster/core";
import type { AxiosResponse } from "axios";
import { hexToBytes } from "viem";
import { USER } from "./constants";
import { castTypeForText, client } from "./utils";

export async function publishCast(
	text: string,
	parentCast?: { fid: number; hash: `0x${string}` },
	embeds?: Embed[],
	parentUrl?: string,
	mentions = [],
	mentionsPositions = [],
) {
	const postConfig = {
		headers: { "Content-Type": "application/octet-stream" },
	};
	const signer = new NobleEd25519Signer(hexToBytes(USER.signer_pk));
	const dataOptions = {
		fid: USER.fid,
		network: FarcasterNetwork.MAINNET,
	};
	const parentCastId = parentCast
		? {
			fid: parentCast.fid,
			hash: hexToBytes(parentCast.hash),
		}
		: undefined;
	const type = castTypeForText(text);
	console.log("Attempting to publish cast using @farcaster/core...");
	const result = await makeCastAdd(
		{
			text,
			parentCastId,
			embedsDeprecated: [],
			parentUrl,
			mentions: mentions ?? [],
			mentionsPositions: mentionsPositions ?? [],
			embeds: embeds ?? [],
			type,
		},
		dataOptions,
		signer,
	);

	if (result.isErr()) {
		throw new Error(`Error creating message: ${result.error}`);
	}

	console.log("created message, encoding...");
	const messageBytes = Buffer.from(Message.encode(result.value).finish());
	console.log("encoded message, sending via Snapchain API...");

	try {
		const response = await client().post(
			"/v1/submitMessage",
			messageBytes,
			postConfig,
		);
		console.log("Cast published successfully");
		return response;
	} catch (e) {
		console.error("Error publishing cast:", e);
		throw e;
	}
}

export async function likeCast(targetCast: {
	fid: number;
	hash: `0x${string}`;
}) {
	const signer = new NobleEd25519Signer(hexToBytes(USER.signer_pk));
	const postConfig = {
		headers: { "Content-Type": "application/octet-stream" },
	};

	console.log("Attempting to like cast using @farcaster/core...");
	const dataOptions = {
		fid: USER.fid,
		network: FarcasterNetwork.MAINNET,
	};
	const result = await makeReactionAdd(
		{
			targetCastId: {
				fid: targetCast.fid,
				hash: hexToBytes(targetCast.hash),
			},
			type: ReactionType.LIKE,
		},
		dataOptions,
		signer,
	);

	if (result.isErr()) {
		throw new Error(`Error creating message: ${result.error}`);
	}

	console.log("created message, encoding...");
	const messageBytes = Buffer.from(Message.encode(result.value).finish());
	console.log("encoded message, sending via Neynar HTTPS Snapchain API...");

	try {
		const response = await client().post(
			"/v1/submitMessage",
			messageBytes,
			postConfig,
		);
		console.log("Cast liked successfully");
		return response;
	} catch (e) {
		console.error("Error liking cast:", e);
		throw e;
	}
}

export async function getLinksByFid(fid: number) {
	const res: AxiosResponse<{ messages: Message[] }> = await client().get(
		`/v1/linksByFid?fid=${fid}&reverse=true`,
	);
	const { data: response } = res;
	return response.messages.map((r) => r.data?.linkBody);
}
