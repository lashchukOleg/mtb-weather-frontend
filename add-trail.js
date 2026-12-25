// "Add a trail": the rider loads a GPX file or draws a line on the map and sends it to the moderator.
// Only the line and the form leave the browser: no times, heart rate or anything else from the file.
(function () {
    const API = window.MTB_API_BASE;
    const T = (key, vars) => window.i18n.t(key, vars);
    const $ = id => document.getElementById(id);
    const DRAFT = 'mtb_trail_draft'; // sessionStorage: survives a reload and logging in
    const MAX_POINTS = 1500;
    const MAX_GAP_KM = 2;
    const signedIn = () => !!localStorage.getItem('token');

    // ===== Signed in or not =====
    const next = encodeURIComponent('add-trail.html' + window.location.search);
    $('at-login').href = `auth.html?next=${next}`;
    $('at-register').href = `auth.html?next=${next}#register`;

    // ===== The line =====
    let mode = 'gpx';
    let track = [];  // points of the file, already simplified: [[lat, lon], ...]
    let drawn = [];  // points put on the map by hand
    let noteKey = ''; // message about the file

    function distKm(a, b) {
        const rad = Math.PI / 180;
        const h = Math.sin((b[0] - a[0]) * rad / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin((b[1] - a[1]) * rad / 2) ** 2;
        return 12742 * Math.asin(Math.sqrt(h));
    }
    const lengthKm = line => line.reduce((sum, p, i) => (i ? sum + distKm(line[i - 1], p) : 0), 0);

    // Drops points that lie closer than `metres` to the line between their neighbours (Douglas-Peucker)
    function simplify(line, metres) {
        const kx = 111320 * Math.cos(line[0][0] * Math.PI / 180);
        const xy = line.map(([lat, lon]) => [lon * kx, lat * 111320]);
        const keep = new Uint8Array(line.length);
        keep[0] = keep[line.length - 1] = 1;
        const stack = [[0, line.length - 1]];
        while (stack.length) {
            const [a, b] = stack.pop();
            const [ax, ay] = xy[a];
            const dx = xy[b][0] - ax;
            const dy = xy[b][1] - ay;
            const len2 = dx * dx + dy * dy;
            let far = 0;
            let at = 0;
            for (let i = a + 1; i < b; i++) {
                const t = len2 ? Math.max(0, Math.min(1, ((xy[i][0] - ax) * dx + (xy[i][1] - ay) * dy) / len2)) : 0;
                const d = Math.hypot(xy[i][0] - ax - t * dx, xy[i][1] - ay - t * dy);
                if (d > far) { far = d; at = i; }
            }
            if (far > metres) { keep[at] = 1; stack.push([a, at], [at, b]); }
        }
        return line.filter((_, i) => keep[i]);
    }

    // Text of a GPX file -> { points, name, gap }
    function parseGpx(text) {
        const doc = new DOMParser().parseFromString(text, 'application/xml');
        if (doc.getElementsByTagName('parsererror').length) return null;
        const all = tag => [...doc.getElementsByTagNameNS('*', tag)];
        const nodes = all('trkpt').length ? all('trkpt') : all('rtept');
        const points = nodes.map(n => [Number(n.getAttribute('lat')), Number(n.getAttribute('lon'))])
            .filter(([lat, lon]) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 85 && Math.abs(lon) <= 180 && (lat || lon));
        // the recording was paused and went on far away: take the longest piece
        const pieces = [[]];
        for (const p of points) {
            const piece = pieces[pieces.length - 1];
            if (piece.length && distKm(piece[piece.length - 1], p) > 1) pieces.push([p]); else piece.push(p);
        }
        const best = pieces.reduce((a, b) => (lengthKm(b) > lengthKm(a) ? b : a));
        if (best.length < 2) return null;
        let line = best;
        for (let metres = 3; ; metres *= 1.6) {
            line = simplify(best, metres);
            if (line.length <= MAX_POINTS) break;
        }
        const name = all('trk').concat(all('rte')).map(n => [...n.children].find(c => c.localName === 'name')).filter(Boolean)[0];
        return { points: line, name: name ? name.textContent.trim().slice(0, 80) : '', gap: pieces.length > 1 };
    }

    // The part of the track between the two sliders, by distance
    function trimmed() {
        const from = Number($('at-from').value) / 100;
        const to = Number($('at-to').value) / 100;
        const total = lengthKm(track);
        let gone = 0;
        return track.filter((p, i) => {
            if (i) gone += distKm(track[i - 1], p);
            const share = total ? gone / total : 0;
            return share >= from - 1e-9 && share <= 1 - to + 1e-9;
        });
    }
    const currentLine = () => (mode === 'gpx' ? trimmed() : drawn);

    // ===== Map =====
    const map = L.map('at-map', { scrollWheelZoom: false }).setView([50.78, 15.6], 6);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    const cut = L.polyline([], { color: '#212529', weight: 4, opacity: 0.55, dashArray: '4 8' }).addTo(map); // the part that will not be sent
    const outline = L.polyline([], { color: '#0f120f', weight: 9, opacity: 0.85 }).addTo(map);
    const path = L.polyline([], { color: '#c6ff3d', weight: 5 }).addTo(map);
    const ends = L.layerGroup().addTo(map);
    const handles = L.layerGroup().addTo(map);

    function draw({ fit, rebuild } = {}) {
        const line = currentLine();
        cut.setLatLngs(mode === 'gpx' ? track : []);
        outline.setLatLngs(line);
        path.setLatLngs(line);
        ends.clearLayers();
        if (mode === 'gpx' && line.length > 1) {
            for (const [p, key] of [[line[0], 'at.start'], [line[line.length - 1], 'at.finish']]) {
                L.circleMarker(p, { radius: 7, color: '#0f120f', weight: 2, fillColor: key === 'at.start' ? '#c6ff3d' : '#fff', fillOpacity: 1 }).bindTooltip(T(key)).addTo(ends);
            }
        }
        if (rebuild !== false) {
            handles.clearLayers();
            if (mode === 'draw') drawn.forEach((p, i) => {
                const marker = L.marker(p, { draggable: true, keyboard: false, icon: L.divIcon({ className: `at-point${i === 0 ? ' is-first' : ''}`, iconSize: [18, 18] }) });
                marker.on('drag', () => { const { lat, lng } = marker.getLatLng(); drawn[i] = [lat, lng]; draw({ rebuild: false }); });
                marker.on('dragend', save);
                marker.addTo(handles);
            });
        }
        if (fit && line.length > 1) map.fitBounds(path.getBounds(), { padding: [30, 30], maxZoom: 16 });
        const km = lengthKm(line);
        $('at-length').textContent = line.length > 1 ? T('at.length', { km: km.toLocaleString(window.i18n.locale(), { maximumFractionDigits: 1, minimumFractionDigits: 1 }) }) : '';
        $('at-trim').hidden = !track.length;
        $('at-undo').disabled = $('at-clear').disabled = !drawn.length;
        $('at-file-note').textContent = noteKey ? T(noteKey) : '';
        $('at-map').classList.toggle('is-drawing', mode === 'draw');
    }

    map.on('click', e => {
        map.scrollWheelZoom.enable();
        if (mode !== 'draw') return;
        const { lat, lng } = e.latlng.wrap();
        const point = [lat, lng];
        if (drawn.length && distKm(drawn[drawn.length - 1], point) > MAX_GAP_KM) return say(T('at.tooFar', { km: MAX_GAP_KM }), true);
        if (drawn.length >= MAX_POINTS) return;
        drawn.push(point);
        say('');
        draw();
        save();
    });
    $('at-undo').addEventListener('click', () => { drawn.pop(); draw(); save(); });
    $('at-clear').addEventListener('click', () => { drawn = []; draw(); save(); });
    for (const id of ['at-from', 'at-to']) {
        $(id).addEventListener('input', () => {
            // something must always be left between the two
            const other = $(id === 'at-from' ? 'at-to' : 'at-from');
            if (Number($(id).value) + Number(other.value) > 95) $(id).value = 95 - Number(other.value);
            draw();
        });
    }

    $('at-file').addEventListener('change', async e => {
        const file = e.target.files[0];
        if (!file) return;
        noteKey = '';
        const found = file.size > 15e6 ? null : parseGpx(await file.text().catch(() => ''));
        if (!found) {
            track = [];
            noteKey = file.size > 15e6 ? 'at.fileBig' : 'at.fileBad';
        } else {
            track = found.points;
            noteKey = found.gap ? 'at.fileGap' : '';
            if (found.name && !$('at-name').value.trim()) $('at-name').value = found.name;
        }
        $('at-from').value = $('at-to').value = 0;
        draw({ fit: true });
        save();
    });

    function setMode(value) {
        mode = value;
        document.querySelector(`input[name="at-mode"][value="${value}"]`).checked = true;
        $('at-gpx').hidden = value !== 'gpx';
        $('at-draw').hidden = value !== 'draw';
    }
    for (const input of document.querySelectorAll('input[name="at-mode"]')) {
        input.addEventListener('change', () => { setMode(input.value); draw({ fit: true }); save(); });
    }

    // ===== Town: moves the map there =====
    async function showTown() {
        const name = $('at-town').value.trim();
        if (!name) return $('at-town').focus();
        try {
            const params = new URLSearchParams({ name: name.split(',')[0], count: 1, language: window.i18n.lang });
            const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
            const place = ((await res.json()).results || [])[0];
            if (!place) return say(T('err.CITY_NOT_FOUND', { city: name }), true);
            map.setView([place.latitude, place.longitude], 13);
            say('');
        } catch (e) {
            say(T('err.GEOCODER_DOWN'), true);
        }
    }
    $('at-town-show').addEventListener('click', showTown);
    $('at-town').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); showTown(); } });

    // ===== Form =====
    const FIELDS = ['at-town', 'at-name', 'at-scale', 'at-disc', 'at-access', 'at-desc'];
    function say(text, isError) {
        $('at-msg').textContent = text;
        $('at-msg').classList.toggle('bs-error', !!isError);
    }
    function save() {
        const values = Object.fromEntries(FIELDS.map(id => [id, $(id).value]));
        try {
            sessionStorage.setItem(DRAFT, JSON.stringify({ mode, track, drawn, from: $('at-from').value, to: $('at-to').value, values }));
        } catch (e) { /* no room: the form still works */ }
    }
    $('at-form').addEventListener('input', save);

    // [field to go to, message] of the first thing that is missing
    function missing() {
        const line = currentLine();
        if ($('at-town').value.trim().length < 2) return ['at-town', T('at.needTown')];
        if (line.length < 2) return [mode === 'gpx' ? 'at-file' : 'at-undo', T(mode === 'gpx' ? 'at.needFile' : 'at.needLine')];
        const km = lengthKm(line);
        if (km < 0.1 || km > 100) return ['at-file', T('err.TRAIL_LENGTH')];
        if ($('at-name').value.trim().length < 3) return ['at-name', T('at.needName')];
        if (!$('at-access').value) return ['at-access', T('at.needAccess')];
        if (!$('at-own').checked) return ['at-own', T('at.needOwn')];
        return null;
    }

    $('at-form').addEventListener('submit', async e => {
        e.preventDefault();
        const gap = missing();
        if (gap) {
            say(gap[1], true);
            $(gap[0]).focus();
            return;
        }
        const button = $('at-send');
        button.disabled = true;
        say(T('at.sending'));
        try {
            const res = await fetch(`${API}/user-trails`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
                body: JSON.stringify({
                    town: $('at-town').value, name: $('at-name').value, description: $('at-desc').value,
                    scale: $('at-scale').value === '' ? null : Number($('at-scale').value),
                    discipline: $('at-disc').value || null, access: $('at-access').value, own: true,
                    line: currentLine().map(p => p.map(n => Math.round(n * 1e5) / 1e5))
                })
            });
            const data = await res.json().catch(() => ({}));
            if (res.status === 401) {
                window.mtbAccount.sessionEnded();
                showView();
                return;
            }
            if (!res.ok) throw new Error(window.i18n.error(data, 'err.SERVER'));
            sessionStorage.removeItem(DRAFT);
            $('at-app').hidden = true;
            $('at-done').hidden = false;
            $('at-done').querySelector('h2').focus();
        } catch (err) {
            say(err instanceof TypeError ? T('tr.offline') : err.message, true);
        } finally {
            button.disabled = false;
        }
    });

    // ===== Start =====
    function showView() {
        const inside = signedIn();
        $('at-app').hidden = !inside;
        $('at-gate').hidden = inside;
        if (inside) { map.invalidateSize(); draw({ fit: true }); }
    }
    let draft = null;
    try { draft = JSON.parse(sessionStorage.getItem(DRAFT)); } catch (e) { /* none */ }
    if (draft && draft.values) {
        for (const id of FIELDS) $(id).value = draft.values[id] ?? '';
        track = draft.track || [];
        drawn = draft.drawn || [];
        $('at-from').value = draft.from;
        $('at-to').value = draft.to;
    }
    setMode(draft && draft.mode === 'draw' ? 'draw' : 'gpx');
    const city = new URLSearchParams(window.location.search).get('city');
    if (city && !$('at-town').value) $('at-town').value = city.slice(0, 100);
    showView();
    if (signedIn() && $('at-town').value && currentLine().length < 2) showTown();

    document.addEventListener('mtb:langchange', () => { say(''); draw(); });
    document.addEventListener('mtb:account', () => { if (!signedIn()) showView(); });
})();
