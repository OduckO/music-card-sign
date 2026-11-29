import { defineTemplate, type TemplateProps } from '@karinjs/template-react'
import { Icon, type IconifyIcon } from '@iconify/react'
import play from '@iconify-icons/solar/play-circle-bold-duotone'
import code from '@iconify-icons/solar/code-square-bold-duotone'
import send from '@iconify-icons/solar/card-send-bold-duotone'
import pulse from '@iconify-icons/solar/pulse-2-bold-duotone'
import user from '@iconify-icons/solar/user-rounded-bold-duotone'
import contacts from '@iconify-icons/solar/users-group-rounded-bold-duotone'
import platform from '@iconify-icons/solar/global-bold-duotone'
import refresh from '@iconify-icons/solar/refresh-bold-duotone'
import restart from '@iconify-icons/solar/restart-bold-duotone'
import history from '@iconify-icons/solar/history-bold-duotone'
import music from '@iconify-icons/solar/music-notes-bold-duotone'
import clock from '@iconify-icons/solar/clock-circle-bold-duotone'
import disk from '@iconify-icons/solar/diskette-bold-duotone'
import trash from '@iconify-icons/solar/trash-bin-trash-bold-duotone'
import { helpGroups, type HelpData } from '../../../../src/modules/music-card-sign/help-data'

const powerOn = {
  width: 24,
  height: 24,
  body: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 2v10m6.4-5.4a9 9 0 1 1-12.77.04"/>'
} satisfies IconifyIcon

const powerOff = {
  width: 24,
  height: 24,
  body: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.36 6.64A9 9 0 0 1 20.77 15M6.16 6.16a9 9 0 1 0 12.68 12.68M12 2v4M2 2l20 20"/>'
} satisfies IconifyIcon

const commandIcons = {
  '#音之测测': play,
  '#音之测测 {请求JSON}': code,
  '#签名音卡 {请求JSON}': send,
  '#音乐签名状态': pulse,
  '#音卡设置账号 <QQ号>': user,
  '#音卡设置联系人 <QQ号>': contacts,
  '#音卡设置平台 <平台名>': platform,
  '#音卡设置服务开': powerOn,
  '#音卡设置服务关': powerOff,
  '#音卡设置超时 <秒>': clock,
  '#音卡缓存占用': disk,
  '#清理音卡缓存': trash,
  '#音乐签名更新': refresh,
  '#音乐签名强制更新': restart,
  '#音乐签名更新日志': history
} satisfies Record<(typeof helpGroups)[number]['commands'][number][0], IconifyIcon>

const Help = ({ data }: TemplateProps<HelpData>) => (
  <main className="help-poster">
    <header className="hero">
      <h1>音乐签名使用帮助</h1>
      <p className="hero-caption">测试发卡、服务设置与更新维护</p>
      <span className="help-emblem" aria-hidden>
        <Icon icon={music} ssr />
      </span>
    </header>
    <div className="menu">
      {helpGroups.map((group) => (
        <section key={group.title} className="menu-group">
          <div className="group-heading">
            <h2>{group.title}</h2>
            <p>{group.subtitle}</p>
          </div>
          <div className="command-list">
            {group.commands.map(([command, description]) => (
              <div
                className={command === '#音乐签名状态' ? 'command command-status' : 'command'}
                key={command}
                data-service={
                  command === '#音卡设置服务开'
                    ? 'on'
                    : command === '#音卡设置服务关'
                      ? 'off'
                      : undefined
                }
              >
                <span className="command-icon-base" aria-hidden>
                  <Icon icon={commandIcons[command]} ssr className="command-icon" />
                </span>
                <div className="command-copy">
                  <code>
                    {command.split(/(\{请求JSON\}|<[^>]+>)/).map((part, index) =>
                      index % 2 ? (
                        <span className="command-argument" key={part}>
                          {part}
                        </span>
                      ) : (
                        part
                      )
                    )}
                  </code>
                  <p>{description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <section className="api-note">
        <div>
          <div className="api-heading">
            <Icon icon={code} ssr aria-hidden />
            <code>POST {data.path}</code>
          </div>
          <p>自定义歌曲必填 title / url</p>
          <p>audio、singer、image 可空</p>
        </div>
        <div>
          <div className="api-heading">
            <Icon icon={platform} ssr aria-hidden />
            <h2>平台选择顺序</h2>
          </div>
          <div className="platform-order">
            {['显式扩展', '标题平台标记', '跳转链接识别', '默认平台'].map((label, index) => (
              <span key={label}>
                {index > 0 && <span aria-hidden>→</span>}
                {label}
              </span>
            ))}
          </div>
          <p className="current-platform">
            当前默认 <strong>{data.defaultPlatform}</strong>
          </p>
        </div>
      </section>
    </div>
  </main>
)

export default defineTemplate({
  name: '音乐签名帮助',
  description: '聊天指令、签名服务设置与 API 说明',
  component: Help
})
