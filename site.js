'use strict';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const narrowViewport = window.matchMedia('(max-width: 960px)');
const byId = (id) => document.getElementById(id);

function formatTime(minutes) {
    minutes = ((minutes % 1440) + 1440) % 1440;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const ampm = hours >= 12 ? 'PM' : 'AM';
    return `${(hours % 12 || 12).toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')} ${ampm}`;
}

function setReadout(element, time, label) {
    element.textContent = time;
    const caption = document.createElement('span');
    caption.textContent = label;
    element.appendChild(caption);
}

function announce(message) {
    const status = byId('site-status');
    if (status) status.textContent = message;
}

function showError(error) {
    console.error('Dynamic Sky demo:', error);
    const panel = byId('sky-error');
    if (panel) panel.hidden = false;
    document.documentElement.classList.add('sky-unavailable');
}

const CITIES = {
    'san-francisco': { lat: 37.7749, lng: -122.4194, name: 'San Francisco' },
    'new-york': { lat: 40.7128, lng: -74.0060, name: 'New York', coords: '40.71N, 74.01W' },
    'tokyo': { lat: 35.6762, lng: 139.6503, name: 'Tokyo', coords: '35.68N, 139.65E' },
    'london': { lat: 51.5074, lng: -0.1278, name: 'London', coords: '51.51N, 0.13W' },
    'sydney': { lat: -33.8688, lng: 151.2093, name: 'Sydney', coords: '33.87S, 151.21E' }
};
const COMPARE_IDS = ['san-francisco', 'new-york', 'tokyo', 'london'];

function bindScrub(skies, slider, opts) {
    skies = Array.isArray(skies) ? skies : [skies];
    const paint = () => {
        const minutes = Number.parseInt(slider.value, 10);
        const date = skies[0].minutesToDate(minutes);
        const timeString = formatTime(minutes);
        if (opts.timeEl) opts.timeEl.textContent = timeString;
        if (opts.consoleEl) opts.consoleEl.textContent = timeString;
        if (opts.readoutEl) setReadout(opts.readoutEl, timeString, opts.readoutLabel);
        slider.setAttribute('aria-valuetext', timeString);
        slider.style.setProperty('--progress', (minutes / 1440) * 100 + '%');
        skies.forEach((sky) => sky.updateSky(date));
    };
    slider.addEventListener('input', () => {
        if (opts.beforeInput) opts.beforeInput();
        paint();
    });
    return paint;
}

function lazyInit(element, setup) {
    let started = false;
    const start = () => {
        if (started) return;
        started = true;
        Promise.resolve().then(setup).catch(showError);
    };
    if (!('IntersectionObserver' in window)) {
        start();
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            start();
        }
    }, { rootMargin: '300px 0px', threshold: 0.01 });
    observer.observe(element);
}

document.querySelectorAll('.time-slider').forEach((slider) => { slider.disabled = true; });

const backgroundSky = new DynamicSky({
    skyContainer: '#background-sky',
    starsContainer: '#stars-container',
    latitude: CITIES['san-francisco'].lat,
    longitude: CITIES['san-francisco'].lng
});
backgroundSky.init(new Date()).then(() => {
    const slider = byId('background-slider');
    const paint = bindScrub(backgroundSky, slider, {
        timeEl: byId('background-time'),
        consoleEl: byId('console-time')
    });
    slider.value = backgroundSky.dateToMinutes();
    paint();
    slider.disabled = false;
}).catch(showError);

const productSky = new DynamicSky({
    skyContainer: '#product-sky',
    starsContainer: '#product-stars',
    latitude: CITIES['san-francisco'].lat,
    longitude: CITIES['san-francisco'].lng
});
lazyInit(byId('product-example'), () => {
    const slider = byId('product-slider');
    slider.value = 1080;
    return productSky.init(productSky.minutesToDate(1080)).then(() => {
        const paint = bindScrub(productSky, slider, {
            timeEl: byId('product-time'),
            readoutEl: byId('product-readout'),
            readoutLabel: 'Sky time'
        });
        paint();
        slider.disabled = false;
    });
});

const comparisonSkies = COMPARE_IDS.map((id, index) => {
    const loc = CITIES[id];
    return new DynamicSky({
        skyContainer: `#compare-${index + 1}-sky`,
        starsContainer: `#compare-${index + 1}-stars`,
        latitude: loc.lat,
        longitude: loc.lng
    });
});

