export interface HelpData {
    path: string;
    defaultPlatform: string;
}
export interface OverviewData {
    title: string;
    message?: string;
    rows: Array<[
        label: '音卡签名服务' | '签名 Bot' | '接收联系人' | '默认签名平台' | '在线 icqq' | '等待请求' | '宿主路径' | '本地端口' | '回传超时' | 'API Key',
        value: string
    ]>;
}
export declare const helpGroups: readonly [{
    readonly title: "测试与发卡";
    readonly subtitle: "检查回传，或发送指定歌曲";
    readonly commands: readonly [readonly ["#音之测测", "重新签名测试歌曲，并发送到当前会话"], readonly ["#音之测测 {请求JSON}", "临时指定歌曲，检查签名与回传"], readonly ["#签名音卡 {请求JSON}", "签名并发卡；完全相同的请求复用缓存"]];
}, {
    readonly title: "服务设置";
    readonly subtitle: "账号、平台与回传时间";
    readonly commands: readonly [readonly ["#音乐签名状态", "查看服务与配置；API Key 仅显示是否设置"], readonly ["#音卡设置账号 <QQ号>", "指定签名账号；填「自动」恢复自动选择"], readonly ["#音卡设置联系人 <QQ号>", "指定收卡联系人；填「自己」恢复发给自己"], readonly ["#音卡设置平台 <平台名>", "选择内置或自定义平台，如 netease"], readonly ["#音卡设置超时 <秒>", "设置回传等待时间，如 1.5 秒"], readonly ["#音卡设置服务开", "开启本地音卡签名服务"], readonly ["#音卡设置服务关", "关闭本地音卡签名服务"]];
}, {
    readonly title: "更新维护";
    readonly subtitle: "管理缓存，更新插件";
    readonly commands: readonly [readonly ["#音卡缓存占用", "查看已缓存的卡片数量和大小"], readonly ["#清理音卡缓存", "删除已缓存的卡片，显示释放的空间"], readonly ["#音乐签名更新", "获取插件更新"], readonly ["#音乐签名强制更新", "覆盖本地代码修改后更新"], readonly ["#音乐签名更新日志", "查看最近的更新记录"]];
}];
