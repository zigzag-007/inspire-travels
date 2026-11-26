'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { build } = require('esbuild');
const subsetFont = require('subset-font');

const root = path.resolve(__dirname, '../..');
const modules = path.join(root, 'tests/node_modules');
const output = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'assets/vendor');

// Read icon names from the site and the bridge, including data driven names.
async function iconWords() {
    const areas = ['assets/js', 'assets/css', 'destinations', 'tours'];
    const files = ['index.html', 'gallery.html'];
    for (const area of areas) {
        const entries = await fs.readdir(path.join(root, area), { recursive: true });
        files.push(...entries.filter(file => /\.(html|css|js)$/.test(file)).map(file => path.join(area, file)));
    }
    const contents = await Promise.all(files.map(file => fs.readFile(path.join(root, file), 'utf8')));
    return new Set(contents.join('\n').match(/[a-z][a-z0-9]*(?:-[a-z0-9]+)*/g).flatMap(word => [word, word.replace(/^ph-/, '')]));
}

// The complete faces stay registered for any icon the subset does not contain.
async function writeIconSubsets() {
    const words = await iconWords();
    const rules = [];
    const source = path.join(modules, '@phosphor-icons/web/src');
    const directory = path.join(output, 'phosphor');
    await fs.mkdir(directory, { recursive: true });
    for (const [weight, family] of [['regular', 'Phosphor'], ['fill', 'Phosphor-Fill']]) {
        const css = await fs.readFile(path.join(source, weight, 'style.css'), 'utf8');
        const matches = [...css.matchAll(/\.(?:ph|ph-fill)\.ph-([\w-]+):before\s*\{\s*content:\s*"\\([\da-f]+)"/g)];
        const points = [...new Set(matches.filter(([, name]) => words.has(name)).map(([, , hex]) => parseInt(hex, 16)))].sort((a, b) => a - b);
        if (!points.length) throw new Error('No icon glyphs found for ' + family);
        const font = await fs.readFile(path.join(source, weight, family + '.woff2'));
        const filename = `${family}-site.woff2`;
        await fs.writeFile(path.join(directory, filename), await subsetFont(font, String.fromCodePoint(...points), { targetFormat: 'woff2' }));
        rules.push(`@font-face {\n    font-family: "${family}";\n    src: url("./${filename}") format("woff2");\n    font-style: normal;\n    font-weight: normal;\n    font-display: block;\n    unicode-range: ${points.map(point => 'U+' + point.toString(16).toUpperCase()).join(', ')};\n}\n`);
        console.log(family, points.length, 'glyphs');
    }
    await fs.writeFile(path.join(directory, 'site-subset.css'), rules.join('\n'));
}

// Bundle only the modules used by the offers and promo cards.
async function writeSwiperAssets() {
    const directory = path.join(output, 'swiper');
    const swiper = path.join(modules, 'swiper');
    await fs.mkdir(directory, { recursive: true });
    const moduleNames = ['a11y', 'autoplay', 'effect-cards', 'pagination'];
    const imports = moduleNames.map((name, index) => `import feature${index} from './modules/${name}.mjs';`);
    const features = moduleNames.map((_, index) => `feature${index}`);
    await build({
        stdin: {
            contents: ["import Swiper from './swiper.mjs';", ...imports, `Swiper.use([${features.join(', ')}]);`, 'window.Swiper = Swiper;'].join('\n'),
            resolveDir: swiper,
            loader: 'js'
        },
        bundle: true, minify: true, format: 'iife', target: 'es2018',
        banner: { js: '/*! Swiper | MIT | See assets/vendor/licenses for the upstream license. */' },
        outfile: path.join(directory, 'swiper-site.min.js')
    });
    const cssFiles = ['swiper.css', ...moduleNames.map(name => `modules/${name}.css`)];
    const css = await Promise.all(cssFiles.map(file => fs.readFile(path.join(swiper, file), 'utf8')));
    const result = await build({ stdin: { contents: css.join('\n'), loader: 'css' }, minify: true, write: false });
    await fs.writeFile(path.join(directory, 'swiper-site.min.css'), result.outputFiles[0].contents);
}

Promise.all([writeIconSubsets(), writeSwiperAssets()]).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