lazyInit(byId('cities-example'), () => {
    const slider = byId('compare-slider');
    slider.value = 600;
    const initialDate = comparisonSkies[0].minutesToDate(600);
    return Promise.all(comparisonSkies.map((sky) => sky.init(initialDate))).then(() => {
        const citiesSection = byId('cities-example');
        const toggle = byId('compare-toggle');
        let auto = !reduceMotion.matches;
        let onScreen = false;
        let timer = 0;

        const stopAutoTick = () => {
            if (timer) clearInterval(timer);
            timer = 0;
        };
        const armAutoTick = () => {
            stopAutoTick();
            if (!auto || !onScreen || document.hidden) return;
            timer = setInterval(() => {
                slider.value = (Number.parseInt(slider.value, 10) + 24) % 1440;
                paint();
            }, 200);
        };
        const setAuto = (next) => {
            auto = next;
            toggle.textContent = auto ? 'Pause animation' : 'Play animation';
            toggle.setAttribute('aria-pressed', String(auto));
            armAutoTick();
        };
        const paint = bindScrub(comparisonSkies, slider, {
            timeEl: byId('compare-time'),
            beforeInput: () => setAuto(false)
        });

        slider.addEventListener('pointerdown', () => setAuto(false));
        toggle.addEventListener('click', () => setAuto(!auto));
        paint();
        slider.disabled = false;
        toggle.disabled = false;
        setAuto(auto);

        if ('IntersectionObserver' in window) {
            new IntersectionObserver(([entry]) => {
                onScreen = entry.isIntersecting;
                armAutoTick();
            }, { threshold: 0.15 }).observe(citiesSection);
        } else {
            onScreen = true;
            armAutoTick();
        }

        reduceMotion.addEventListener('change', () => {
            if (reduceMotion.matches) setAuto(false);
        });
        document.addEventListener('visibilitychange', armAutoTick);
    });
});

let currentTravelLocation = 'new-york';
const PINNED_TRAVEL_MINUTES = 960;
const travelSky = new DynamicSky({
    skyContainer: '#travel-sky',
    starsContainer: '#travel-stars',
    latitude: CITIES[currentTravelLocation].lat,
    longitude: CITIES[currentTravelLocation].lng
});

lazyInit(byId('travel-example'), () => {
    const pinnedDate = travelSky.minutesToDate(PINNED_TRAVEL_MINUTES);
    return travelSky.init(pinnedDate).then(() => {
        const place = byId('travel-place');
        const readout = byId('travel-readout');
        const coords = byId('travel-coords');
        const pinnedLabel = formatTime(PINNED_TRAVEL_MINUTES);

        const renderTravel = () => {
            const loc = CITIES[currentTravelLocation];
            place.textContent = loc.name;
            coords.textContent = loc.coords;
            setReadout(readout, pinnedLabel, 'Your device time');
            travelSky.setLocation(loc.lat, loc.lng);
            travelSky.updateSky(pinnedDate);
            announce(`Atmosphere updated for ${loc.name}.`);
        };

        document.querySelectorAll('.location-btn:not(#compare-toggle)').forEach((btn) => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.location-btn:not(#compare-toggle)').forEach((other) => {
                    other.classList.remove('active');
                    other.setAttribute('aria-pressed', 'false');
                });
                btn.classList.add('active');
                btn.setAttribute('aria-pressed', 'true');
                currentTravelLocation = btn.dataset.location;
                renderTravel();
            });
        });

        renderTravel();
    });
});

