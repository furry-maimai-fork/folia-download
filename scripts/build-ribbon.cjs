// Optional, requires sharp. Run after changing the order or images in the manifest.
const path = require('node:path');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
global.window = {};
require('../styles/assets/style-manifest.js');

async function build(styles) {
  const width = 192,
    height = 108,
    columns = 8;
  const pieces = await Promise.all(
    styles.map(async ({ image }, index) => ({
      input: await sharp(path.resolve(root, image)).resize(width, height, { fit: 'cover' }).png().toBuffer(),
      left: (index % columns) * width,
      top: Math.floor(index / columns) * height,
    }))
  );
  const create = {
    width: width * columns,
    height: height * Math.ceil(styles.length / columns),
    channels: 3,
    background: '#171719',
  };
  await sharp({ create })
    .composite(pieces)
    .webp({ quality: 90 })
    .toFile(path.join(root, 'styles/assets/style-ribbon.webp'));
}

build(window.FOLIA_STYLES).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
