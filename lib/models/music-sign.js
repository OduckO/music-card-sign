import { errorMessage } from '../utils/index.js';
import { signingEchoes } from './music-echo.js';
import { resolveMusicInfo, searchMusicSinger } from './music-info.js';
export const platforms = {
    default: {
        appid: 102021671,
        appname: '',
        appsign: ''
    },
    qq: {
        appid: 100497308,
        appname: 'com.tencent.qqmusic',
        appsign: 'cbd27cd7c861227d013a25b2d10f0799'
    },
    netease: {
        appid: 100495085,
        appname: 'com.netease.cloudmusic',
        appsign: 'da6b069da1e2982db3e386233f68d76d'
    },
    kuwo: {
        appid: 100243533,
        appname: 'cn.kuwo.player',
        appsign: 'bf9ff4ffb4c558a34ee3fd52c223ebf5'
    },
    kugou: {
        appid: 205141,
        appname: 'com.kugou.android',
        appsign: 'fe4a24d80fcf253a00676a808f62c2c6'
    },
    kugou_concept: {
        appid: 101706348,
        appname: 'com.kugou.android.lite',
        appsign: 'fe4a24d80fcf253a00676a808f62c2c6'
    },
    migu: {
        appid: 1101053067,
        appname: 'cmccwm.mobilemusic',
        appsign: '6cdc72a439cef99a3418d2a78aa28c73'
    },
    bilibili: {
        appid: 100951776,
        appname: 'tv.danmaku.bili',
        appsign: '7194d531cbe7960a22007b9f6bdaa38b'
    },
    '5sing': {
        appid: 200079,
        appname: 'com.sing.client',
        appsign: '3fa2b7951bbf704a052bd2364f3e3ee1'
    },
    bodian: {
        appid: 101904722,
        appname: 'cn.wenyu.bodian',
        appsign: '5380ca99d2bea3173b0b6e52cff44b45'
    },
    tim: {
        appid: 1105296740,
        appname: 'com.tencent.tim',
        appsign: '775e696d09856872fdd8ab4f3f06b1e0'
    },
    yuanshen: {
        appid: 1110976923,
        appname: 'com.miHoYo.Yuanshen',
        appsign: '5583e6a15a9cfbe6af9c945c5b8b1a4b'
    }
};
const aliases = { 163: 'netease' };
const platformDomains = {
    'y.qq.com': 'qq',
    'music.163.com': 'netease',
    '163cn.tv': 'netease',
    'kuwo.cn': 'kuwo',
    'kugou.com': 'kugou',
    'kugouyouth.com': 'kugou_concept',
    'migu.cn': 'migu',
    'bilibili.com': 'bilibili',
    'b23.tv': 'bilibili',
    '5sing.kugou.com': '5sing',
    '5sing.com': '5sing',
    'bodian.kuwo.cn': 'bodian',
    'bodian-oia.kuwo.cn': 'bodian',
    'tim.qq.com': 'tim',
    'ys.mihoyo.com': 'yuanshen',
    'genshin.hoyoverse.com': 'yuanshen'
};
const httpsDomains = [
    'gtimg.cn',
    'qq.com',
    'music.126.net',
    'kuwo.cn',
    'kugou.com',
    'kugouyouth.com',
    'kgimg.com',
    'migu.cn',
    'hdslb.com',
    'bilibili.com'
];
const rawCards = new WeakMap();
export function cardText(card) {
    return rawCards.get(card) ?? JSON.stringify(card);
}
export class MusicSignError extends Error {
    status;
    details;
    constructor(message, status = 400, details) {
        super(message);
        this.status = status;
        this.details = details;
    }
}
function unwrap(input) {
    if (typeof input === 'string') {
        try {
            input = JSON.parse(input);
        }
        catch {
            throw new MusicSignError('请求必须是 JSON 对象');
        }
    }
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw new MusicSignError('请求必须是 JSON 对象');
    }
    const data = input;
    if (data.data || data.params)
        return { ...unwrap(data.data || data.params), ...data };
    return data;
}
function text(value, field) {
    if (value === undefined || value === null)
        return '';
    if (!['string', 'number'].includes(typeof value))
        throw new MusicSignError(`${field} 必须是字符串`);
    const result = String(value).trim();
    if (result.length > 8192)
        throw new MusicSignError(`${field} 过长`);
    return result;
}
function webUrl(value, field, required = false) {
    const result = text(value, field);
    if (!result && !required)
        return '';
    try {
        const url = new URL(result);
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
            throw new Error();
        if (field !== 'audio' &&
            url.protocol === 'http:' &&
            httpsDomains.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`))) {
            url.protocol = 'https:';
            return url.href;
        }
    }
    catch {
        throw new MusicSignError(`${field} 必须是 http(s) URL`);
    }
    return result;
}
function platformFromUrl(data) {
    const value = data.jump ?? data.jumpUrl ?? data.url ?? data.link;
    if (!value)
        return;
    let hostname;
    try {
        hostname = new URL(value).hostname.replace(/\.$/, '');
    }
    catch {
        return;
    }
    while (hostname) {
        if (Object.hasOwn(platformDomains, hostname))
            return platformDomains[hostname];
        const dot = hostname.indexOf('.');
        if (dot < 0)
            return;
        hostname = hostname.slice(dot + 1);
    }
}
function parseTitlePlatform(data, customPlatforms) {
    if (typeof data.title !== 'string' || !data.title.includes('_'))
        return data;
    let separator = data.title.lastIndexOf('_*');
    let suffix = separator < 0
        ? ''
        : data.title
            .slice(separator + 2)
            .trim()
            .toLowerCase();
    if (separator < 0) {
        const title = data.title.trimEnd().toLowerCase();
        for (const name of [
            ...Object.keys(platforms),
            ...Object.keys(aliases),
            ...Object.keys(customPlatforms)
        ]) {
            if (name.length > suffix.length && title.endsWith(`_${name}`)) {
                suffix = name;
                separator = title.length - name.length - 1;
            }
        }
    }
    if (separator < 0)
        return data;
    const name = Object.hasOwn(aliases, suffix) ? aliases[suffix] : suffix;
    if (!Object.hasOwn(platforms, name) && !Object.hasOwn(customPlatforms, name))
        return data;
    return {
        ...data,
        title: data.title.slice(0, separator),
        _platform: data._platform ?? data.platform ?? data.source ?? suffix
    };
}
export function selectPlatform(data, customPlatforms, defaultPlatform = 'default') {
    const selected = data._platform ??
        data.platform ??
        data.source ??
        parseTitlePlatform(data, customPlatforms)._platform ??
        platformFromUrl(data) ??
        defaultPlatform;
    let platform;
    if (selected && typeof selected === 'object' && !Array.isArray(selected))
        platform = selected;
    else {
        const name = text(selected, '_platform').toLowerCase();
        platform = customPlatforms[aliases[name] || name] ?? platforms[aliases[name] || name];
        if (!platform)
            throw new MusicSignError(`未知音卡平台：${name}`);
    }
    const appid = Number(platform.appid);
    if (!Number.isSafeInteger(appid) || appid <= 0)
        throw new MusicSignError('平台 appid 必须是正整数');
    const appname = text(platform.appname, 'appname');
    const appsign = text(platform.appsign ?? platform.app_sign, 'appsign');
    if (appname && !/^[\w.]+$/.test(appname))
        throw new MusicSignError('平台 appname 必须为空或应用包名');
    if (appsign && !/^[a-f\d]{32}$/i.test(appsign))
        throw new MusicSignError('平台 appsign 必须为空或 32 位十六进制应用 hash');
    return { appid, appname, appsign };
}
export function normalizeRequest(input, customPlatforms = {}, defaultPlatform = 'default') {
    const data = parseTitlePlatform(unwrap(input), customPlatforms);
    const platform = selectPlatform(data, customPlatforms, defaultPlatform);
    const title = text(data.title ?? data.song ?? data.name, 'title');
    if (!title)
        throw new MusicSignError('缺少歌曲 title');
    const audio = webUrl(data.audio ?? data.voice ?? data.musicUrl, 'audio');
    const singer = text(data.singer ?? data.artist ?? data.content ?? data.desc, 'singer');
    return {
        selfId: text(data.self_id ?? data.bot_id, 'self_id'),
        platform,
        content: {
            type: 'share',
            title,
            summary: singer || (audio ? '未知歌手' : ''),
            content: text(data.prompt, 'prompt') || `[分享]${title}`,
            url: webUrl(data.jump ?? data.jumpUrl ?? data.url ?? data.link, 'url', true),
            audio,
            image: webUrl(data.image ?? data.cover ?? data.pic, 'image')
        }
    };
}
function exactJSON(value) {
    try {
        return JSON.stringify(value, (key, item) => {
            if (['undefined', 'function', 'symbol', 'bigint'].includes(typeof item) ||
                (typeof item === 'number' && !Number.isFinite(item))) {
                throw new Error('请求只支持 JSON 字段值');
            }
            if (item && typeof item === 'object' && !Array.isArray(item)) {
                return Object.fromEntries(Object.keys(item)
                    .toSorted()
                    .map((name) => [name, item[name]]));
            }
            return item;
        });
    }
    catch {
        throw new MusicSignError('请求必须是可序列化的 JSON 对象');
    }
}
function receivedCards(event) {
    const result = [];
    for (const elem of Array.isArray(event.message) ? event.message : []) {
        if (elem?.type !== 'json')
            continue;
        try {
            const raw = elem.data;
            const card = (typeof raw === 'string' ? JSON.parse(raw) : raw);
            if (card &&
                (card.view === 'music' || card.view === 'news') &&
                (card.meta?.music || card.meta?.news)) {
                if (typeof raw === 'string')
                    rawCards.set(card, raw);
                result.push(card);
            }
        }
        catch {
            /* 非音乐或无法解析的 JSON 不影响其它等待项。 */
        }
    }
    return result;
}
function musicFields(card) {
    const music = card.meta.music ?? card.meta.news;
    let extra = card.extra;
    if ((music.appid === undefined || music.appid === null) && typeof extra === 'string') {
        try {
            extra = JSON.parse(extra);
        }
        catch {
            extra = null;
        }
    }
    return {
        appid: Number(music.appid ?? (typeof extra === 'object' ? extra?.appid : undefined)),
        prompt: String(card.prompt ?? ''),
        title: String(music.title ?? ''),
        desc: String(music.desc ?? ''),
        jumpUrl: String(music.jumpUrl ?? ''),
        musicUrl: String(music.musicUrl ?? '')
    };
}
function requestFields(request) {
    const content = request.content;
    return {
        appid: request.platform.appid,
        prompt: content.content,
        title: content.title,
        desc: content.summary,
        jumpUrl: content.url,
        musicUrl: content.audio
    };
}
function musicKey(fields) {
    return JSON.stringify([fields.appid, fields.prompt, fields.title, fields.jumpUrl]);
}
function textMatches(expected, actual) {
    const full = String(expected ?? '');
    const received = String(actual ?? '');
    if (full === received)
        return true;
    const match = received.match(/(?:…|\.{3})+$/);
    if (!match)
        return false;
    const prefix = received.slice(0, -match[0].length);
    return prefix.length >= 8 && full.startsWith(prefix);
}
function appIdMatches(card, appid, expected) {
    // 默认应用的空音频分享会被 QQ 包装为 appid=100446242 的图文卡。
    return (appid === expected ||
        (expected === platforms.default.appid &&
            card.view === 'news' &&
            card.app === 'com.tencent.tuwen.lua' &&
            appid === 100446242));
}
function mismatchFields(card, request, actual = musicFields(card)) {
    const expected = {
        appid: request.platform.appid,
        prompt: request.content.content,
        title: request.content.title,
        jumpUrl: request.content.url
    };
    return ['appid', 'prompt', 'title', 'jumpUrl'].filter((field) => field === 'title' || field === 'prompt'
        ? !textMatches(expected[field], actual[field])
        : field === 'appid'
            ? !appIdMatches(card, actual[field], expected[field])
            : actual[field] !== expected[field]);
}
export function nativeBot(bot) {
    const sdk = ('sdk' in bot ? bot.sdk : bot);
    const online = typeof sdk?.isOnline === 'function' ? sdk.isOnline() : sdk?.online === true;
    return online && sdk && typeof sdk.pickFriend === 'function' && typeof sdk.on === 'function'
        ? sdk
        : null;
}
export class MusicSigner {
    getBots;
    botId;
    targetId;
    timeoutMs;
    customPlatforms;
    defaultPlatform;
    resolveMusic;
    searchSinger;
    cache;
    onCacheError;
    onLog;
    sequence = 0;
    pending = new Map();
    inflight = new Map();
    submissions = new Map();
    listeners = new Map();
    echoes = new Map();
    submitted = new Map();
    cacheWrites = new Map();
    closed = false;
    constructor({ getBots, botId = '', targetId = '', timeoutMs = 15000, customPlatforms = {}, defaultPlatform = 'default', resolveMusic, searchSinger = searchMusicSinger, cache, onCacheError, onLog }) {
        if (typeof getBots !== 'function')
            throw new TypeError('getBots 必须是函数');
        if (!Number.isFinite(timeoutMs) || timeoutMs <= 0)
            throw new TypeError('timeoutMs 必须大于 0');
        const target = String(targetId).trim();
        if (target && (!/^[1-9]\d*$/.test(target) || !Number.isSafeInteger(Number(target))))
            throw new TypeError('联系人必须是有效的正整数 QQ 号，或留空');
        this.getBots = getBots;
        this.botId = botId;
        this.targetId = target;
        this.timeoutMs = timeoutMs;
        this.customPlatforms = customPlatforms;
        selectPlatform({}, customPlatforms, defaultPlatform);
        this.defaultPlatform = defaultPlatform;
        this.resolveMusic = resolveMusic;
        this.searchSinger = searchSinger;
        this.cache = cache;
        this.onCacheError = onCacheError;
        this.onLog = onLog;
    }
    bots() {
        return [
            ...new Set(this.getBots()
                .map(nativeBot)
                .filter((bot) => bot !== null))
        ];
    }
    async sign(input, { forceFresh = false } = {}) {
        const trace = `请求=${++this.sequence}`;
        this.onLog?.('info', `${trace} 收到签名请求，强制重新签名=${forceFresh}`);
        if (this.closed)
            throw new MusicSignError('音卡签名服务已关闭', 503);
        const data = JSON.parse(exactJSON(unwrap(input)));
        const bots = this.bots();
        const id = text(data.self_id ?? data.bot_id, 'self_id') || String(this.botId || '');
        const bot = id
            ? (bots.find((candidate) => String(candidate.uin) === id) ?? bots[0])
            : bots[Math.floor(Math.random() * bots.length)];
        if (!bot) {
            const message = id
                ? `指定的 icqq 签名账号 ${id} 不在线，也没有其他在线 icqq 账号可代签`
                : '没有在线 icqq 账号，请先通过 ICQQ-Plugin 登录';
            this.onLog?.('error', `${trace} ${message}`);
            throw new MusicSignError(message, 503);
        }
        if (id && String(bot.uin) !== id) {
            this.onLog?.('warn', `${trace} 指定的 icqq 签名账号 ${id} 不在线，本次改用 ${bot.uin} 签名`);
        }
        const context = `${trace} Bot=${bot.uin} 接收 QQ=${this.targetId || bot.uin}`;
        this.onLog?.('info', `${context} 已选择签名账号`);
        const platform = selectPlatform(data, this.customPlatforms, this.defaultPlatform);
        const identity = exactJSON([String(bot.uin), platform, data]);
        const key = (forceFresh ? 'fresh:' : 'cached:') + identity;
        if (this.inflight.has(key))
            return this.inflight.get(key);
        const operation = this.signRequest(bot, data, platform, identity, key, forceFresh, context);
        this.inflight.set(key, operation);
        try {
            return await operation;
        }
        catch (error) {
            this.onLog?.('error', `${context} 签名失败：${errorMessage(error)} 请求体=${JSON.stringify(data)}`);
            throw error;
        }
        finally {
            if (this.inflight.get(key) === operation)
                this.inflight.delete(key);
        }
    }
    async signRequest(bot, data, platform, identity, key, forceFresh, context) {
        if (this.cache && !forceFresh) {
            const saving = this.cacheWrites.get(identity);
            if (saving) {
                this.onLog?.('info', `${context} 精确缓存命中，复用正在落盘的完整 JSON`);
                return saving.card;
            }
            try {
                const record = await this.cache.get(identity);
                if (record) {
                    const [card] = receivedCards({ message: [{ type: 'json', data: record.raw }] });
                    const title = text(parseTitlePlatform(data, this.customPlatforms).title ?? data.song ?? data.name, 'title');
                    if (!card ||
                        mismatchFields(card, record.request).length > 0 ||
                        (title && record.request.content.title !== title) ||
                        exactJSON(record.request.platform) !== exactJSON(platform)) {
                        throw new Error('音卡缓存正文与保存的请求不匹配');
                    }
                    if (this.closed)
                        throw new MusicSignError('音卡签名服务已关闭', 503);
                    this.onLog?.('info', `${context} 精确缓存命中，复用完整 JSON`);
                    return card;
                }
            }
            catch (error) {
                if (this.closed)
                    throw error;
                this.onCacheError?.(error);
            }
        }
        if (this.closed)
            throw new MusicSignError('音卡签名服务已关闭', 503);
        const needsInfo = data.id !== undefined && !(data.title ?? data.song ?? data.name);
        const resolve = this.resolveMusic ?? resolveMusicInfo;
        if (needsInfo) {
            this.onLog?.('info', `${context} 查询歌曲信息，来源=${data.type || 'qq'} ID=${data.id}`);
            const info = await resolve(data.type || 'qq', data.id, { timeoutMs: this.timeoutMs });
            data = { ...info, ...data };
        }
        // 使用开始时的平台配置，避免异步歌曲查询期间配置改变。
        const request = normalizeRequest({ ...data, _platform: platform }, this.customPlatforms);
        const work = [];
        if (!needsInfo &&
            !String(data.singer ?? data.artist ?? data.content ?? data.desc ?? '').trim()) {
            work.push(this.searchSinger(request.content.title, request.content.url, {
                timeoutMs: Math.min(this.timeoutMs, 800)
            })
                .then((singer) => {
                if (singer)
                    request.content.summary = singer;
                this.onLog?.('info', singer
                    ? `${context} 已按歌名补全歌手，歌手=${singer}`
                    : `${context} 歌名搜索未能确定歌手，保留原分享信息`);
            })
                .catch((error) => this.onLog?.('warn', `${context} 歌手查询失败，保留原分享信息：${errorMessage(error)}`)));
        }
        if (request.content.audio) {
            const audio = new URL(request.content.audio);
            if ((audio.hostname === 'y.qq.com' || audio.hostname.endsWith('.y.qq.com')) &&
                audio.pathname.endsWith('/fcg_pyq_play.fcg')) {
                work.push((async () => {
                    try {
                        const response = await fetch(audio, {
                            redirect: 'manual',
                            signal: AbortSignal.timeout(Math.min(this.timeoutMs, 4000))
                        });
                        const location = response.headers.get('location');
                        await response.body?.cancel();
                        if ([301, 302, 303, 307, 308].includes(response.status) && location) {
                            request.content.audio = webUrl(new URL(location, audio).href, 'audio', true);
                            this.onLog?.('info', `${context} 已解析 QQ 播放跳转链接`);
                        }
                        else if (!response.ok) {
                            throw new Error(`QQ 播放链接 HTTP ${response.status}`);
                        }
                    }
                    catch (error) {
                        this.onLog?.('warn', `${context} 播放跳转解析失败，保留原地址：${errorMessage(error)}`);
                    }
                })());
            }
        }
        if (work.length)
            await Promise.all(work);
        if (this.closed)
            throw new MusicSignError('音卡签名服务已关闭', 503);
        const card = await this.submit(bot, request, key, context);
        const cache = this.cache;
        if (cache) {
            const previous = this.cacheWrites.get(identity)?.promise ?? Promise.resolve();
            const saving = previous
                .then(() => cache.set(identity, cardText(card), request))
                .then(() => this.onLog?.('info', `${context} 完整 JSON 已保存缓存`))
                .catch((error) => this.onCacheError?.(error))
                .finally(() => {
                if (this.cacheWrites.get(identity)?.promise === saving)
                    this.cacheWrites.delete(identity);
            });
            this.cacheWrites.set(identity, { card, promise: saving });
            this.onLog?.('info', `${context} 完整 JSON 已就绪，立即返回，缓存后台写入`);
        }
        return card;
    }
    async submit(bot, request, key, context) {
        // 仅凭这些字段识别本次回包；其余字段不同的请求需串行，才能明确报告错误。
        const group = `${bot.uin}:${musicKey(requestFields(request))}`;
        const previous = this.submissions.get(group);
        const operation = this.send(bot, request, key, context, previous);
        this.submissions.set(group, operation);
        try {
            return await operation;
        }
        finally {
            if (this.submissions.get(group) === operation)
                this.submissions.delete(group);
        }
    }
    send(bot, request, key, context, previous) {
        if (this.closed)
            throw new MusicSignError('音卡签名服务已关闭', 503);
        const targetId = Number(this.targetId || bot.uin);
        const started = performance.now();
        let subscription = previous ? undefined : this.listen(bot);
        const identity = musicKey(requestFields(request));
        const { promise, resolve, reject } = Promise.withResolvers();
        const item = {
            request,
            started: Math.floor(Date.now() / 1000),
            finish: (error, card) => {
                if (this.pending.get(key) !== item)
                    return;
                clearTimeout(item.timer);
                this.pending.delete(key);
                if (subscription) {
                    subscription.requests.delete(identity);
                    if (!subscription.requests.size)
                        this.unlisten(bot);
                }
                if (error) {
                    this.onLog?.('error', `${context} 回传失败（${Math.round(performance.now() - started)} ms）：${error.message}`);
                    reject(error);
                }
                else {
                    this.onLog?.('info', `${context} 回传匹配，收到完整 JSON，${Math.round(performance.now() - started)} ms`);
                    resolve(card);
                }
            }
        };
        const expire = () => item.finish(new MusicSignError(`等待 Bot=${bot.uin} 发给接收 QQ=${targetId} 的音卡 JSON 超时`, 504));
        item.timer = setTimeout(expire, this.timeoutMs);
        this.pending.set(key, item);
        subscription?.requests.set(identity, item);
        (previous?.catch(() => { }) ?? Promise.resolve())
            .then(() => {
            if (this.closed || this.pending.get(key) !== item)
                return;
            const remaining = this.timeoutMs - (performance.now() - started);
            if (remaining <= 0)
                return expire();
            if (!subscription) {
                subscription = this.listen(bot);
                subscription.requests.set(identity, item);
            }
            item.started = Math.floor(Date.now() / 1000);
            this.onLog?.('info', `${context} 监听 SDK 私聊及 sync.message，等待发送同步 JSON ${Math.ceil(remaining)} ms（含排队）`);
            const friend = bot.pickFriend(targetId);
            if (typeof friend?.share !== 'function')
                throw new MusicSignError('该账号没有原生 icqq share 能力', 503);
            this.onLog?.('info', `${context} 提交分享，appid=${request.platform.appid}，歌曲=${request.content.title}`);
            const now = Date.now();
            for (const [fingerprint, entry] of this.submitted) {
                if (entry.expires > now)
                    break;
                this.submitted.delete(fingerprint);
            }
            const echoKey = `${bot.uin}:${targetId}:${identity}`;
            const firstSubmission = this.submitted.get(echoKey)?.started ?? item.started;
            this.submitted.delete(echoKey);
            this.submitted.set(echoKey, {
                botId: String(bot.uin),
                targetId: String(targetId),
                appid: request.platform.appid,
                url: request.content.url,
                title: request.content.title,
                prompt: request.content.content,
                started: firstSubmission,
                expires: now + this.timeoutMs + 30000
            });
            // 保留有限的提交指纹以拦截超时后的回包，不保留 SDK、事件或卡片正文。
            if (this.submitted.size > 256)
                this.submitted.delete(this.submitted.keys().next().value);
            return friend.share(request.content, request.platform);
        })
            .catch((error) => item.finish(new MusicSignError(`音卡提交失败：${errorMessage(error)}`, 502)));
        return promise;
    }
    unlisten(bot) {
        const subscription = this.listeners.get(bot);
        if (!subscription)
            return;
        this.listeners.delete(bot);
        for (const dispose of subscription.disposers)
            dispose();
    }
    isSigningEcho(event) {
        if (signingEchoes.has(event))
            return true;
        if (event.group_id || (event.message_type && event.message_type !== 'private'))
            return false;
        const from = event.from_id ?? event.user_id ?? event.sender?.user_id;
        if (event.self_id === undefined || String(from) !== String(event.self_id))
            return false;
        const key = `${event.self_id}:${event.to_id}:${event.message_id}`;
        const expires = this.echoes.get(key);
        if (expires !== undefined) {
            if (expires > Date.now()) {
                signingEchoes.add(event);
                return true;
            }
            this.echoes.delete(key);
        }
        const now = Date.now();
        for (const [fingerprint, entry] of this.submitted) {
            if (entry.expires > now)
                break;
            this.submitted.delete(fingerprint);
        }
        for (const card of receivedCards(event)) {
            const actual = musicFields(card);
            for (const entry of this.submitted.values()) {
                if (entry.botId !== String(event.self_id) ||
                    entry.targetId !== String(event.to_id) ||
                    !appIdMatches(card, actual.appid, entry.appid) ||
                    entry.url !== actual.jumpUrl ||
                    !textMatches(entry.title, actual.title) ||
                    !textMatches(entry.prompt, actual.prompt) ||
                    (event.time && event.time < entry.started))
                    continue;
                this.markEcho(event, Number(event.self_id), String(event.to_id));
                this.onLog?.('info', `Bot=${event.self_id} 接收 QQ=${event.to_id} 已拦截签名回包上报，appid=${actual.appid}，歌曲=${actual.title}`);
                return true;
            }
        }
        return false;
    }
    markEcho(event, botId, targetId) {
        signingEchoes.add(event);
        if (!event.message_id)
            return;
        const now = Date.now();
        for (const [key, expires] of this.echoes) {
            if (expires > now)
                break;
            this.echoes.delete(key);
        }
        const key = `${botId}:${targetId}:${event.message_id}`;
        this.echoes.delete(key);
        this.echoes.set(key, now + 30000);
        // sync 和私聊回包可能是不同对象，只暂存消息 ID，不持有事件或卡片正文。
        if (this.echoes.size > 256)
            this.echoes.delete(this.echoes.keys().next().value);
    }
    listen(bot) {
        if (this.listeners.has(bot))
            return this.listeners.get(bot);
        const targetId = this.targetId || String(bot.uin);
        const subscription = {
            requests: new Map(),
            disposers: [],
            listener: (event) => {
                if (signingEchoes.has(event))
                    return;
                if (event.group_id || (event.message_type && event.message_type !== 'private'))
                    return;
                if (event.self_id !== undefined && String(event.self_id) !== String(bot.uin))
                    return;
                const from = event.from_id ?? event.user_id ?? event.sender?.user_id;
                if (String(from) !== String(bot.uin) || String(event.to_id) !== targetId)
                    return;
                const expires = this.echoes.get(`${bot.uin}:${targetId}:${event.message_id}`);
                if (expires !== undefined && expires > Date.now()) {
                    signingEchoes.add(event);
                    return;
                }
                for (const card of receivedCards(event)) {
                    const actual = musicFields(card);
                    const candidates = [...subscription.requests.values()].filter((item) => appIdMatches(card, actual.appid, item.request.platform.appid) &&
                        actual.jumpUrl === item.request.content.url &&
                        !(event.time && event.time < item.started));
                    const matches = candidates.filter((item) => !mismatchFields(card, item.request, actual).length);
                    if (matches.length !== 1) {
                        if (candidates.length === 1) {
                            const [item] = candidates;
                            const fields = mismatchFields(card, item.request, actual);
                            this.markEcho(event, bot.uin, targetId);
                            item.finish(new MusicSignError(`音卡回传字段不匹配：${fields.join('、')}`, 502, { fields }));
                        }
                        continue;
                    }
                    const [item] = matches;
                    this.markEcho(event, bot.uin, targetId);
                    this.onLog?.('info', `Bot=${bot.uin} 接收 QQ=${targetId} 捕获发送音卡 JSON，appid=${actual.appid || '未知'}，歌曲=${actual.title || '未知'}`);
                    item.finish(null, card);
                }
            }
        };
        try {
            // 私聊先捕获 icqq 的叶子事件，避免父级业务监听抛错时错过回包。
            const subscribe = bot.prependListener ?? bot.on;
            for (const event of [
                'message.private.friend',
                'message.private.self',
                'message.private',
                'sync.message'
            ]) {
                const dispose = subscribe.call(bot, event, subscription.listener);
                // icqq 的 triptrap 返回取消函数；旧 EventEmitter 按 listener 单独移除。
                if (typeof dispose === 'function')
                    subscription.disposers.push(dispose);
                else {
                    const remove = bot.removeListener;
                    if (typeof remove !== 'function')
                        throw new MusicSignError('icqq SDK 未提供取消监听能力', 503);
                    subscription.disposers.push(() => remove.call(bot, event, subscription.listener));
                }
            }
        }
        catch (error) {
            for (const dispose of subscription.disposers)
                dispose();
            throw error;
        }
        this.listeners.set(bot, subscription);
        return subscription;
    }
    status() {
        return {
            enabled: !this.closed,
            bots: this.bots().map((bot) => String(bot.uin)),
            pending: this.pending.size,
            targetId: this.targetId
        };
    }
    async flushCacheWrites() {
        await Promise.allSettled([...this.cacheWrites.values()].map(({ promise }) => promise));
    }
    async close() {
        this.closed = true;
        for (const item of this.pending.values())
            item.finish(new MusicSignError('音卡签名服务已关闭', 503));
        for (const bot of this.listeners.keys())
            this.unlisten(bot);
        await Promise.allSettled(this.inflight.values());
        await this.flushCacheWrites();
        this.inflight.clear();
        this.cacheWrites.clear();
        this.submissions.clear();
        this.echoes.clear();
        this.submitted.clear();
    }
}
