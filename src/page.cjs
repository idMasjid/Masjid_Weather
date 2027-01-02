// Construit la page autonome, sans dépendance npm ni accès réseau.
const fs = require('node:fs')
const read = file => fs.readFileSync('web/' + file, 'utf8')
const embed = file => 'data:' + (file.endsWith('woff2') ? 'font/woff2' : 'image/'+file.split('.').pop()) +
  ';base64,' + fs.readFileSync('web/' + file).toString('base64')
const page = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + read('style.css') + '</style>')
  .replace(/<script defer src="(?:i18n|scenes|weather|app).js"><\/script>/g, '')
  .replace(/(?<=url\(|src="|href=")[a-z-]+\.(?:png|webp|woff2)/g, embed)
  .replace('</body>', () => '<script>' + read('i18n.js') + '\n' + read('scenes.js') + '\n' + read('weather.js') + '\n' + read('app.js') + '</script>\n</body>')
fs.writeFileSync('Météo Massy.html', page)
