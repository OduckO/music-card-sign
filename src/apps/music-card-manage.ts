import type { CommandEvent } from '@/types'
import { runCommand } from '@/modules/music-card-sign/dispatch'
import { settingRules } from '@/modules/music-card-sign/setting-rules'

export class MusicCardManage extends plugin<'message'> {
  constructor() {
    super({
      name: '音卡签名管理',
      dsc: '帮助、状态、账号、联系人、平台、服务开关与更新',
      event: 'message',
      priority: -Infinity,
      namespace: 'music-card-manage',
      rule: [
        { reg: '^#音乐签名(?:帮助)?$', fnc: 'help' },
        { reg: '^#(?:音乐签名状态|音卡设置)$', fnc: 'status' },
        ...Object.entries(settingRules).map(([fnc, pattern]) => ({ reg: pattern.source, fnc })),
        { reg: '^#(?:(?:查看)?音卡(?:签名)?缓存(?:占用)?|清理音卡(?:签名)?缓存)$', fnc: 'cache' },
        {
          reg: '^#音乐签名(?:强制更新|更新(?:日志)?)$',
          fnc: 'update'
        }
      ]
    })
  }

  help(e: CommandEvent) {
    return runCommand('help', e)
  }

  status(e: CommandEvent) {
    return runCommand('status', e)
  }

  toggle(e: CommandEvent) {
    return runCommand('toggle', e)
  }

  setBot(e: CommandEvent) {
    return runCommand('setBot', e)
  }

  setTarget(e: CommandEvent) {
    return runCommand('setTarget', e)
  }

  setPlatform(e: CommandEvent) {
    return runCommand('setPlatform', e)
  }

  setTimeout(e: CommandEvent) {
    return runCommand('setTimeout', e)
  }

  update(e: CommandEvent) {
    return runCommand('update', e)
  }

  cache(e: CommandEvent) {
    return runCommand('cache', e)
  }
}
