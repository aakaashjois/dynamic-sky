'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

class FakeStyle {
    constructor() { this._cssText = ''; }
    get cssText() { return this._cssText; }
    set cssText(value) {
        Object.keys(this).forEach((key) => {
            if (key !== '_cssText') delete this[key];
        });
        this._cssText = value;
    }
    setProperty(name, value) { this[name] = String(value); }
}

class FakeElement {
    constructor(tagName) {
        this.tagName = tagName.toUpperCase();
        this.id = '';
        this.style = new FakeStyle();
        this.attributes = {};
        this.children = [];
        this.parentElement = null;
        this.className = '';
        this.textContent = '';
        this.rect = { width: 800, height: 600 };
        this.fragment = false;
    }
    appendChild(child) {
        if (child.fragment) {
            child.children.slice().forEach((grandchild) => this.appendChild(grandchild));
            child.children = [];
            return child;
        }
        if (child.parentElement) child.parentElement.removeChild(child);
        child.parentElement = this;
        this.children.push(child);
        return child;
    }
    removeChild(child) {
        const index = this.children.indexOf(child);
        if (index >= 0) this.children.splice(index, 1);
        child.parentElement = null;
        return child;
    }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return this.attributes[name] ?? null; }
    getBoundingClientRect() { return this.rect; }
}

