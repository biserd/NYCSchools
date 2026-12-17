// Optimize a locally generated image without sending files to external services.
// node scripts/seo-image.mjs --input cover.png --out client/public/blog/slug/cover.webp --width 1536 --height 864
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const { values: a } = parseArgs({options: Object.fromEntries(
  ['input','out','width','height','quality','budget'].map(key => [key, {type:'string'}])
)});
if (!a.input || !/\.(webp|jpe?g)$/i.test(a.out || '')) throw Error('Specify --input and --out (.webp or .jpg)');
const width = Number(a.width ?? 1536);
const height = a.height ? Number(a.height) : undefined;
const limit = Number(a.budget ?? 350) * 1024;
const image = sharp(a.input).rotate().resize({width, height, withoutEnlargement:true});
for (let quality = Number(a.quality ?? 82); quality >= 52; quality -= 5) {
  const encoded = /\.webp$/i.test(a.out) ? image.clone().webp({quality}) : image.clone().jpeg({quality,mozjpeg:true});
  const { data, info } = await encoded.toBuffer({resolveWithObject:true});
  if (info.width !== width || (height && info.height !== height)) throw Error('Source resolution too small');
  if (data.length > limit) continue;
  await mkdir(dirname(a.out), {recursive:true});
  await writeFile(a.out, data, {flag:'wx'});
  console.log(a.out, info.width, info.height, data.length, 'bytes, quality', quality);
  process.exit(0);
}
throw Error('Unable to fit the requested byte budget');
