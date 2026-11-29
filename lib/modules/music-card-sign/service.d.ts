import type { AccountOption, CommandEvent, Config, MusicEvent, MusicRequest, SignOptions } from '../../types/index.js';
export declare const getSigningBots: () => import("../../types/index.js").IcqqBot[];
export declare const getCommandBots: () => AccountOption[];
export declare function getSigningFriends(botId: string): {
    botId: string;
    friends: {
        id: string;
        name: string;
    }[];
};
export declare const startService: () => Promise<void>;
export declare const stopService: () => Promise<void>;
export declare const manageCache: (action: "usage" | "clear") => Promise<{
    count: number;
    bytes: number;
}>;
export declare function getServiceStatus(): Promise<{
    enabled: boolean;
    bots: string[];
    pending: number;
    targetId: string;
} | undefined>;
export declare function getTestMusic(): Promise<MusicRequest>;
export declare function isSigningEcho(event: MusicEvent): boolean;
export declare function updateSettings(patch: Partial<Config>): Promise<void>;
export declare function setServiceEnabled(enabled: boolean): Promise<string>;
export declare function setSigningBot(botId: string): Promise<string>;
export declare function signCard(e: Pick<CommandEvent, 'self_id'>, data: MusicRequest, reject: (message: string) => never, options?: SignOptions): Promise<string>;