class FakeDocument {
    constructor() {
        this.head = new FakeElement('head');
        this.body = new FakeElement('body');
    }
    createElement(tagName) { return new FakeElement(tagName); }
    createDocumentFragment() {
        const fragment = new FakeElement('fragment');
        fragment.fragment = true;
        return fragment;
    }
    getElementById(id) {
        const visit = (element) => {
            if (element.id === id) return element;
            for (const child of element.children) {
                const match = visit(child);
                if (match) return match;
            }
            return null;
        };
        return visit(this.head) || visit(this.body);
    }
    querySelector(selector) {
        if (selector === 'style[data-dynamic-sky]') {
            return this.head.children.find((element) => (
                element.tagName === 'STYLE' && element.getAttribute('data-dynamic-sky') !== null
            )) || null;
        }
        if (/^#[^\s.#\[\]:]+$/.test(selector)) return this.getElementById(selector.slice(1));
        throw new Error('invalid selector');
    }
}

function addContainers(document, parent, prefix) {
    const sky = document.createElement('div');
    const stars = document.createElement('div');
    sky.id = `${prefix}-sky`;
    stars.id = `${prefix}-stars`;
    parent.appendChild(sky);
    parent.appendChild(stars);
    return { sky, stars };
}

function load(options = {}) {
    const document = new FakeDocument();
    const window = {
        document,
        innerWidth: options.width || 1024,
        innerHeight: options.height || 768,
        SunCalc: {
            getTimes: () => ({}),
            getPosition: () => ({ altitude: options.altitude ?? 10 })
        }
    };
    global.window = window;
    global.document = document;
    global.getComputedStyle = (element) => ({ position: element.style.position || 'static' });
    global.fetch = async () => { throw new Error('unexpected fetch'); };
    const modulePath = require.resolve('./dynamic-sky.js');
    delete require.cache[modulePath];
    require(modulePath);
    return { DynamicSky: window.DynamicSky, document, window };
}

function containedOptions(prefix, extra = {}) {
    return Object.assign({
        skyContainer: `#${prefix}-sky`,
        starsContainer: `#${prefix}-stars`,
        latitude: 37.77,
        longitude: -122.41
    }, extra);
}

test('atmospheric self-check and trust-boundary validation', () => {
    const { DynamicSky } = load();
    assert.equal(DynamicSky._selfCheck(), 'ok');
    const sky = new DynamicSky({ starLayers: 2.6, starDensity: 99 });
    assert.equal(sky.starLayers, 3);
    assert.equal(sky.starDensity, 20);
    assert.equal(sky.autoDetectLocation, false);
    assert.equal((sky.renderGradient(0.5).match(/rgb\(/g) || []).length, 32);
    assert.throws(() => sky.renderGradient(NaN), TypeError);
    assert.throws(() => new DynamicSky({ latitude: 91, longitude: 0 }), RangeError);
    assert.throws(() => new DynamicSky({ latitude: 20 }), RangeError);
    assert.throws(() => sky.setLocation(Infinity, 0), RangeError);
    assert.throws(() => sky.minutesToDate(-1), RangeError);
    assert.throws(() => sky.minutesToDate(NaN), TypeError);
    assert.throws(() => sky.dateToMinutes(new Date(NaN)), TypeError);
    sky.setLocation(37, -122);
    assert.throws(() => sky.updateSky(new Date(NaN)), TypeError);
    const late = new Date(2026, 0, 1, 23, 59, 59);
    assert.equal(sky.dateToMinutes(late), 1439);
    assert.equal(sky.dateToMinutes(new Date(2026, 5, 1, 12, 34, 59)), 754);
    assert.equal(sky.minutesToDate(1440).getHours(), 0);
    assert(sky.minutesToDate(1440) > sky.minutesToDate(0));
});

test('offline default, single-flight init, ownership, and destroy', async () => {
    const { DynamicSky, document } = load();
    let fetchCalls = 0;
    global.fetch = async () => { fetchCalls++; throw new Error('offline'); };
    const sky = new DynamicSky();
    const first = sky.init();
    assert.equal(sky.init(), first);
    await first;
    assert.equal(fetchCalls, 0);
    assert.equal(sky.locationSource, 'fallback');
    assert.equal(sky.isInitialized, true);
    assert.equal(sky.starLayersElements.length, 0, 'daytime does not allocate stars');
    const duplicate = new DynamicSky();
    assert.throws(() => duplicate.init(), /already belongs/);
    const skyElement = document.getElementById('background-sky');
    sky.destroy();
    assert.equal(sky.isInitialized, false);
    assert.equal(skyElement.style.position, undefined);
    await duplicate.init();
    assert.equal(duplicate.isInitialized, true);
    duplicate.destroy();
});

test('shared parents stay positioned until the final instance is destroyed', async () => {
    const { DynamicSky, document } = load();
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    addContainers(document, parent, 'first');
    addContainers(document, parent, 'second');
    const first = new DynamicSky(containedOptions('first'));
    const second = new DynamicSky(containedOptions('second'));
    await first.init();
    await second.init();
    assert.equal(parent.style.position, 'relative');
    first.destroy();
    assert.equal(parent.style.position, 'relative');
    second.destroy();
    assert.equal(parent.style.position, '');
});

test('failed dependency loading cleans up and allows a retry', async () => {
    const { DynamicSky, window } = load();
    const validSunCalc = window.SunCalc;
    window.SunCalc = null;
    const sky = new DynamicSky({ latitude: 37.77, longitude: -122.41 });
    await assert.rejects(sky.init());
    assert.equal(sky.initPromise, null);
    assert.equal(sky.skyElement, null);
    window.SunCalc = validSunCalc;
    await sky.init();
    assert.equal(sky.isInitialized, true);
    sky.destroy();
});

test('a location set before init is not overwritten by detection', async () => {
    const { DynamicSky } = load();
    const sky = new DynamicSky({ autoDetectLocation: true });
    sky.setLocation(10, 20);
    await sky.init();
    assert.equal(sky.userLatitude, 10);
    assert.equal(sky.userLongitude, 20);
    assert.equal(sky.locationSource, 'configured');
    sky.destroy();
});

test('IP detection is shared, privacy-preserving, and cannot overwrite a newer location', async () => {
    const { DynamicSky, document } = load();
    addContainers(document, document.body, 'one');
    addContainers(document, document.body, 'two');
    let calls = 0;
    let fetchOptions;
    let resolveFetch;
    global.fetch = (url, options) => {
        calls++;
        assert.equal(url, 'https://ipwho.is/');
        fetchOptions = options;
        return new Promise((resolve) => { resolveFetch = resolve; });
    };
    const one = new DynamicSky(containedOptions('one', {
        autoDetectLocation: true, latitude: null, longitude: null
    }));
    const two = new DynamicSky(containedOptions('two', {
        autoDetectLocation: true, latitude: null, longitude: null
    }));
    const pendingOne = one.init();
    const pendingTwo = two.init();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(calls, 1);
    one.setLocation(10, 20);
    resolveFetch({
        ok: true,
        json: async () => ({ success: true, latitude: 40, longitude: 50 })
    });
    await Promise.all([pendingOne, pendingTwo]);
    assert.equal(fetchOptions.credentials, 'omit');
    assert.equal(fetchOptions.referrerPolicy, 'no-referrer');
    assert.equal(one.userLatitude, 10);
    assert.equal(one.locationSource, 'configured');
    assert.equal(two.userLatitude, 40);
    assert.equal(two.locationSource, 'ip');
    one.destroy();
    two.destroy();
});

test('responsive stars respect zero density, pause by daylight, and cache gradients', async () => {
    const { DynamicSky, document, window } = load({ altitude: -10, width: 375 });
    const parent = document.createElement('div');
    parent.rect = { width: 400, height: 300 };
    document.body.appendChild(parent);
    addContainers(document, parent, 'night');
    addContainers(document, parent, 'empty');
    const sky = new DynamicSky(containedOptions('night', { starLayers: 2, starDensity: 1 }));
    const empty = new DynamicSky(containedOptions('empty', { starLayers: 2, starDensity: 0 }));
    const date = new Date(2026, 0, 1, 22, 0, 0);
    await sky.init(date);
    await empty.init(date);
    assert.equal(sky.starsElement.style.width, '200%');
    assert.equal(sky.starsElement.style.height, '200%');
    assert(sky.starLayersElements.length > 0);
    assert(sky.starLayersElements[0].children[0].style.left.endsWith('%'));
    assert(sky.starLayersElements[0].children[0].style.top.endsWith('%'));
    assert.equal(empty.starLayersElements.length, 0);
    assert.equal(sky.starsElement.style.visibility, 'visible');
    let renders = 0;
    const render = sky.renderGradient;
    sky.renderGradient = function (altitude) { renders++; return render.call(this, altitude); };
    sky.updateSky(date);
    sky.updateSky(date);
    assert.equal(renders, 0, 'unchanged altitude reuses the initialized gradient');
    window.SunCalc.getPosition = () => ({ altitude: 10 });
    sky.updateSky(new Date(2026, 0, 2, 12, 0, 0));
    assert.equal(sky.starsElement.style.visibility, 'hidden');
    assert.equal(sky.starLayersElements[0].style.animationPlayState, 'paused');
    sky.destroy();
    empty.destroy();
});

test('zero-size stars use one cancellable observer', async () => {
    const { DynamicSky, document, window } = load({ altitude: -10 });
    const observers = [];
    window.ResizeObserver = class {
        constructor(callback) { this.callback = callback; this.disconnected = false; observers.push(this); }
        observe() {}
        disconnect() { this.disconnected = true; }
    };
    const parent = document.createElement('div');
    parent.rect = { width: 0, height: 0 };
    document.body.appendChild(parent);
    addContainers(document, parent, 'deferred');
    const sky = new DynamicSky(containedOptions('deferred', { starLayers: 1, starDensity: 1 }));
    const date = new Date(2026, 0, 1, 22, 0, 0);
    await sky.init(date);
    sky.updateSky(date);
    assert.equal(observers.length, 1);
    assert.equal(sky.starLayersElements.length, 0);
    window.SunCalc.getPosition = () => ({ altitude: 10 });
    sky.updateSky(new Date(2026, 0, 2, 12, 0, 0));
    assert.equal(observers[0].disconnected, true);
    assert.equal(sky.starResizeObserver, null);
    parent.rect = { width: 400, height: 300 };
    observers[0].callback();
    assert.equal(sky.starLayersElements.length, 0, 'stale daylight callback creates no stars');
    parent.rect = { width: 0, height: 0 };
    window.SunCalc.getPosition = () => ({ altitude: -10 });
    sky.updateSky(date);
    assert.equal(observers.length, 2);
    const rotation = sky.starsElement.style.transform;
    parent.rect = { width: 400, height: 300 };
    observers[1].callback();
    assert.equal(observers[1].disconnected, true);
    assert.equal(sky.starLayersElements.length, 1);
    assert.equal(sky.starsElement.style.transform, rotation);
    assert.equal(sky.starLayersElements[0].style.animationPlayState, 'running');
    sky.destroy();
});

test('twilight remapping is continuous at dawn, sunrise, sunset, and dusk', async () => {
    const { DynamicSky, window } = load();
    const sunset = new Date(2026, 5, 1, 18, 0, 0);
    const dusk = new Date(2026, 5, 1, 19, 0, 0);
    const dawn = new Date(2026, 5, 2, 5, 0, 0);
    const sunrise = new Date(2026, 5, 2, 6, 0, 0);
    const altitudeBetween = (date, start, end, from, to) => {
        if (date <= start) return from;
        if (date >= end) return to;
        return from + ((date - start) / (end - start)) * (to - from);
    };
    window.SunCalc.getTimes = () => ({ sunset, dusk, dawn, sunrise });
    // SunCalc 2 solves geometric -0.833° but returns apparent altitude with refraction.
    const apparentHorizon = -0.349;
    const apparentTwilight = -5.516;
    window.SunCalc.getPosition = (date) => ({
        altitude: date >= dawn
            ? altitudeBetween(date, dawn, sunrise, apparentTwilight, apparentHorizon)
            : altitudeBetween(date, sunset, dusk, apparentHorizon, apparentTwilight)
    });
    const sky = new DynamicSky({ latitude: 37.77, longitude: -122.41, starLayers: 0 });
    await sky.init(new Date(2026, 5, 1, 12, 0, 0));
    sky.renderGradient = () => 'gradient';
    const renderAt = (date) => {
        sky.updateSky(date);
        return sky.lastGradientAltitude * 180 / Math.PI;
    };
    const boundaries = [sunset, dusk, dawn, sunrise];
    boundaries.forEach((boundary) => {
        const rendered = [
            renderAt(new Date(boundary - 1)),
            renderAt(boundary),
            renderAt(new Date(boundary.getTime() + 1))
        ];
        assert(Math.abs(rendered[1] - rendered[0]) < 0.01, `jump before ${boundary}`);
        assert(Math.abs(rendered[2] - rendered[1]) < 0.01, `jump after ${boundary}`);
    });
    sky.destroy();
});

test('website and release pipeline retain security controls', () => {
    const root = __dirname;
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const site = fs.readFileSync(path.join(root, 'site.js'), 'utf8');
    const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
    const workflow = fs.readFileSync(path.join(root, '.github/workflows/npm-publish.yml'), 'utf8');
    const headers = fs.readFileSync(path.join(root, '_headers'), 'utf8');
    assert(!html.includes('@main'));
    assert(!site.includes('innerHTML'));
    assert(!/script-src[^;]*unsafe-inline/.test(html));
    assert(!html.includes('fonts.googleapis.com'));
    assert(!html.includes('ipwho.is'));
    assert(html.includes('<script src="dynamic-sky.js"></script>'));
    assert(html.includes('cdn.jsdelivr.net/npm/dynamic-sky/dynamic-sky.js'));
    assert(!html.includes('dynamic-sky@'));
    assert(readme.includes('cdn.jsdelivr.net/npm/dynamic-sky/dynamic-sky.js'));
    assert(readme.includes('img.shields.io/npm/v/dynamic-sky'));
    assert(!readme.includes('dynamic-sky@'));
    assert(html.includes('<main id="main-content">'));
    assert(!html.includes('<h4>'));
    const markup = html.replace(/<code>[\s\S]*?<\/code>/g, '');
    assert(!/<script(?![^>]*\bsrc=)/.test(markup), 'executable scripts must be external');
    const ids = Array.from(markup.matchAll(/\bid="([^"]+)"/g), (match) => match[1]);
    assert.equal(new Set(ids).size, ids.length, 'HTML IDs must be unique');
    for (const match of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) {
        assert(fs.existsSync(path.join(root, match[1])), `missing local asset: ${match[1]}`);
    }
    assert(readme.includes('| `autoDetectLocation` | `boolean` | `false` |'));
    assert(!readme.includes('exact version and SRI hash together'));
    assert(!workflow.includes('workflow_dispatch'));
    assert(workflow.includes('name: npm'));
    assert(workflow.includes('git merge-base --is-ancestor HEAD origin/primary'));
    assert(workflow.includes('npm test'));
    assert(/actions\/checkout@[0-9a-f]{40}/.test(workflow));
    assert(/actions\/setup-node@[0-9a-f]{40}/.test(workflow));
    assert(headers.includes("frame-ancestors 'none'"));
    assert(headers.includes('Referrer-Policy: no-referrer'));
});
