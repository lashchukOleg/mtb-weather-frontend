// Moderator's part of the profile page: trails waiting for approval, trails on the map, reported reviews.
// The server decides who is a moderator (see people.js there); for everybody else this section stays hidden.
(function () {
    const API = window.MTB_API_BASE;
    const T = (key, vars) => window.i18n.t(key, vars);
    const section = document.getElementById('moderation');
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const REASONS = ['access', 'duplicate', 'inaccurate', 'other'];
    let data = null;
    let maps = [];

    async function call(path, body) {
        const res = await fetch(`${API}/moderation${path}`, {
            method: body ? 'POST' : 'GET',
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
            body: body && JSON.stringify(body)
        });
        const answer = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(window.i18n.error(answer, 'err.SERVER'));
        return answer;
    }

    // The map library is needed only here, so other riders do not download it
    let leaflet = null;
    function loadLeaflet() {
        leaflet = leaflet || new Promise((resolve, reject) => {
            const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', integrity: 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=', crossOrigin: '' });
            const js = Object.assign(document.createElement('script'), { src: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', integrity: 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=', crossOrigin: '', onload: resolve, onerror: reject });
            document.head.append(css, js);
        });
        return leaflet;
    }

    const by = nick => T('md.by', { nick: nick || T('rv.rider') });
    const date = iso => new Date(iso).toLocaleDateString(window.i18n.locale());
    const scale = t => (t.scale === null ? T('lvl.unknown') : `S${t.scale}`);
    const onMap = (city, trail) => `index.html?city=${encodeURIComponent(city || '')}&trail=${encodeURIComponent(trail)}`;

    function waitingHtml(t) {
        const [lat, lon] = t.line[Math.floor(t.line.length / 2)];
        return `<li class="mod-card" data-id="${escapeHtml(t.id)}">
            <div class="mod-map" role="img" aria-label="${escapeHtml(T('md.mapAria', { name: t.name }))}"></div>
            <h4>${escapeHtml(t.name)}</h4>
            <p class="fav-meta">${escapeHtml([t.town, `${t.lengthKm} km`, scale(t), t.discipline ? T(`disc.${t.discipline}`) : '', by(t.nick), date(t.date)].filter(Boolean).join(' · '))}</p>
            <p class="mod-text"><strong>${escapeHtml(T('at.access'))}:</strong> ${escapeHtml(T(`at.access.${t.access}`))}</p>
            ${t.description ? `<p class="mod-text">${escapeHtml(t.description)}</p>` : ''}
            <p class="mod-text"><a href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}" target="_blank" rel="noopener">${escapeHtml(T('md.osm'))}</a></p>
            <div class="mod-actions">
                <button type="button" class="btn-small" data-act="approve">${escapeHtml(T('md.approve'))}</button>
                <button type="button" class="btn-small mod-quiet" data-act="reject" aria-expanded="false">${escapeHtml(T('md.reject'))}</button>
            </div>
            <form class="mod-reject" hidden>
                <label>${escapeHtml(T('md.reason'))} <select>${REASONS.map(r => `<option value="${r}">${escapeHtml(T(`mt.reason.${r}`))}</option>`).join('')}</select></label>
                <label>${escapeHtml(T('md.note'))} <input type="text" maxlength="200"></label>
                <button type="submit" class="btn-small">${escapeHtml(T('md.rejectSend'))}</button>
            </form>
        </li>`;
    }

    function render() {
        maps.forEach(m => m.remove());
        maps = [];
        section.innerHTML = `
            <h3 id="mod-title">${escapeHtml(T('md.title'))}</h3>
            <p class="mod-msg" role="status" aria-live="polite"></p>
            <h4>${escapeHtml(T('md.waiting', { n: data.waiting.length }))}</h4>
            ${data.waiting.length ? `<ul class="mod-list">${data.waiting.map(waitingHtml).join('')}</ul>` : `<p>${escapeHtml(T('md.waitingNone'))}</p>`}
            <h4>${escapeHtml(T('md.reviews', { n: data.reviews.length }))}</h4>
            ${data.reviews.length ? `<ul class="mod-list">${data.reviews.map(r => `
                <li class="mod-card" data-review="${escapeHtml(r.id)}">
                    <p class="rv-head"><strong>${escapeHtml(r.nick || T('rv.rider'))}</strong> ${window.mtbReviews.starsHtml(r.stars)} <a href="${escapeHtml(onMap(r.city, r.trail))}">${escapeHtml(r.name || r.trail)}</a></p>
                    <p class="rv-text">${escapeHtml(r.text)}</p>
                    <p class="fav-meta">${escapeHtml(T('md.reports', { n: r.reports }))}</p>
                    <div class="mod-actions">
                        <button type="button" class="btn-small" data-act="keep">${escapeHtml(T('md.keep'))}</button>
                        <button type="button" class="btn-small mod-quiet" data-act="drop">${escapeHtml(T('md.drop'))}</button>
                    </div>
                </li>`).join('')}</ul>` : `<p>${escapeHtml(T('md.reviewsNone'))}</p>`}
            ${data.published.length ? `<details class="mod-published"><summary>${escapeHtml(T('md.published', { n: data.published.length }))}</summary>
                <ul class="favorites-list">${data.published.map(t => `
                <li data-id="${escapeHtml(t.id)}"><div><a href="${escapeHtml(onMap(t.town, `user/${t.id}`))}"><strong>${escapeHtml(t.name)}</strong></a>
                    <span class="fav-meta">${escapeHtml([t.town, `${t.lengthKm} km`, scale(t), by(t.nick)].join(' · '))}</span></div>
                    <button type="button" data-act="takedown">${escapeHtml(T('md.takedown'))}</button></li>`).join('')}</ul></details>` : ''}`;
        section.hidden = false;
        window.mtbAccount.setModeration(data.waiting.length + data.reviews.length);
        drawMaps();
    }

    async function drawMaps() {
        if (!data.waiting.length) return;
        await loadLeaflet().catch(() => {});
        if (!window.L) return;
        for (const t of data.waiting) {
            const box = section.querySelector(`[data-id="${CSS.escape(t.id)}"] .mod-map`);
            if (!box || box.childElementCount) continue;
            const map = window.L.map(box, { scrollWheelZoom: false });
            window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
            const line = window.L.polyline(t.line, { color: '#e03131', weight: 5 }).addTo(map);
            window.L.circleMarker(t.line[0], { radius: 6, color: '#0f120f', weight: 2, fillColor: '#c6ff3d', fillOpacity: 1 }).addTo(map);
            map.fitBounds(line.getBounds(), { padding: [24, 24], maxZoom: 16 });
            maps.push(map);
        }
    }

    const say = (text, isError) => {
        const el = section.querySelector('.mod-msg');
        el.textContent = text;
        el.classList.toggle('bs-error', !!isError);
    };

    async function decide(path, body, done, button) {
        button.disabled = true;
        try {
            await call(path, body);
            data = await call('');
            render();
            say(T(done));
        } catch (e) {
            button.disabled = false;
            say(e instanceof TypeError ? T('tr.offline') : e.message, true);
        }
        section.querySelector('.mod-msg').scrollIntoView({ block: 'center', behavior: 'smooth' });
    }

    section.addEventListener('click', e => {
        const button = e.target.closest('button[data-act]');
        if (!button) return;
        const act = button.dataset.act;
        const card = button.closest('[data-id], [data-review]');
        if (act === 'approve') decide(`/trails/${card.dataset.id}`, { status: 'approved' }, 'md.approved', button);
        if (act === 'reject') {
            const form = card.querySelector('.mod-reject');
            form.hidden = !form.hidden;
            button.setAttribute('aria-expanded', String(!form.hidden));
            if (!form.hidden) form.querySelector('select').focus();
        }
        if (act === 'takedown' && window.confirm(T('md.takedownAsk'))) decide(`/trails/${card.dataset.id}`, { status: 'rejected', reason: 'other' }, 'md.rejected', button);
        if (act === 'keep' || act === 'drop') decide(`/reviews/${card.dataset.review}`, { action: act === 'keep' ? 'keep' : 'remove' }, act === 'keep' ? 'md.kept' : 'md.dropped', button);
    });
    section.addEventListener('submit', e => {
        e.preventDefault();
        const card = e.target.closest('[data-id]');
        decide(`/trails/${card.dataset.id}`, { status: 'rejected', reason: e.target.querySelector('select').value, note: e.target.querySelector('input').value }, 'md.rejected', e.target.querySelector('button'));
    });

    document.addEventListener('mtb:account', async e => {
        if (!e.detail || !e.detail.moderation) return;
        try {
            data = await call('');
            render();
            if (window.location.hash === '#moderation') section.scrollIntoView();
        } catch (err) { console.error('Moderation:', err.message); }
    });
    document.addEventListener('mtb:langchange', () => { if (data) render(); });
})();