(function wirePage() {
    const syncMotion = () => {
        document.documentElement.classList.toggle('motion-static', reduceMotion.matches || narrowViewport.matches);
        if (reduceMotion.matches || narrowViewport.matches) {
            document.querySelectorAll('.is-focused').forEach((el) => el.classList.remove('is-focused'));
        }
    };
    syncMotion();
    reduceMotion.addEventListener('change', syncMotion);
    narrowViewport.addEventListener('change', syncMotion);

    const wireSlider = (slider) => {
        const setProgress = () => {
            const min = Number(slider.min || 0);
            const max = Number(slider.max || 100);
            const val = Number(slider.value || 0);
            const pct = max === min ? 0 : ((val - min) / (max - min)) * 100;
            slider.style.setProperty('--progress', pct + '%');
        };
        const scrubOn = () => slider.classList.add('is-scrubbing');
        const scrubOff = () => slider.classList.remove('is-scrubbing');
        setProgress();
        slider.addEventListener('input', setProgress);
        slider.addEventListener('pointerdown', scrubOn);
        slider.addEventListener('pointerup', scrubOff);
        slider.addEventListener('pointercancel', scrubOff);
        slider.addEventListener('blur', scrubOff);
    };
    document.querySelectorAll('.time-slider').forEach(wireSlider);

    document.querySelectorAll('.slider-container, .stage-dock').forEach((box) => {
        const slider = box.querySelector('.time-slider');
        const label = box.querySelector('.slider-label span:last-child, .console-time');
        if (!slider || !label) return;
        const on = () => label.classList.add('is-ticking');
        const off = () => label.classList.remove('is-ticking');
        slider.addEventListener('pointerdown', on);
        slider.addEventListener('pointerup', off);
        slider.addEventListener('pointercancel', off);
        slider.addEventListener('blur', off);
    });

    const moreBtn = document.querySelector('.more-toggle');
    const morePanel = byId('more-panel');
    const moreLabel = moreBtn && moreBtn.querySelector('.more-toggle-label');
    if (moreBtn && morePanel) {
        morePanel.hidden = true;
        moreBtn.addEventListener('click', () => {
            const next = moreBtn.getAttribute('aria-expanded') !== 'true';
            moreBtn.setAttribute('aria-expanded', String(next));
            morePanel.hidden = !next;
            if (moreLabel) moreLabel.textContent = next ? 'Hide snippets' : 'Show snippets';
            window.clearTimeout(settleTimer);
            settleTimer = window.setTimeout(settleStages, 20);
        });
    }

    document.querySelectorAll('.code-accordion-header').forEach((btn, index) => {
        const panel = btn.nextElementSibling;
        if (!panel) return;
        panel.id = `recipe-panel-${index + 1}`;
        panel.hidden = true;
        btn.setAttribute('aria-controls', panel.id);
        btn.addEventListener('click', () => {
            const expanded = btn.getAttribute('aria-expanded') !== 'true';
            btn.setAttribute('aria-expanded', String(expanded));
            btn.classList.toggle('expanded', expanded);
            panel.hidden = !expanded;
        });
    });

    const stageSections = [
        byId('top'),
        document.querySelector('.examples-intro'),
        byId('product-example'),
        byId('cities-example'),
        byId('travel-example'),
        byId('install'),
        byId('snippets')
    ].filter(Boolean);

    const clearFocused = () => {
        document.querySelectorAll('.is-focused').forEach((el) => el.classList.remove('is-focused'));
    };

    const brandLockup = byId('brand-lockup');
    if (brandLockup && !reduceMotion.matches && 'IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    if (!brandLockup.classList.contains('is-collapsed')) return;
                    void brandLockup.getBoundingClientRect();
                    brandLockup.classList.remove('is-collapsed');
                } else {
                    brandLockup.classList.add('is-collapsed');
                }
            });
        }, { threshold: 0.35 }).observe(brandLockup);
    } else if (brandLockup) {
        brandLockup.classList.remove('is-collapsed');
    }

    function settleStages() {
        if (reduceMotion.matches || narrowViewport.matches) return;
        const focusY = window.innerHeight * 0.42;
        let best = null;
        let bestDist = Infinity;
        stageSections.forEach((section) => {
            const rect = section.getBoundingClientRect();
            if (rect.bottom < 80 || rect.top > window.innerHeight - 80) return;
            const dist = Math.abs((rect.top + rect.bottom) / 2 - focusY);
            if (dist < bestDist) {
                bestDist = dist;
                best = section;
            }
        });
        clearFocused();
        if (best) best.classList.add('is-focused');
    }

    let scrolling = false;
    let settleTimer = 0;
    window.addEventListener('scroll', () => {
        if (reduceMotion.matches || narrowViewport.matches) return;
        if (!scrolling) {
            scrolling = true;
            clearFocused();
        }
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => {
            scrolling = false;
            settleStages();
        }, 160);
    }, { passive: true });
    settleStages();
})();

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (event) {
        const href = this.getAttribute('href');
        const target = href.length > 1 && document.querySelector(href);
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
        history.pushState(null, '', href);
    });
});

document.querySelectorAll('.code-block').forEach((block) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.textContent = 'Copy';
    btn.ariaLabel = 'Copy code to clipboard';
    block.appendChild(btn);
    let resetTimer = 0;

    btn.addEventListener('click', async (event) => {
        event.stopPropagation();
        const code = block.querySelector('code')?.textContent || '';
        if (!code) return;
        clearTimeout(resetTimer);
        btn.disabled = true;
        try {
            if (!navigator.clipboard) throw new Error('Clipboard unavailable');
            await navigator.clipboard.writeText(code);
            btn.textContent = 'Copied!';
            btn.classList.add('copied');
            btn.ariaLabel = 'Copied successfully';
            announce('Code copied to clipboard.');
        } catch (error) {
            btn.textContent = 'Error';
            btn.classList.remove('copied');
            btn.ariaLabel = 'Copy failed';
            announce('Copy failed. Select the code and copy it manually.');
        } finally {
            btn.disabled = false;
            resetTimer = setTimeout(() => {
                btn.textContent = 'Copy';
                btn.classList.remove('copied');
                btn.ariaLabel = 'Copy code to clipboard';
            }, 2000);
        }
    });
});

byId('sky-retry')?.addEventListener('click', () => window.location.reload());
