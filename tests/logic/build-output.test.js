'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const projectRoot = path.resolve(__dirname, '../..');
const buildScript = path.join(projectRoot, 'tests/build/build.js');
const outputRoot = path.join(projectRoot, '.zigzag-tmp', 'build-output-test');

test('production build contains only deployable site files and compiled Tailwind', function() {
    fs.rmSync(outputRoot, { recursive: true, force: true });
    try {
        const result = spawnSync(process.execPath, [buildScript, path.relative(projectRoot, outputRoot)], {
            cwd: projectRoot,
            encoding: 'utf8'
        });
        assert.equal(result.status, 0, result.stderr);

        ['index.html', 'gallery.html', 'tours/index.html', 'destinations/index.html', 'faq.html', 'privacy.html', '404.html', '500.html', '_headers', '_redirects', 'robots.txt', 'sitemap.xml', '4c8bcacc-1d31-4999-8a15-f5dfd0c3963e.html', 'assets/css/generated/tailwind.css'].forEach(function(file) {
            assert.ok(fs.statSync(path.join(outputRoot, file)).size > 0, 'missing build output: ' + file);
        });
        assert.ok(fs.existsSync(path.join(outputRoot, 'tours/collection-family.html')));
        assert.ok(fs.existsSync(path.join(outputRoot, 'destinations/sigiriya.html')));
        assert.equal(fs.existsSync(path.join(outputRoot, 'scripts')), false);
        assert.equal(fs.existsSync(path.join(outputRoot, 'tests')), false);
        assert.equal(fs.existsSync(path.join(outputRoot, 'package.json')), false);

        const html = fs.readFileSync(path.join(outputRoot, 'tours/index.html'), 'utf8');
        assert.match(html, /assets\/css\/generated\/tailwind\.css/);
        assert.doesNotMatch(html, /cdn\.tailwindcss\.com|shared\/tailwind-config\.js/);

        const css = fs.readFileSync(path.join(outputRoot, 'assets/css/generated/tailwind.css'), 'utf8');
        assert.doesNotMatch(css, /url\(['"]?assets\//);
        ['.pt-2', '.pt-4', '.md\\:pl-6'].forEach(function(selector) {
            assert.ok(css.includes(selector), 'missing generated utility: ' + selector);
        });

        // Include lazy images and CSS fonts that a route smoke check may not request.
        function checkAssets(directory) {
            for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
                const file = path.join(directory, entry.name);
                if (entry.isDirectory()) { checkAssets(file); continue; }
                if (!/\.(?:html|css)$/.test(file)) continue;
                const text = fs.readFileSync(file, 'utf8');
                const references = file.endsWith('.css')
                    ? [...text.matchAll(/url\((?:"([^"]*)"|'([^']*)'|([^)'"\s]+))\)/g)]
                    : [...text.matchAll(/(?:src|href)="([^"]+)"/g)];
                for (const match of references) {
                    const url = new URL(match[1] || match[2] || match[3], 'https://local.test/' + path.relative(outputRoot, file));
                    if (url.origin !== 'https://local.test' || !url.pathname.startsWith('/assets/')) continue;
                    const asset = path.join(outputRoot, decodeURIComponent(url.pathname));
                    assert.ok(fs.existsSync(asset), file + ' references missing ' + url.pathname);
                    if (file.endsWith('.html') && /\.(?:css|js)$/.test(url.pathname) && !url.pathname.endsWith('/offline.js')) {
                        const contentHash = crypto.createHash('sha256').update(fs.readFileSync(asset)).digest('hex').slice(0, 16);
                        assert.equal(url.searchParams.get('v'), contentHash, file + ' needs a fresh cache key for ' + url.pathname);
                    }
                }
            }
        }
        checkAssets(outputRoot);
    } finally {
        fs.rmSync(outputRoot, { recursive: true, force: true });
    }
});

test('production build refuses to clear the project root', function() {
    const result = spawnSync(process.execPath, [buildScript, '.'], {
        cwd: projectRoot,
        encoding: 'utf8'
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /must be tests\/local\/dist or a child folder/);
});

test('production build refuses to clear source folders', function() {
    const result = spawnSync(process.execPath, [buildScript, 'assets'], {
        cwd: projectRoot,
        encoding: 'utf8'
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /must be tests\/local\/dist or a child folder/);
});

test('production build rejects output inside its own scratch directory', function() {
    const result = spawnSync(process.execPath, [buildScript, '.zigzag-tmp/build/site'], { cwd: projectRoot, encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /scratch directory/);
});
