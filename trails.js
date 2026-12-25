// Trail finder: search public MTB trails around a city, show them on a map,
// and show weather + terrain for the selected trail.
(function () {
    const API = window.MTB_API_BASE;
    const LEVEL_COLORS = {
        easy: '#2f9e44',
        medium: '#1c7ed6',
        hard: '#e03131',
        expert: '#212529',
        unknown: '#868e96'
    };

    const form = document.getElementById('trail-search-form');
    if (!form || typeof L === 'undefined') return;

    const cityInput = document.getElementById('trail-city');
    const radiusInput = document.getElementById('trail-radius');
    const statusEl = document.getElementById('trail-status');
    const resultsEl = document.getElementById('trail-results');
    const resultsTitle = document.getElementById('results-title');
    const detailsEl = document.getElementById('trail-details');
    const sideEl = document.getElementById('trail-side');
    let listScroll = 0; // list position to come back to from the details
    const filtersEl = document.getElementById('trail-filters');
    const filterBar = document.getElementById('tf-bar');
    const shownEl = document.getElementById('tf-shown');
    const resetBtn = document.getElementById('tf-reset');
    const areasNote = document.getElementById('tf-areas');
    const areasText = document.getElementById('tf-areas-text');
    const submitBtn = form.querySelector('button[type="submit"]');
    const cityWeatherEl = document.getElementById('city-weather');
    const resultsSection = document.getElementById('results-section');
    const homeBlocks = document.querySelectorAll('.home-block'); // shown only before the first search
    const placeCards = [...document.querySelectorAll('.place-card')];

    // ===== Map =====
    const map = L.map('trail-map', { scrollWheelZoom: false }).setView([50.78, 15.6], 6);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    map.on('click', () => map.scrollWheelZoom.enable());

    let trails = [];
    let layers = new Map(); // trail id -> Leaflet layer
    let areaLayers = []; // [{ area, layer }] bike parks and trail centres
    let selectedId = null;
    let lastCity = '';
    let favoriteIds = new Set();
    let cityWeather = null; // { place, w } for re-rendering on language change
    let lastMode = 'official'; // search mode of the shown results
    let lastRadius = 10;

    // My bike (bike.js): without a saved bike nothing about the list changes
    const bikeRow = document.getElementById('bike-row');
    let bike = null;
    let bikeEval = null;
    let bikeOnly = false; // show only the trails that match the bike
    function readBike() {
        bike = window.mtbGarage ? window.mtbGarage.current() : null;
        bikeEval = bike ? window.mtbBike.evaluate(bike) : null;
        if (!bike) bikeOnly = false;
    }
    readBike();
    const fitOf = t => (bikeEval ? window.mtbBike.match(t, bikeEval) : null);
    const FIT_ORDER = { ok: 0, edge: 1, unknown: 2, no: 3 };
    const FIT_MARK = { ok: '✓', edge: '~', no: '✕' };

    // ===== Helpers =====
    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function safeUrl(url) {
        try {
            const u = new URL(url);
            return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
        } catch (e) {
            return null;
        }
    }

    const T = (key, vars) => window.i18n.t(key, vars);

    // Status text is kept as a function so it can be re-rendered when the language changes.
    let statusRender = null;
    let statusIsError = false;
    function setStatus(render, isError) {
        statusRender = typeof render === 'function' ? render : () => render;
        statusIsError = !!isError;
        statusEl.textContent = statusRender();
        statusEl.classList.toggle('is-error', statusIsError);
    }

    function kindLabel(t) {
        return T(`kind.${t.kindCode || 'other'}`);
    }

    function difficultyLabel(t) {
        const level = T(`lvl.${t.difficulty.level}`);
        return t.difficulty.scale ? `${t.difficulty.scale} – ${level}` : level;
    }

    function trailName(t) {
        return t.unnamedIndex ? T('tr.unnamed', { kind: kindLabel(t), n: t.unnamedIndex }) : t.name;
    }

    function disciplineSource(t) {
        const d = t.discipline;
        if (d.by === 'area') return d.area ? T('disc.by.area', { area: d.area }) : T('disc.by.areaNoName');
        return T(`disc.by.${d.by}`);
    }

    function disciplineLabel(t) {
        return t.discipline ? T(`disc.${t.discipline.code}`) : '';
    }

    // ===== Filters =====
    // Each group keeps the options the user ticked. An empty group means "all".
    // Groups combine with AND, options inside one group with OR.
    const KIND_GROUP = { official: 'official', mtb: 'mtb', path: 'path', bridleway: 'path', other: 'path', track: 'track', cycleway: 'track', user: 'user' };
    const FILTER_GROUPS = [
        {
            key: 'level', title: 'tr.difficulty', options: ['easy', 'medium', 'hard', 'expert', 'unknown'],
            label: v => T(`lvl.${v}`), dot: v => `lvl-${v}`, value: t => t.difficulty.level
        },
        {
            key: 'kind', title: 'tf.kind', options: ['official', 'mtb', 'path', 'track', 'user'],
            label: v => T(`tf.kind.${v}`), value: t => KIND_GROUP[t.kindCode] || 'path'
        },
        {
            key: 'len', title: 'tf.len', options: ['short', 'mid', 'long'],
            label: v => T(`tf.len.${v}`), value: t => t.lengthKm < 5 ? 'short' : t.lengthKm <= 20 ? 'mid' : 'long'
        },
        {
            key: 'disc', title: 'tf.disc', options: ['downhill', 'enduro', 'xc', 'bikepark', 'none'],
            label: v => T(`disc.${v}`), value: t => (t.discipline && t.discipline.code) || 'none'
        }
    ];
    const selected = Object.fromEntries(FILTER_GROUPS.map(g => [g.key, new Set()]));
    const CHEVRON = '<svg class="tf-chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    const makeDropdown = (window.mtbHeader && window.mtbHeader.makeDropdown) || ((button, panel) => {
        panel.hidden = true;
        button.addEventListener('click', () => { panel.hidden = !panel.hidden; });
    });

    function buildFilterBar() {
        filterBar.innerHTML = FILTER_GROUPS.map(g => `
            <div class="tf-group" data-group="${g.key}">
                <button type="button" class="tf-btn" id="tf-btn-${g.key}">
                    <span class="tf-name"></span><span class="tf-value"></span>${CHEVRON}
                </button>
                <div class="tf-panel" id="tf-panel-${g.key}" role="group" aria-labelledby="tf-title-${g.key}">
                    <div class="tf-panel-head">
                        <strong class="tf-panel-title" id="tf-title-${g.key}"></strong>
                        <button type="button" class="tf-link tf-clear-group"></button>
                    </div>
                    ${g.options.map(v => `
                    <label class="tf-opt" data-value="${v}">
                        <input type="checkbox" value="${v}">
                        ${g.dot ? `<span class="dot ${g.dot(v)}" aria-hidden="true"></span>` : ''}
                        <span class="tf-opt-label"></span>
                        <span class="tf-n"></span>
                    </label>`).join('')}
                    <p class="tf-note" hidden></p>
                </div>
            </div>`).join('');
        for (const box of filterBar.querySelectorAll('.tf-group')) {
            makeDropdown(box.querySelector('.tf-btn'), box.querySelector('.tf-panel'));
        }
    }

    function passes(t, skipKey) {
        if (bikeOnly && skipKey !== 'fit' && fitOf(t).v !== 'ok') return false;
        return FILTER_GROUPS.every(g => g.key === skipKey || !selected[g.key].size || selected[g.key].has(g.value(t)));
    }

    function anyFilter() {
        return bikeOnly || FILTER_GROUPS.some(g => selected[g.key].size > 0);
    }

    function filterNote(key) {
        if (key === 'kind' && lastMode === 'official') {
            return `${escapeHtml(T('tf.kindHint'))} <button type="button" class="tf-link" data-act="mode-all">${escapeHtml(T('tf.kindHintBtn'))}</button>`;
        }
        if (key === 'disc') return T('tf.discNote'); // trusted text from i18n.js, has a link
        return '';
    }

    // Button texts, option labels and counts. Each count says how many trails the option
    // would show together with the other groups' filters.
    function updateFilterUi(visibleCount) {
        for (const g of FILTER_GROUPS) {
            const box = filterBar.querySelector(`[data-group="${g.key}"]`);
            const sel = selected[g.key];
            const picked = g.options.filter(v => sel.has(v));
            box.querySelector('.tf-name').textContent = T(g.title);
            box.querySelector('.tf-panel-title').textContent = T(g.title);
            box.querySelector('.tf-value').textContent = !picked.length ? T('tf.any')
                : picked.length === 1 ? g.label(picked[0]) : T('tf.nSelected', { n: picked.length });
            box.classList.toggle('is-active', picked.length > 0);
            const clear = box.querySelector('.tf-clear-group');
            clear.textContent = T('tf.clearGroup');
            clear.hidden = !picked.length;

            const others = trails.filter(t => passes(t, g.key));
            for (const opt of box.querySelectorAll('.tf-opt')) {
                const v = opt.dataset.value;
                const n = others.filter(t => g.value(t) === v).length;
                opt.hidden = !sel.has(v) && !trails.some(t => g.value(t) === v);
                opt.classList.toggle('is-zero', n === 0);
                opt.querySelector('input').checked = sel.has(v);
                opt.querySelector('.tf-opt-label').textContent = g.label(v);
                opt.querySelector('.tf-n').textContent = n;
            }
            // Only replace the note when it changes, so a click on its button is not lost.
            const note = filterNote(g.key);
            const noteEl = box.querySelector('.tf-note');
            if (noteEl.dataset.src !== note) {
                noteEl.innerHTML = note;
                noteEl.dataset.src = note;
            }
            noteEl.hidden = !note;
        }
        renderBikeRow();
        shownEl.textContent = T('tf.shown', { shown: visibleCount, total: trails.length });
        resetBtn.hidden = !anyFilter();
    }

    // ===== My bike =====
    // The search goes along, so the builder can bring the rider back to the same place
    function builderUrl() {
        const params = new URLSearchParams();
        if (lastCity) params.set('city', lastCity);
        if (lastMode === 'all') params.set('mode', 'all');
        if (lastRadius !== 10) params.set('radius', lastRadius);
        const query = params.toString();
        return `bike.html${query ? `?${query}` : ''}`;
    }

    function fitReason(fit) {
        return fit.why.map(part => T(`fit.why.${part}`)).join(', ');
    }

    function renderBikeRow() {
        if (!window.mtbGarage) return;
        if (!bike) {
            bikeRow.innerHTML = `<span>${escapeHtml(T('fit.invite'))}</span> <a href="${escapeHtml(builderUrl())}">${escapeHtml(T(window.mtbGarage.signedIn() ? 'fit.inviteLink' : 'fit.inviteLogin'))}</a>`;
            return;
        }
        const n = { ok: 0, edge: 0, no: 0, unknown: 0 };
        for (const t of trails) if (passes(t, 'fit')) n[fitOf(t).v]++;
        // Keep the switch in place while its texts change, so the keyboard focus is not lost
        const bikes = window.mtbGarage.list();
        const many = bikes.length > 1;
        if (!bikeRow.querySelector('#bike-only') || many !== !!bikeRow.querySelector('#bike-pick')) {
            bikeRow.innerHTML = `
                <span class="bike-row-name">${many ? '<label class="bike-row-label" for="bike-pick"></label>' : '<span class="bike-row-label"></span>'} ${many ? '<select id="bike-pick"></select>' : '<strong></strong>'} <a></a></span>
                <span class="bike-row-counts"></span>
                <label class="bike-only"><input type="checkbox" id="bike-only"> <span></span></label>`;
        }
        bikeRow.querySelector('.bike-row-label').textContent = T('fit.myBike');
        if (many) {
            const pick = bikeRow.querySelector('#bike-pick');
            pick.innerHTML = bikes.map(b => `<option value="${escapeHtml(b.id)}">${escapeHtml(window.mtbGarage.title(b))}</option>`).join('');
            pick.value = bike.id;
        } else {
            bikeRow.querySelector('strong').textContent = window.mtbGarage.title(bike);
        }
        const link = bikeRow.querySelector('a');
        link.href = builderUrl();
        link.textContent = T('fit.change');
        bikeRow.querySelector('.bike-row-counts').innerHTML = ['ok', 'edge', 'no', 'unknown']
            .filter(v => n[v]).map(v => `<span class="fit fit-${v}">${FIT_MARK[v] ? `${FIT_MARK[v]} ` : ''}${escapeHtml(T(`fit.${v}`))}: ${n[v]}</span>`).join('');
        bikeRow.querySelector('#bike-only').checked = bikeOnly;
        bikeRow.querySelector('.bike-only span').textContent = T('fit.only');
    }

    // Filters live in the address too (index.html?disc=downhill&kind=mtb), so a link can preset them.
    function readFilterParams(params) {
        for (const g of FILTER_GROUPS) {
            const values = (params.get(g.key) || '').split(',').filter(v => g.options.includes(v));
            selected[g.key] = new Set(values);
        }
        bikeOnly = !!bike && params.get('fit') === '1';
    }

    function writeFilterParams() {
        const url = new URL(window.location.href);
        for (const g of FILTER_GROUPS) {
            const picked = g.options.filter(v => selected[g.key].has(v));
            if (picked.length) url.searchParams.set(g.key, picked.join(','));
            else url.searchParams.delete(g.key);
        }
        if (bikeOnly) url.searchParams.set('fit', '1'); else url.searchParams.delete('fit');
        history.replaceState(null, '', url.pathname + url.search.replace(/%2C/gi, ',') + url.hash);
    }

    function presetSummary() {
        const list = FILTER_GROUPS.filter(g => selected[g.key].size)
            .map(g => `${T(g.title)}: ${g.options.filter(v => selected[g.key].has(v)).map(g.label).join(', ')}`);
        if (bikeOnly) list.unshift(`${T('fit.only')} (${bikeName()})`);
        return list.join('; ');
    }

    // Nothing passes the filters: offer to clear them or to search a wider area.
    function emptyListHtml() {
        const wider = nextRadius();
        return `<li class="trail-empty">${escapeHtml(T('tr.noMatch'))}
            <span class="trail-empty-actions">
                <button type="button" class="tf-link" data-act="reset">${escapeHtml(T('tf.reset'))}</button>
                ${wider ? `<button type="button" class="tf-link" data-act="wider">${escapeHtml(T('tf.wider', { radius: wider }))}</button>` : ''}
            </span></li>`;
    }

    function nextRadius() {
        const values = [...radiusInput.options].map(o => o.value);
        return values[values.indexOf(String(lastRadius)) + 1] || null;
    }

    function filtersChanged() {
        writeFilterParams();
        if (!trails.length) return;
        applyFilter();
        fitToVisible();
    }

    // Zoom the map to the trails the filters show, so a few short lines are easy to find.
    function fitToVisible() {
        const visible = trails.filter(t => passes(t)).map(t => layers.get(t.id)).filter(Boolean);
        if (!visible.length) return;
        const bounds = L.latLngBounds([]);
        for (const layer of visible) bounds.extend(layer.getBounds());
        if (bounds.isValid()) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }

    function resetFilters() {
        for (const g of FILTER_GROUPS) selected[g.key].clear();
        bikeOnly = false;
        filtersChanged();
    }

    function token() {
        return localStorage.getItem('token');
    }

    // ===== Search =====
    async function search(city, radius, mode, focusId) {
        lastCity = city;
        submitBtn.disabled = true;
        setStatus(() => T('tr.searching', { city }));
        scrollToResults();
        // The free Render server sleeps when idle and needs up to a minute to wake up.
        const slowTimer = setTimeout(() => setStatus(() => T('tr.slow')), 8000);

        try {
            const params = new URLSearchParams({ city, radius, mode, lang: window.i18n.lang });
            const res = await fetch(`${API}/trails/search?${params}`);
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                if (data.detail) console.warn('Trail search failed:', data.detail);
                setStatus(() => window.i18n.error(data, 'err.TRAILS_FAILED', { city }), true);
                return;
            }

            trails = data.trails;
            lastMode = data.mode;
            lastRadius = data.radiusKm;
            showResults(data);
            document.getElementById('add-trail-link').href = `add-trail.html?city=${encodeURIComponent(city)}`;
            const url = new URL(window.location.href);
            url.searchParams.set('city', city);
            if (data.mode === 'all') url.searchParams.set('mode', 'all'); else url.searchParams.delete('mode');
            if (String(data.radiusKm) !== '10') url.searchParams.set('radius', data.radiusKm); else url.searchParams.delete('radius');
            history.replaceState(null, '', url.pathname + url.search.replace(/%2C/gi, ',') + url.hash);

            const focus = focusId && trails.find(x => x.id === focusId);
            if (focus) selectTrail(focus.id, true);
            else scrollToResults();
        } catch (err) {
            console.error(err);
            setStatus(() => T('tr.offline'), true);
        } finally {
            clearTimeout(slowTimer);
            submitBtn.disabled = false;
        }
    }

    // The results are hidden until the first search. Leaflet measures its box only when shown.
    function revealMap() {
        if (!resultsSection.hidden) return;
        resultsSection.hidden = false;
        resultsSection.querySelector('.container').prepend(statusEl);
        homeBlocks.forEach(el => { el.hidden = true; });
        map.invalidateSize();
    }

    // Bring the status line (and what follows it: weather, filters, map) to the top of the screen
    function scrollToResults() {
        if (resultsSection.hidden) { // still under the search form
            statusEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
            return;
        }
        const header = document.querySelector('.main-header');
        const offset = (header ? header.offsetHeight : 0) + 12;
        const top = statusEl.getBoundingClientRect().top;
        if (Math.abs(top - offset) < 8) return;
        window.scrollTo({ top: window.scrollY + top - offset, behavior: 'smooth' });
    }

    function showResults(data) {
        revealMap();
        clearMap();
        hideDetails();
        selectedId = null;
        loadCityWeather(data.place);

        map.setView([data.place.lat, data.place.lon], data.radiusKm <= 5 ? 13 : data.radiusKm <= 10 ? 12 : 11);
        L.circleMarker([data.place.lat, data.place.lon], { radius: 7, color: '#0f120f', weight: 2, fillColor: '#c6ff3d', fillOpacity: 1 })
            .bindTooltip(escapeHtml(data.place.name.split(',')[0]))
            .addTo(map);

        if (!data.trails.length) {
            const vars = { radius: data.radiusKm, place: data.place.name };
            setStatus(() => T(data.mode === 'official' ? 'tr.noneOfficial' : 'tr.noneAll', vars));
            resultsTitle.hidden = true;
            resultsEl.innerHTML = '';
            filtersEl.hidden = true;
            return;
        }

        const vars = { total: data.total, count: data.count, radius: data.radiusKm, place: data.place.name };
        setStatus(() => T(data.total > data.count ? 'tr.foundMore' : 'tr.found', vars));
        filtersEl.hidden = false;
        resultsTitle.hidden = false;

        drawAreas(data.areas || []);
        for (const t of data.trails) {
            const layer = L.polyline(t.lines, {
                color: LEVEL_COLORS[t.difficulty.level] || LEVEL_COLORS.unknown,
                weight: t.official ? 5 : 4,
                opacity: lineOpacity(t),
                dashArray: t.difficulty.level === 'unknown' && !t.official ? '6 6' : null
            });
            layer.bindTooltip(escapeHtml(trailName(t)), { sticky: true });
            layer.on('click', () => selectTrail(t.id, false));
            layers.set(t.id, layer);
        }
        applyFilter();
        if (anyFilter()) fitToVisible();
    }

    function clearMap() {
        map.eachLayer(l => { if (!(l instanceof L.TileLayer)) map.removeLayer(l); });
        layers = new Map();
        areaLayers = [];
        areasNote.hidden = true;
    }

    // Bike parks and trail centres as dashed outlines under the trails
    function areaLabel(a) {
        return `${a.name || T('area.noName')} · ${T(`disc.${a.discipline}`)}`;
    }

    function drawAreas(areas) {
        for (const area of areas) {
            const layer = L.polygon(area.polygons, {
                color: '#c6ff3d', weight: 2, dashArray: '6 5', fillColor: '#c6ff3d', fillOpacity: 0.08
            });
            layer.bindTooltip(escapeHtml(areaLabel(area)), { sticky: true });
            layer.addTo(map);
            areaLayers.push({ area, layer });
        }
        renderAreasNote();
    }

    function renderAreasNote() {
        areasNote.hidden = !areaLayers.length;
        areasText.textContent = T('area.legend', { n: areaLayers.length });
    }

    function applyFilter() {
        const visible = trails.filter(t => passes(t));
        if (bike) visible.sort((a, b) => FIT_ORDER[fitOf(a).v] - FIT_ORDER[fitOf(b).v]);
        const visibleIds = new Set(visible.map(t => t.id));

        for (const t of trails) {
            const layer = layers.get(t.id);
            if (!layer) continue;
            // the open trail stays on the map even if the filters hide it from the list
            if (visibleIds.has(t.id) || t.id === selectedId) layer.addTo(map); else map.removeLayer(layer);
        }

        resultsEl.innerHTML = visible.map(t => `
            <li>
                <button type="button" class="trail-item${t.id === selectedId ? ' is-selected' : ''}" data-id="${escapeHtml(t.id)}" aria-pressed="${t.id === selectedId}">
                    <span class="dot lvl-${escapeHtml(t.difficulty.level)}" aria-hidden="true"></span>
                    <span class="trail-item-body">
                        <strong>${escapeHtml(trailName(t))}</strong>
                        <span class="trail-item-meta">${window.mtbReviews.badge(t.rating)}${t.rating ? ' · ' : ''}${escapeHtml(kindLabel(t))} · ${t.lengthKm} km · ${escapeHtml(difficultyLabel(t))}${t.discipline && t.discipline.by !== 'route' ? ` · ${escapeHtml(disciplineLabel(t))}` : ''}</span>
                        ${fitBadge(t)}
                    </span>
                    ${favoriteIds.has(t.id) ? `<span class="fav-mark" title="${escapeHtml(T('tr.inFav'))}" aria-label="${escapeHtml(T('tr.inFav'))}">♥\uFE0E</span>` : ''}
                </button>
            </li>`).join('') || emptyListHtml();
        updateFilterUi(visible.length);
    }

    function fitBadge(t) {
        const fit = fitOf(t);
        return fit && FIT_MARK[fit.v] ? `<span class="fit fit-${fit.v}">${FIT_MARK[fit.v]} ${escapeHtml(T(`fit.${fit.v}`))}</span>` : '';
    }

    // Lines of trails that do not suit the bike are fainter
    function lineOpacity(t) {
        const fit = fitOf(t);
        return fit && fit.v === 'no' ? 0.4 : 0.85;
    }

    // ===== Trail details =====
    function selectTrail(id, scrollToMap) {
        const t = trails.find(x => x.id === id);
        if (!t) return;
        selectedId = id;

        for (const [lid, layer] of layers) {
            const tr = trails.find(x => x.id === lid);
            layer.setStyle({ weight: lid === id ? 8 : (tr.official ? 5 : 4), opacity: lid === id ? 1 : 0.55 });
        }
        const layer = layers.get(id);
        if (layer) {
            if (!map.hasLayer(layer)) layer.addTo(map);
            layer.bringToFront();
            map.fitBounds(layer.getBounds(), { padding: [30, 30], maxZoom: 15 });
        }
        applyFilter();
        renderDetails(t);
        if (scrollToMap) scrollMapIntoView();
    }

    // Put the top of the map just under the sticky header, unless it is already in view
    function scrollMapIntoView() {
        const header = document.querySelector('.main-header');
        const offset = (header ? header.offsetHeight : 0) + 12;
        const top = document.getElementById('trail-map').getBoundingClientRect().top;
        if (top >= offset && top < window.innerHeight * 0.25) return;
        window.scrollTo({ top: window.scrollY + top - offset, behavior: 'smooth' });
    }

    function renderDetails(t) {
        const osm = safeUrl(t.osmUrl);
        const website = t.website ? safeUrl(t.website) : null;
        const [lat, lon] = t.center;
        const isFav = favoriteIds.has(t.id);

        detailsEl.innerHTML = `
            <button type="button" class="details-close">← ${escapeHtml(T('tr.backToList'))}</button>
            <h3>${escapeHtml(trailName(t))}</h3>
            <p class="details-rating"><button type="button" class="tf-link" id="rating-jump"></button></p>
            <p class="details-tags">
                <span class="tag lvl-bg-${escapeHtml(t.difficulty.level)}">${escapeHtml(difficultyLabel(t))}</span>
                <span class="tag">${escapeHtml(kindLabel(t))}</span>
                <span class="tag">${t.lengthKm} km</span>
                ${t.discipline ? `<span class="tag">${escapeHtml(disciplineLabel(t))} <small>(${escapeHtml(disciplineSource(t))})</small></span>` : ''}
                ${t.surface ? `<span class="tag">${escapeHtml(T('tr.surface', { surface: window.i18n.surface(t.surface) }))}</span>` : ''}
            </p>
            <div class="details-summary">
                <p><strong>${escapeHtml(T('ds.title'))}</strong> ${escapeHtml(summaryText(t))} <span id="terrain-text">${escapeHtml(T('ds.terrainLoading'))}</span></p>
                ${t.description ? `<p class="details-desc"><strong>${escapeHtml(T(t.kindCode === 'user' ? 'ds.author' : 'ds.osm'))}</strong> ${escapeHtml(t.description)}</p>` : ''}
                ${t.kindCode === 'user' ? `<p class="details-desc">${escapeHtml(T('ds.addedBy', { nick: t.author || T('rv.rider') }))}</p>` : ''}
            </div>
            ${fitBlock(t)}
            <div class="details-block" id="weather-box"><strong>${T('tr.weatherOn')}</strong> <span>${T('tr.weatherLoading')}</span></div>
            <div class="details-actions">
                <button type="button" class="btn btn-small" id="fav-btn">${T(isFav ? 'tr.removeFav' : 'tr.saveFav')}</button>
                <a class="btn btn-small btn-outline" href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}" target="_blank" rel="noopener">${T('tr.directions')}</a>
                ${osm ? `<a class="btn btn-small btn-outline" href="${escapeHtml(osm)}" target="_blank" rel="noopener">${T('tr.viewOsm')}</a>` : ''}
                ${website ? `<a class="btn btn-small btn-outline" href="${escapeHtml(website)}" target="_blank" rel="noopener">${T('tr.website')}</a>` : ''}
            </div>
            <p class="details-fav-msg" id="fav-msg" role="status" aria-live="polite"></p>
            <section class="reviews" id="trail-reviews" tabindex="-1" aria-label="${escapeHtml(T('rv.title'))}"></section>`;
        if (detailsEl.hidden) listScroll = resultsEl.scrollTop;
        detailsEl.hidden = false;
        sideEl.classList.add('show-details');
        detailsEl.scrollTop = 0;

        detailsEl.querySelector('.details-close').addEventListener('click', closeDetails);
        detailsEl.querySelector('#fav-btn').addEventListener('click', () => toggleFavorite(t));
        // The reviews are at the end of the card: a short way there from the top
        const jump = detailsEl.querySelector('#rating-jump');
        const showRating = () => { jump.innerHTML = t.rating ? `${window.mtbReviews.badge(t.rating)} ${escapeHtml(T('rv.read'))}` : `☆ ${escapeHtml(T('rv.first'))}`; };
        showRating();
        jump.addEventListener('click', () => {
            const box = detailsEl.querySelector('#trail-reviews');
            box.scrollIntoView({ block: 'start', behavior: 'smooth' });
            box.focus({ preventScroll: true });
        });

        loadTerrain(t);
        loadWeather(t);
        window.mtbReviews.mount(detailsEl.querySelector('#trail-reviews'), t, {
            city: lastCity,
            loginUrl: () => loginUrlBackTo(t),
            onRating: rating => {
                if (JSON.stringify(rating) === JSON.stringify(t.rating || null)) return;
                t.rating = rating;
                showRating();
                applyFilter();
            }
        });
    }

    function fitBlock(t) {
        const fit = fitOf(t);
        if (!fit) return '';
        const reason = fitReason(fit);
        return `<div class="details-block details-fit"><strong>${escapeHtml(window.mtbGarage.title(bike))}:</strong>
            <span class="fit fit-${fit.v}">${FIT_MARK[fit.v] ? `${FIT_MARK[fit.v]} ` : ''}${escapeHtml(T(`fit.${fit.v}`))}</span>
            ${reason ? `<span class="fit-reason">${escapeHtml(T(fit.v === 'unknown' ? 'fit.unknownWhy' : 'fit.reason', { reason }))}</span>` : ''}</div>`;
    }

    function hideDetails() {
        detailsEl.hidden = true;
        sideEl.classList.remove('show-details');
    }

    function closeDetails() {
        const id = selectedId;
        hideDetails();
        selectedId = null;
        for (const [lid, layer] of layers) {
            const tr = trails.find(x => x.id === lid);
            layer.setStyle({ weight: tr.official ? 5 : 4, opacity: lineOpacity(tr) });
        }
        applyFilter();
        resultsEl.scrollTop = listScroll;
        const btn = resultsEl.querySelector(`[data-id="${CSS.escape(id || '')}"]`);
        if (btn) {
            btn.focus({ preventScroll: true });
            btn.scrollIntoView({ block: 'nearest' });
        }
    }

    // ===== Terrain from elevation (Open-Meteo, free, no key) =====
    function distKm(a, b) {
        const R = 6371;
        const dLat = (b[0] - a[0]) * Math.PI / 180;
        const dLon = (b[1] - a[1]) * Math.PI / 180;
        const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
        return 2 * R * Math.asin(Math.sqrt(h));
    }

    // ===== Short description built from the trail's data =====
    // A loop ends where it starts; routes made of several pieces are not judged.
    function isLoop(t) {
        if (t.lines.length !== 1 || t.lengthKm < 1) return false;
        const line = t.lines[0];
        return distKm(line[0], line[line.length - 1]) < 0.2;
    }

    const NETWORK_SCOPE = { l: 'local', r: 'regional', n: 'national', i: 'international' };

    function summaryText(t) {
        const kind = T(`ds.kind.${t.kindCode || 'other'}`);
        const parts = [T(isLoop(t) ? 'ds.loop' : 'ds.line', { kind, km: t.lengthKm })];
        parts.push(T(`ds.lvl.${t.difficulty.level}`));
        if (t.surface) parts.push(T('ds.surface', { surface: window.i18n.surface(t.surface) }));
        if (t.discipline && t.discipline.by !== 'route') parts.push(T('ds.disc', { disc: disciplineLabel(t) }));
        const scope = NETWORK_SCOPE[(String(t.network || '').match(/^([lrni])(cn|mtb)$/) || [])[1]];
        if (scope) parts.push(T(`ds.net.${scope}`));
        return parts.join(' ');
    }

    // ===== Terrain from elevation (Open-Meteo, free, no key) =====
    const elevationCache = new Map(); // trail id -> { elevation, km } (also used after a language change)

    async function trailElevation(t) {
        if (elevationCache.has(t.id)) return elevationCache.get(t.id);
        const points = t.lines.flat();
        // Open-Meteo counts each point as a request, so keep the sample small.
        const step = Math.max(1, Math.ceil(points.length / 25));
        const idx = points.map((_, i) => i).filter(i => i % step === 0).slice(0, 25);
        if (idx[idx.length - 1] !== points.length - 1 && idx.length < 25) idx.push(points.length - 1);
        const sample = idx.map(i => points[i]);
        // distance along the trail at each sample point
        const along = [0];
        for (let k = 1; k < idx.length; k++) {
            let d = 0;
            for (let i = idx[k - 1] + 1; i <= idx[k]; i++) d += distKm(points[i - 1], points[i]);
            along.push(along[k - 1] + d);
        }
        const params = new URLSearchParams({
            latitude: sample.map(p => p[0]).join(','),
            longitude: sample.map(p => p[1]).join(',')
        });
        const res = await fetch(`https://api.open-meteo.com/v1/elevation?${params}`);
        if (!res.ok) throw new Error('elevation ' + res.status);
        const { elevation } = await res.json();
        const result = { elevation, along };
        elevationCache.set(t.id, result);
        return result;
    }

    function terrainText({ elevation, along }) {
        const min = Math.round(Math.min(...elevation));
        const max = Math.round(Math.max(...elevation));
        let climb = 0;
        let steep = 0;
        let steepAt = 0;
        for (let i = 1; i < elevation.length; i++) {
            const dh = elevation[i] - elevation[i - 1];
            if (dh > 0) climb += dh;
            const dKm = along[i] - along[i - 1];
            if (dKm >= 0.08) { // short pieces give silly slopes from a 90 m elevation grid
                const grade = Math.abs(dh) / (dKm * 1000) * 100;
                if (grade > steep) { steep = grade; steepAt = (along[i] + along[i - 1]) / 2; }
            }
        }
        const relief = max - min;
        const terrain = T(max >= 1000 || relief >= 250 ? 'tr.mountains' : relief >= 80 ? 'tr.hills' : 'tr.flat');
        let text = T('ds.terrain', { terrain, min, max, climb: Math.round(climb) });
        if (steep >= 6) {
            const total = along[along.length - 1] || 1;
            const part = steepAt / total < 0.34 ? 'start' : steepAt / total < 0.67 ? 'middle' : 'end';
            text += ' ' + T('ds.steep', { grade: Math.round(steep), part: T(`ds.part.${part}`) });
        } else {
            text += ' ' + T('ds.noSteep');
        }
        return text;
    }

    async function loadTerrain(t) {
        const box = detailsEl.querySelector('#terrain-text');
        try {
            const data = await trailElevation(t);
            if (selectedId === t.id && box.isConnected) box.textContent = terrainText(data);
        } catch (e) {
            if (selectedId === t.id && box.isConnected) box.textContent = T('ds.terrainNA');
        }
    }

    // ===== Weather (Open-Meteo, free, no key) =====
    // Today is index 2 of the daily arrays (2 past days are asked for the mud check).
    async function fetchForecast(lat, lon) {
        const params = new URLSearchParams({
            latitude: lat, longitude: lon,
            current: 'temperature_2m,precipitation,weather_code,wind_speed_10m',
            daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max',
            past_days: '2', forecast_days: '3', timezone: 'auto', wind_speed_unit: 'kmh'
        });
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
        if (!res.ok) throw new Error('weather ' + res.status);
        return res.json();
    }

    function dayLabel(d, i) {
        return i === 2 ? T('tr.today') : new Date(d.time[i]).toLocaleDateString(window.i18n.locale(), { weekday: 'short' });
    }

    function rainLast2Days(d) {
        return (d.precipitation_sum[0] || 0) + (d.precipitation_sum[1] || 0);
    }

    // Weather in the searched town, shown above the map
    async function loadCityWeather(place) {
        if (!cityWeatherEl) return;
        const token = {};
        loadCityWeather.current = token;
        cityWeather = null;
        cityWeatherEl.hidden = false;
        cityWeatherEl.innerHTML = `<p class="cw-status">${escapeHtml(T('map.cwLoading'))}</p>`;
        try {
            const w = await fetchForecast(place.lat, place.lon);
            if (loadCityWeather.current !== token) return;
            cityWeather = { place, w };
            renderCityWeather();
        } catch (e) {
            if (loadCityWeather.current === token) cityWeatherEl.innerHTML = `<p class="cw-status">${escapeHtml(T('map.cwNA'))}</p>`;
        }
    }

    function renderCityWeather() {
        if (!cityWeather) return;
        const { place, w } = cityWeather;
        const c = w.current;
        const d = w.daily;
        const rain = rainLast2Days(d);
        const city = place.name.split(',')[0];
        const days = [2, 3, 4].map(i => `
            <li>
                <strong>${escapeHtml(dayLabel(d, i))}</strong>
                <span class="cw-range">${Math.round(d.temperature_2m_min[i])}…${Math.round(d.temperature_2m_max[i])}°</span>
                <span class="cw-desc">${escapeHtml(window.i18n.weather(d.weather_code[i]))}</span>
                <span class="cw-prob">${escapeHtml(T('map.prob', { prob: d.precipitation_probability_max[i] ?? '–' }))}</span>
            </li>`).join('');
        cityWeatherEl.innerHTML = `
            <div class="cw-now">
                <p class="cw-title">${escapeHtml(T('map.cityWeather', { city }))}</p>
                <p class="cw-temp">${Math.round(c.temperature_2m)}°C</p>
                <p class="cw-desc">${escapeHtml(window.i18n.weather(c.weather_code))}</p>
                <p class="cw-meta">${escapeHtml(T('map.wind', { wind: Math.round(c.wind_speed_10m) }))} · ${escapeHtml(T('map.rain48', { precip: rain.toFixed(1) }))}</p>
            </div>
            <ul class="cw-days">${days}</ul>
            <p class="mtb-tip cw-tip"><strong>${T('tr.tip')}</strong> ${escapeHtml(rideAdvice(c, rain))}</p>`;
    }

    // Weather now on the "popular places" cards: one request for all of them
    let placesWeather = null;
    async function loadPlacesWeather() {
        try {
            const params = new URLSearchParams({
                latitude: placeCards.map(c => c.dataset.lat).join(','),
                longitude: placeCards.map(c => c.dataset.lon).join(','),
                current: 'temperature_2m,weather_code'
            });
            const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
            if (!res.ok) return;
            placesWeather = (await res.json()).map(w => w.current);
            renderPlaces();
        } catch (e) { /* the cards work without the weather */ }
    }

    function renderPlaces() {
        placeCards.forEach((card, i) => {
            card.querySelector('.place-count').textContent = T('home.count', { count: card.dataset.count });
            const now = placesWeather && placesWeather[i];
            if (!now) return;
            const box = card.querySelector('.place-weather');
            box.innerHTML = `<strong>${Math.round(now.temperature_2m)}°C</strong> ${escapeHtml(window.i18n.weather(now.weather_code))}`;
            box.hidden = false;
        });
    }

    // Weather on the selected trail
    async function loadWeather(t) {
        const box = detailsEl.querySelector('#weather-box span');
        const [lat, lon] = t.center;
        try {
            const w = await fetchForecast(lat, lon);
            if (selectedId !== t.id) return;

            const c = w.current;
            const d = w.daily;
            const rain = rainLast2Days(d);
            const advice = rideAdvice(c, rain);
            const days = [2, 3, 4].map(i => {
                const label = dayLabel(d, i);
                const line = T('tr.dayLine', {
                    min: Math.round(d.temperature_2m_min[i]),
                    max: Math.round(d.temperature_2m_max[i]),
                    desc: window.i18n.weather(d.weather_code[i]),
                    prob: d.precipitation_probability_max[i] ?? '–'
                });
                return `<li><strong>${escapeHtml(label)}</strong> ${escapeHtml(line)}</li>`;
            }).join('');

            box.parentElement.innerHTML = `
                <strong>${T('tr.weatherOn')}</strong>
                ${escapeHtml(T('tr.weatherNow', {
                    temp: Math.round(c.temperature_2m),
                    desc: window.i18n.weather(c.weather_code),
                    wind: Math.round(c.wind_speed_10m),
                    precip: rain.toFixed(1)
                }))}
                <ul class="forecast-days">${days}</ul>
                <p class="mtb-tip"><strong>${T('tr.tip')}</strong> ${escapeHtml(advice)}</p>`;
        } catch (e) {
            if (selectedId === t.id) box.textContent = T('tr.weatherNA');
        }
    }

    function rideAdvice(c, precipLast2Days) {
        const code = c.weather_code;
        const raining = (code >= 61 && code <= 67) || (code >= 80 && code <= 82) || (code >= 51 && code <= 57 && c.precipitation > 0.5);
        const snowing = (code >= 71 && code <= 77) || code === 85 || code === 86;
        if (code >= 95) return T('adv.storm');
        if (snowing || c.temperature_2m <= 0) return T('adv.snow');
        if (raining) return T('adv.rain');
        if (precipLast2Days > 10) return T('adv.mud');
        if (c.wind_speed_10m >= 40) return T('adv.wind');
        if (precipLast2Days > 3) return T('adv.someMud');
        if (c.temperature_2m >= 30) return T('adv.hot');
        return T('adv.good');
    }

    // ===== Favorites =====
    async function loadFavorites() {
        if (!token()) return;
        try {
            const res = await fetch(`${API}/favorites`, { headers: { Authorization: `Bearer ${token()}` } });
            if (!res.ok) return;
            favoriteIds = new Set((await res.json()).map(f => f.osmId));
            if (window.mtbAccount) window.mtbAccount.setFavCount(favoriteIds.size);
            if (trails.length) applyFilter();
        } catch (e) { /* favorites are optional */ }
    }

    // Links to the login page bring the user back to this trail afterwards
    function loginUrlBackTo(t) {
        const back = new URL(window.location.href);
        back.searchParams.set('city', lastCity);
        back.searchParams.set('trail', t.id);
        const next = back.pathname.split('/').pop() + back.search;
        return 'auth.html?next=' + encodeURIComponent(next);
    }

    function loginLinksBackTo(el, t) {
        el.querySelectorAll('a[href="auth.html"]').forEach(a => { a.href = loginUrlBackTo(t); });
    }

    async function toggleFavorite(t) {
        const msg = detailsEl.querySelector('#fav-msg');
        if (!token()) {
            msg.innerHTML = T('tr.loginToSave');
            loginLinksBackTo(msg, t);
            return;
        }
        const isFav = favoriteIds.has(t.id);
        try {
            const res = isFav
                ? await fetch(`${API}/favorites/${t.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token()}` } })
                : await fetch(`${API}/favorites`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
                    body: JSON.stringify({
                        osmId: t.id, name: trailName(t), kind: kindLabel(t), kindCode: t.kindCode,
                        difficulty: difficultyLabel(t), level: t.difficulty.level,
                        lengthKm: t.lengthKm, lat: t.center[0], lon: t.center[1], city: lastCity
                    })
                });
            if (res.status === 401) {
                localStorage.removeItem('token');
                msg.innerHTML = T('tr.sessionExpired');
                loginLinksBackTo(msg, t);
                return;
            }
            const data = await res.json();
            if (!res.ok) throw new Error(window.i18n.error(data, 'tr.favError'));
            favoriteIds = new Set(data.map(f => f.osmId));
            if (window.mtbAccount) window.mtbAccount.setFavCount(favoriteIds.size);
            detailsEl.querySelector('#fav-btn').textContent = T(favoriteIds.has(t.id) ? 'tr.removeFav' : 'tr.saveFav');
            msg.textContent = T(favoriteIds.has(t.id) ? 'tr.saved' : 'tr.removed');
            applyFilter();
        } catch (e) {
            msg.textContent = e.message || T('tr.favError');
        }
    }

    // ===== Events =====
    form.addEventListener('submit', e => {
        e.preventDefault();
        const city = cityInput.value.trim();
        if (!city) {
            setStatus(() => T('tr.enterCity'), true);
            cityInput.focus({ preventScroll: true });
            statusEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            return;
        }
        const mode = form.querySelector('input[name="mode"]:checked').value;
        search(city, radiusInput.value, mode);
    });

    buildFilterBar();
    filterBar.addEventListener('change', e => {
        const input = e.target.closest('.tf-opt input');
        if (!input) return;
        const set = selected[input.closest('.tf-group').dataset.group];
        if (input.checked) set.add(input.value); else set.delete(input.value);
        filtersChanged();
    });
    filterBar.addEventListener('click', e => {
        const clear = e.target.closest('.tf-clear-group');
        if (clear) {
            selected[clear.closest('.tf-group').dataset.group].clear();
            filtersChanged();
        } else if (e.target.closest('[data-act="mode-all"]')) {
            form.querySelector('input[name="mode"][value="all"]').checked = true;
            if (window.mtbHeader) window.mtbHeader.closeAllDropdowns();
            form.requestSubmit();
        }
    });
    resetBtn.addEventListener('click', resetFilters);
    bikeRow.addEventListener('change', e => {
        if (e.target.id === 'bike-pick') window.mtbGarage.activate(e.target.value); // calls refreshBike
        if (e.target.id !== 'bike-only') return;
        bikeOnly = e.target.checked;
        filtersChanged();
    });

    // Another bike was chosen, or the account's bikes have arrived
    const bikesNow = () => JSON.stringify([bike, window.mtbGarage ? window.mtbGarage.list() : []]).replace(/,"unsent":true/g, '');
    let shownBikes = bikesNow();
    function refreshBike() {
        readBike();
        const now = bikesNow();
        if (now === shownBikes) return;
        shownBikes = now;
        if (!trails.length) return;
        applyFilter();
        for (const t of trails) {
            const layer = layers.get(t.id);
            if (layer && !selectedId) layer.setStyle({ opacity: lineOpacity(t) });
        }
        const open = trails.find(t => t.id === selectedId);
        if (open && !detailsEl.hidden) renderDetails(open);
    }
    document.addEventListener('mtb:garage', refreshBike);
    // Coming back with the browser's Back button after changing the bike
    window.addEventListener('pageshow', e => {
        if (e.persisted) refreshBike();
    });

    renderPlaces();
    for (const card of placeCards) {
        card.addEventListener('click', () => {
            cityInput.value = card.dataset.city;
            form.requestSubmit();
        });
    }
    // Ask for the weather only when the cards are about to be seen
    const placesObserver = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        placesObserver.disconnect();
        loadPlacesWeather();
    }, { rootMargin: '300px' });
    if (placeCards.length) placesObserver.observe(placeCards[0]);

    // Re-render everything that was built in JavaScript when the language changes.
    document.addEventListener('mtb:langchange', () => {
        if (statusRender) setStatus(statusRender, statusIsError);
        for (const t of trails) {
            const layer = layers.get(t.id);
            if (layer) layer.setTooltipContent(escapeHtml(trailName(t)));
        }
        for (const { area, layer } of areaLayers) layer.setTooltipContent(escapeHtml(areaLabel(area)));
        renderAreasNote();
        if (trails.length) applyFilter();
        renderCityWeather();
        renderPlaces();
        const selected = trails.find(t => t.id === selectedId);
        if (selected && !detailsEl.hidden) renderDetails(selected);
    });

    resultsEl.addEventListener('click', e => {
        if (e.target.closest('[data-act="reset"]')) {
            resetFilters();
            return;
        }
        if (e.target.closest('[data-act="wider"]')) {
            radiusInput.value = nextRadius();
            form.requestSubmit();
            return;
        }
        const btn = e.target.closest('.trail-item');
        if (btn) selectTrail(btn.dataset.id, true);
    });

    document.addEventListener('keydown', e => {
        // Escape in an open filter list only closes that list (a11y.js does it)
        if (e.key === 'Escape' && !detailsEl.hidden && !e.target.closest?.('.trail-filters')) closeDetails();
    });

    // Open from a link like index.html?city=Zakopane&trail=way/123 (used by the profile page)
    loadFavorites();
    const params = new URLSearchParams(window.location.search);
    readFilterParams(params);
    const modeParam = form.querySelector(`input[name="mode"][value="${params.get('mode') === 'all' ? 'all' : 'official'}"]`);
    if (params.has('mode') && modeParam) modeParam.checked = true;
    const radiusParam = params.get('radius');
    const radiusKnown = [...radiusInput.options].some(o => o.value === radiusParam);
    if (radiusKnown) radiusInput.value = radiusParam;
    if (params.get('city')) {
        cityInput.value = params.get('city');
        const focusTrail = params.get('trail');
        if (focusTrail) {
            // A saved trail may be any kind and a bit outside the town, so search wider.
            if (!radiusKnown) radiusInput.value = '15';
            form.querySelector('input[name="mode"][value="all"]').checked = true;
        }
        const mode = form.querySelector('input[name="mode"]:checked').value;
        search(params.get('city'), radiusInput.value, mode, focusTrail);
    } else if (anyFilter()) {
        // opened from a guide link: the filters are set, the town is still missing
        setStatus(() => T('tf.preset', { list: presetSummary() }));
    }
})();
