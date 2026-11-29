import type { AppPlatform, BotCandidate, CardCache, IcqqBot, MusicCard, MusicEvent, MusicRequest, NormalizedRequest, PendingRequest, PlatformInput, ResolveMusic, SignerOptions, SignOptions, Subscription } from '../types/index.js';
export declare const platforms: Record<string, AppPlatform>;
export declare function cardText(card: MusicCard): string;
export declare class MusicSignError extends Error {
    readonly status: number;
    readonly details?: {
        fields: string[];
    };
    constructor(message: string, status?: number, details?: {
        fields: string[];
    });
}
export declare function selectPlatform(data: MusicRequest, customPlatforms: Record<string, PlatformInput>, defaultPlatform?: string): AppPlatform;
export declare function normalizeRequest(input: unknown, customPlatforms?: Record<string, PlatformInput>, defaultPlatform?: string): NormalizedRequest;
export declare function nativeBot(bot: BotCandidate): IcqqBot | null;
export declare class MusicSigner {
    readonly getBots: SignerOptions['getBots'];
    botId: string | number;
    readonly targetId: string;
    readonly timeoutMs: number;
    readonly customPlatforms: Record<string, PlatformInput>;
    readonly defaultPlatform: string;
    readonly resolveMusic?: ResolveMusic;
    readonly searchSinger: NonNullable<SignerOptions['searchSinger']>;
    readonly cache?: CardCache;
    readonly onCacheError?: (error: unknown) => void;
    readonly onLog?: SignerOptions['onLog'];
    sequence: number;
    readonly pending: Map<string, PendingRequest>;
    readonly inflight: Map<string, Promise<MusicCard>>;
    readonly submissions: Map<string, Promise<MusicCard>>;
    readonly listeners: Map<IcqqBot, Subscription>;
    readonly echoes: Map<string, number>;
    readonly submitted: Map<string, {
        botId: string;
        targetId: string;
        appid: number;
        url: string;
        title: string;
        prompt: string;
        started: number;
        expires: number;
    }>;
    readonly cacheWrites: Map<string, {
        card: MusicCard;
        promise: Promise<void>;
    }>;
    closed: boolean;
    constructor({ getBots, botId, targetId, timeoutMs, customPlatforms, defaultPlatform, resolveMusic, searchSinger, cache, onCacheError, onLog }: SignerOptions);
    bots(): IcqqBot[];
    sign(input: unknown, { forceFresh }?: SignOptions): Promise<MusicCard>;
    signRequest(bot: IcqqBot, data: MusicRequest, platform: AppPlatform, identity: string, key: string, forceFresh: boolean, context: string): Promise<MusicCard>;
    submit(bot: IcqqBot, request: NormalizedRequest, key: string, context: string): Promise<MusicCard>;
    send(bot: IcqqBot, request: NormalizedRequest, key: string, context: string, previous?: Promise<MusicCard>): Promise<MusicCard>;
    unlisten(bot: IcqqBot): void;
    isSigningEcho(event: MusicEvent): boolean;
    markEcho(event: MusicEvent, botId: number, targetId: string): void;
    listen(bot: IcqqBot): Subscription;
    status(): {
        enabled: boolean;
        bots: string[];
        pending: number;
        targetId: string;
    };
    flushCacheWrites(): Promise<void>;
    close(): Promise<void>;
}
