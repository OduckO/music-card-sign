const prefix = '^#(?:(?:音卡(?:签名)?|音乐)设置\\s*|设置音乐签名)'
const option = (name: string) => new RegExp(`${prefix}(?:${name})\\s*(.*)$`)

export const settingRules = {
  setBot: option('[Bb][Oo][Tt]|账号'),
  setTarget: option('联系人'),
  setPlatform: option('平台'),
  setTimeout: option('(?:回传)?超时'),
  toggle:
    /^#(?:(?:开启|关闭)音乐签名服务|(?:音卡(?:签名)?|音乐)设置\s*(?:签名服务|服务)?\s*(?:开|开启|关|关闭))$/
}
