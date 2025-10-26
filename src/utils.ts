import { CastType } from "@farcaster/core";
import axios, { type AxiosInstance } from "axios";
import { http, createWalletClient } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";
import { withPaymentInterceptor } from "x402-axios";
import { EOA_PK, USER } from "./constants";

type KnownNode = "neynar" | "meeee";

interface NodeDetails {
    shortname: KnownNode;
    url: string;
    ssl: boolean;
    fid: number;
    contact: string;
    write: boolean;
    payments: boolean;
}

const knownNodes: NodeDetails[] = [
    {
        shortname: "neynar",
        url: "hub-api.neynar.com",
        ssl: true,
        fid: 194,
        write: true,
        contact: "https://neynar.com",
        payments: true,
    },
    {
        shortname: "meeee",
        url: "https://snapchain.artlu.xyz:3383", // your own node URL
        ssl: true, // or false
        fid: USER.fid,
        write: true,
        contact: "https://github.com/artlu99", // not used
        payments: false,
    }
];

export const getNode = (shortname: KnownNode): NodeDetails => {
    const node = knownNodes.find((node) => node.shortname === shortname);
    if (!node) {
        throw new Error(`Node '${shortname}' not found`);
    }
    return node;
};

export const castTypeForText = (text: string): CastType => {
    const lengthInBytes = new TextEncoder().encode(text).length;

    if (lengthInBytes > 320) {
        return CastType.LONG_CAST;
    }
    return CastType.CAST;
};

export const client = (): AxiosInstance => {
    const node = getNode("neynar");

    if (node.payments) {
        if (!EOA_PK) {
            throw new Error("EOA_PK is required");
        }
        const walletClient = createWalletClient({
            account: privateKeyToAccount(EOA_PK),
            transport: http(),
            chain: base,
        });
        return withPaymentInterceptor(
            axios.create({
                baseURL: `${node.ssl ? "https" : "http"}://${node.url}`,
                headers: { accept: "application/json" },
            }),
            walletClient,
        );
    }

    return axios.create({
        baseURL: `${node.ssl ? "https" : "http"}://${node.url}`,
        headers: { accept: "application/json" },
    });
};
