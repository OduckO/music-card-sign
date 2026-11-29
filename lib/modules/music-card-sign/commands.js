import { errorMessage } from '../../utils/index.js';
import { getTestMusic, manageCache, setServiceEnabled, setSigningBot, updateSettings, signCard } from './service.js';
import { settingRules } from './setting-rules.js';
import { adapterName, replyCard, replyNotice } from './send.js';
import { overview } from './overview.js';
export async function toggle(e) {
    const message = await setServiceEnabled(/^#开启|开(?:启)?$/.test(e.msg));
    return overview(e, message);
}
export async function setBot(e) {
    const value = settingRules.setBot.exec(e.msg)?.[1].trim() ?? '';
    if (!value) {
        await e.reply('用法：#音卡设置账号 <QQ号>，或 #音卡设置账号 自动');
        return true;
    }
    const botId = ['自动', '清除'].includes(value) ? '' : value;
    if (botId && (!/^[1-9]\d*$/.test(botId) || !Number.isSafeInteger(Number(botId)))) {
        await e.reply('Bot 号必须是有效的正整数 QQ 号，或填写「自动」。');
        return true;
    }
    const message = await setSigningBot(botId);
    return overview(e, message);
}
export async function setTarget(e) {
    const value = settingRules.setTarget.exec(e.msg)?.[1].trim() ?? '';
    if (!value) {
        await e.reply('用法：#音卡设置联系人 <QQ号>，或 #音卡设置联系人 自己');
        return true;
    }
    const targetId = ['自己', '清除'].includes(value) ? '' : value;
    if (targetId && (!/^[1-9]\d*$/.test(targetId) || !Number.isSafeInteger(Number(targetId)))) {
        await e.reply('联系人必须是有效的正整数 QQ 号，或填写「自己」。');
        return true;
    }
    let message;
    try {
        await updateSettings({ targetId });
        message = targetId
            ? `音乐签名接收联系人已设为 ${targetId}。`
            : '音乐签名已恢复发给签名 Bot 自己。';
    }
    catch (error) {
        message = `设置失败：${errorMessage(error)}`;
    }
    return overview(e, message);
}
export async function setPlatform(e) {
    const value = settingRules.setPlatform.exec(e.msg)?.[1].trim().toLowerCase() ?? '';
    if (!value) {
        await e.reply('用法：#音卡设置平台 default，或填写 qq、netease 等内置或自定义平台名。');
        return true;
    }
    let message;
    try {
        await updateSettings({ defaultPlatform: value });
        message = `默认音乐签名平台已设为 ${value}。`;
    }
    catch (error) {
        message = `设置失败：${errorMessage(error)}`;
    }
    return overview(e, message);
}
export async function forwardCard(e) {
    logger.info(`[音卡指令] 签名音卡 Bot=${e.self_id ?? '未知'} 适配器=${adapterName(e)}`);
    try {
        const data = JSON.parse(e.msg.replace(/^#签名音卡\s+/, ''));
        const raw = await signCard(e, data, (message) => {
            throw new Error(message);
        });
        await replyCard(e, raw);
    }
    catch (error) {
        logger.error(`[音卡指令] 签名音卡失败：${errorMessage(error)}`, error);
        await replyNotice(e, `音卡签名失败：${errorMessage(error)}`);
    }
    return true;
}
export const setTimeout = async (e) => {
    const value = settingRules.setTimeout.exec(e.msg)?.[1].trim() ?? '';
    if (!value) {
        await e.reply('用法：#音卡设置超时 <秒>，例如 #音卡设置超时1.5');
        return true;
    }
    const seconds = Number(value.replace(/秒$/, '').trim());
    if (!Number.isFinite(seconds) || seconds < 0.001 || seconds > 2147483.647) {
        await e.reply('回传超时须为 0.001 到 2147483.647 秒，支持小数，例如 12.5。');
        return true;
    }
    const timeoutMs = Math.round(seconds * 1000);
    let message;
    try {
        await updateSettings({ timeoutMs });
        message = `音乐签名回传超时已设为 ${timeoutMs / 1000} 秒。`;
    }
    catch (error) {
        message = `设置失败：${errorMessage(error)}`;
    }
    return overview(e, message);
};
export async function cache(e) {
    const clear = e.msg.startsWith('#清理');
    let message;
    try {
        const { count, bytes } = await manageCache(clear ? 'clear' : 'usage');
        const units = ['B', 'KiB', 'MiB', 'GiB'];
        const unit = bytes ? Math.min(Math.floor(Math.log2(bytes) / 10), units.length - 1) : 0;
        const size = `${Number((bytes / 1024 ** unit).toFixed(2))} ${units[unit]}`;
        message = clear
            ? `已清理 ${count} 张音卡缓存，释放 ${size}。`
            : `音卡缓存共 ${count} 张，占用 ${size}。`;
    }
    catch (error) {
        message = `音卡缓存${clear ? '清理' : '查询'}失败：${errorMessage(error)}`;
        logger.error(message);
    }
    await e.reply(message);
    return true;
}
export async function probe(e) {
    const started = performance.now();
    let phase = '读取测试配置';
    logger.info(`[音卡指令] 音之测测开始 Bot=${e.self_id ?? '未知'} 适配器=${adapterName(e)}`);
    void replyNotice(e, '音之测测开始，正在检查 icqq 签名与 JSON 回传，请稍候。');
    try {
        logger.info('[音卡指令] 正在读取测试配置');
        const defaultMusic = await getTestMusic();
        const supplied = e.msg.replace(/^#?音之测测/, '').trim();
        const data = supplied ? JSON.parse(supplied) : defaultMusic;
        phase = '生成/回传';
        logger.info('[音卡指令] 测试配置已读取，开始签名与 JSON 回传');
        const raw = await signCard(e, data, (message) => {
            throw new Error(message);
        }, { forceFresh: true });
        const signedAt = performance.now();
        phase = '当前会话发送';
        await replyCard(e, raw);
        const forwardedAt = performance.now();
        const message = `音之测测通过，耗时 ${Math.round(forwardedAt - started)} ms。\n签名/回传 ${Math.round(signedAt - started)} ms，当前会话发送回执 ${Math.round(forwardedAt - signedAt)} ms。\n已捕获签名 Bot 发出的音卡 JSON，并发送到当前会话。`;
        logger.info(`[音卡指令] ${message}`);
        await replyNotice(e, message);
    }
    catch (error) {
        logger.error(`[音卡指令] 音之测测失败（${phase}）：${errorMessage(error)}`, error);
        await replyNotice(e, `音之测测失败（${phase}，${Math.round(performance.now() - started)} ms）：${errorMessage(error)}`);
    }
    return true;
}
