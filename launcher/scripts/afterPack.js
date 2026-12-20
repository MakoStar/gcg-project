const fs = require('node:fs')
const path = require('node:path')

/** 删除 Electron 自带的默认应用包 */
async function afterPack(context) {
  const file = path.join(context.appOutDir, 'resources', 'default_app.asar')
  try {
    if (fs.existsSync(file)) {
      fs.unlinkSync(file)
      console.log('afterPack: default_app - removed')
    }
  } catch (error) {
    console.log('afterPack: default_app - failed ' + error.message)
  }
}

module.exports = afterPack
