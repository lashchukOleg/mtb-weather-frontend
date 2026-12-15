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
    const filterEl = document.getElementById('difficulty-filter');
    const submitBtn = form.querySelector('button[type="submit"]');

    // ===== Map =====
    const map = L.map('trail-map', { scrollWheelZoom: false }).setView([50.78, 15.6], 6);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    map.on('click', () => map.scrollWheelZoom.enable());

    let trails = [];
    let layers = new Map(); // trail id -> Leaflet layer
    let selectedId = null;
    let lastCity = '';
    let favoriteIds = new Set();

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

    function activeLevels() {
        return new Set([...filterEl.querySelectorAll('input:checked')].map(i => i.value));
    }

    function token() {
        return localStorage.getItem('token');
    }

    // ===== Search =====
    async function search(city, radius, mode, focusId) {
        lastCity = city;
        submitBtn.disabled = true;
        setStatus(() => T('tr.searching', { city }));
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
            showResults(data);
            const url = new URL(window.location.href);
            url.searchParams.set('city', city);
            history.replaceState(null, '', url);

            if (focusId) {
                const t = trails.find(x => x.id === focusId);
                if (t) selectTrail(t.id, true);
            }
        } catch (err) {
            console.error(err);
            setStatus(() => T('tr.offline'), true);
        } finally {
            clearTimeout(slowTimer);
            submitBtn.disabled = false;
        }
    }

    function showResults(data) {
        clearMap();
        detailsEl.hidden = true;
        selectedId = null;

        map.setView([data.place.lat, data.place.lon], data.radiusKm <= 5 ? 13 : data.radiusKm <= 10 ? 12 : 11);
        L.circleMarker([data.place.lat, data.place.lon], { radius: 7, color: '#0f120f', weight: 2, fillColor: '#c6ff3d', fillOpacity: 1 })
            .bindTooltip(escapeHtml(data.place.name.split(',')[0]))
            .addTo(map);

        if (!data.trails.length) {
            const vars = { radius: data.radiusKm, place: data.place.name };
            setStatus(() => T(data.mode === 'official' ? 'tr.noneOfficial' : 'tr.noneAll', vars));
            resultsTitle.hidden = true;
            resultsEl.innerHTML = '';
            filterEl.hidden = true;
            return;
        }

        const vars = { total: data.total, count: data.count, radius: data.radiusKm, place: data.place.name };
        setStatus(() => T(data.total > data.count ? 'tr.foundMore' : 'tr.found', vars));
        filterEl.hidden = false;
        resultsTitle.hidden = false;

        for (const t of data.trails) {
            const layer = L.polyline(t.lines, {
                color: LEVEL_COLORS[t.difficulty.level] || LEVEL_COLORS.unknown,
                weight: t.official ? 5 : 4,
                opacity: 0.85,
                dashArray: t.difficulty.level === 'unknown' && !t.official ? '6 6' : null
            });
            layer.bindTooltip(escapeHtml(trailName(t)), { sticky: true });
            layer.on('click', () => selectTrail(t.id, false));
            layers.set(t.id, layer);
        }
        applyFilter();
    }

    function clearMap() {
        map.eachLayer(l => { if (!(l instanceof L.TileLayer)) map.removeLayer(l); });
        layers = new Map();
    }

    function applyFilter() {
        const levels = activeLevels();
        const visible = trails.filter(t => levels.has(t.difficulty.level));

        for (const t of trails) {
            const layer = layers.get(t.id);
            if (levels.has(t.difficulty.level)) layer.addTo(map); else map.removeLayer(layer);
        }

        resultsEl.innerHTML = visible.map(t => `
            <li>
                <button type="button" class="trail-item${t.id === selectedId ? ' is-selected' : ''}" data-id="${escapeHtml(t.id)}" aria-pressed="${t.id === selectedId}">
                    <span class="dot lvl-${escapeHtml(t.difficulty.level)}" aria-hidden="true"></span>
                    <span class="trail-item-body">
                        <strong>${escapeHtml(trailName(t))}</strong>
                        <span class="trail-item-meta">${escapeHtml(kindLabel(t))} · ${t.lengthKm} km · ${escapeHtml(difficultyLabel(t))}</span>
                    </span>
                    ${favoriteIds.has(t.id) ? `<span class="fav-mark" title="${escapeHtml(T('tr.inFav'))}" aria-label="${escapeHtml(T('tr.inFav'))}">★</span>` : ''}
                </button>
            </li>`).join('') || `<li class="trail-empty">${escapeHtml(T('tr.noMatch'))}</li>`;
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
        if (scrollToMap) document.getElementById('trail-map').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function renderDetails(t) {
        const osm = safeUrl(t.osmUrl);
        const website = t.website ? safeUrl(t.website) : null;
        const [lat, lon] = t.center;
        const isFav = favoriteIds.has(t.id);

        detailsEl.innerHTML = `
            <button type="button" class="details-close" aria-label="${escapeHtml(T('tr.close'))}">×</button>
            <h3>${escapeHtml(trailName(t))}</h3>
            <p class="details-tags">
                <span class="tag lvl-bg-${escapeHtml(t.difficulty.level)}">${escapeHtml(difficultyLabel(t))}</span>
                <span class="tag">${escapeHtml(kindLabel(t))}</span>
                <span class="tag">${t.lengthKm} km</span>
                ${t.surface ? `<span class="tag">${escapeHtml(T('tr.surface', { surface: window.i18n.surface(t.surface) }))}</span>` : ''}
            </p>
            ${t.description ? `<p class="details-desc">${escapeHtml(t.description)}</p>` : ''}
            <div class="details-block" id="terrain-box"><strong>${T('tr.terrain')}</strong> <span>${T('tr.terrainLoading')}</span></div>
            <div class="details-block" id="weather-box"><strong>${T('tr.weatherOn')}</strong> <span>${T('tr.weatherLoading')}</span></div>
            <div class="details-actions">
                <button type="button" class="btn btn-small" id="fav-btn">${T(isFav ? 'tr.removeFav' : 'tr.saveFav')}</button>
                <a class="btn btn-small btn-outline" href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}" target="_blank" rel="noopener">${T('tr.directions')}</a>
                ${osm ? `<a class="btn btn-small btn-outline" href="${escapeHtml(osm)}" target="_blank" rel="noopener">${T('tr.viewOsm')}</a>` : ''}
                ${website ? `<a class="btn btn-small btn-outline" href="${escapeHtml(website)}" target="_blank" rel="noopener">${T('tr.website')}</a>` : ''}
            </div>
            <p class="details-fav-msg" id="fav-msg" role="status" aria-live="polite"></p>`;
        detailsEl.hidden = false;

        detailsEl.querySelector('.details-close').addEventListener('click', closeDetails);
        detailsEl.querySelector('#fav-btn').addEventListener('click', () => toggleFavorite(t));

        loadTerrain(t);
        loadWeather(t);
    }

    function closeDetails() {
        const id = selectedId;
        detailsEl.hidden = true;
        selectedId = null;
        for (const [lid, layer] of layers) {
            const tr = trails.find(x => x.id === lid);
            layer.setStyle({ weight: tr.official ? 5 : 4, opacity: 0.85 });
        }
        applyFilter();
        const btn = resultsEl.querySelector(`[data-id="${CSS.escape(id || '')}"]`);
        if (btn) btn.focus();
    }

    // ===== Terrain from elevation (Open-Meteo, free, no key) =====
    async function loadTerrain(t) {
        const box = detailsEl.querySelector('#terrain-box span');
        const points = t.lines.flat();
        // Open-Meteo counts each point as a request, so keep the sample small.
        const step = Math.max(1, Math.ceil(points.length / 25));
        const sample = points.filter((_, i) => i % step === 0).slice(0, 25);
        try {
            const params = new URLSearchParams({
                latitude: sample.map(p => p[0]).join(','),
                longitude: sample.map(p => p[1]).join(',')
            });
            const res = await fetch(`https://api.open-meteo.com/v1/elevation?${params}`);
            if (!res.ok) throw new Error();
            const { elevation } = await res.json();
            if (selectedId !== t.id) return;

            const min = Math.round(Math.min(...elevation));
            const max = Math.round(Math.max(...elevation));
            let climb = 0;
            for (let i = 1; i < elevation.length; i++) if (elevation[i] > elevation[i - 1]) climb += elevation[i] - elevation[i - 1];
            const relief = max - min;
            const terrain = max >= 1000 || relief >= 250 ? 'tr.mountains'
                : relief >= 80 ? 'tr.hills'
                : 'tr.flat';
            box.textContent = T('tr.terrainInfo', { terrain: T(terrain), min, max, climb: Math.round(climb) });
        } catch (e) {
            if (selectedId === t.id) box.textContent = T('tr.terrainNA');
        }
    }

    // ===== Weather on the trail (Open-Meteo, free, no key) =====
    async function loadWeather(t) {
        const box = detailsEl.querySelector('#weather-box span');
        const [lat, lon] = t.center;
        try {
            const params = new URLSearchParams({
                latitude: lat, longitude: lon,
                current: 'temperature_2m,precipitation,weather_code,wind_speed_10m',
                daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max',
                past_days: '2', forecast_days: '3', timezone: 'auto', wind_speed_unit: 'kmh'
            });
            const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
            if (!res.ok) throw new Error();
            const w = await res.json();
            if (selectedId !== t.id) return;

            const c = w.current;
            const d = w.daily;
            const rainLast2Days = (d.precipitation_sum[0] || 0) + (d.precipitation_sum[1] || 0);
            const advice = rideAdvice(c, rainLast2Days);
            const days = [2, 3, 4].map(i => {
                const label = i === 2 ? T('tr.today') : new Date(d.time[i]).toLocaleDateString(window.i18n.locale(), { weekday: 'short' });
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
                    precip: rainLast2Days.toFixed(1)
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

    async function toggleFavorite(t) {
        const msg = detailsEl.querySelector('#fav-msg');
        if (!token()) {
            msg.innerHTML = T('tr.loginToSave');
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
            cityInput.focus();
            return;
        }
        const mode = form.querySelector('input[name="mode"]:checked').value;
        search(city, radiusInput.value, mode);
    });

    filterEl.addEventListener('change', applyFilter);

    // Re-render everything that was built in JavaScript when the language changes.
    document.addEventListener('mtb:langchange', () => {
        if (statusRender) setStatus(statusRender, statusIsError);
        for (const t of trails) {
            const layer = layers.get(t.id);
            if (layer) layer.setTooltipContent(escapeHtml(trailName(t)));
        }
        if (trails.length) applyFilter();
        const selected = trails.find(t => t.id === selectedId);
        if (selected && !detailsEl.hidden) renderDetails(selected);
    });

    resultsEl.addEventListener('click', e => {
        const btn = e.target.closest('.trail-item');
        if (btn) selectTrail(btn.dataset.id, true);
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !detailsEl.hidden) closeDetails();
    });

    // Open from a link like trasy.html?city=Zakopane&trail=way/123 (used by the profile page)
    loadFavorites();
    const params = new URLSearchParams(window.location.search);
    if (params.get('city')) {
        cityInput.value = params.get('city');
        const focusTrail = params.get('trail');
        if (focusTrail) {
            // A saved trail may be any kind and a bit outside the town, so search wider.
            radiusInput.value = '15';
            form.querySelector('input[name="mode"][value="all"]').checked = true;
        }
        const mode = form.querySelector('input[name="mode"]:checked').value;
        search(params.get('city'), radiusInput.value, mode, focusTrail);
    }
})();
