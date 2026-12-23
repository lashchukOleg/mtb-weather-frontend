// The builder on bike.html: fills the lists from bike.js, draws the bike and shows what it suits.
// Every change is saved in this browser right away.
(function () {
    const B = window.mtbBike;
    const $ = id => document.getElementById(id);
    const T = (key, vars) => window.i18n.t(key, vars);
    const form = $('bike-form');
    if (!form || !B) return;

    const EMPTY = { frame: '', type: 'ht', rear: 120, fork: '', travel: 120, front: '', back: '', wheels: '', ws: '29', brakes: '', drive: '', rider: 'mid' };
    let bike = { ...EMPTY, ...(B.load() || {}) };
    // the search the rider came from (index.html adds it to the link)
    const from = new URLSearchParams(window.location.search);

    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    // ===== Lists =====
    const option = (value, text) => `<option value="${escapeHtml(value)}">${escapeHtml(text)}</option>`;
    const mm = n => (n ? `${n} mm` : T('bk.rigid'));

    function groups(items) {
        const brands = [...new Set(items.map(i => i.brand))];
        return brands.map(brand => `<optgroup label="${escapeHtml(brand)}">${items.filter(i => i.brand === brand)
            .map(i => option(i.id, `${i.brand} ${i.name}`)).join('')}</optgroup>`).join('');
    }

    function other(pairs) {
        return `<optgroup label="${escapeHtml(T('bk.other'))}">${pairs.map(([value, key]) => option(value, T(key))).join('')}</optgroup>`;
    }

    function fillLists() {
        $('bf-frame').innerHTML = option('', T('bk.choose')) + option('custom', T('bk.custom')) + groups(B.FRAMES);
        $('bf-rear').innerHTML = B.REAR_TRAVELS.map(n => option(n, mm(n))).join('');
        $('bf-fork').innerHTML = option('', T('bk.forkStock')) + groups(B.FORKS);
        $('bf-travel').innerHTML = B.TRAVELS.map(n => option(n, mm(n))).join('');
        const tires = option('', T('bk.unknown')) + groups(B.TIRES)
            + other([['any-xc', 'bk.tireXc'], ['any-trail', 'bk.tireTrail'], ['any-gravity', 'bk.tireGravity']]);
        $('bf-front').innerHTML = tires;
        $('bf-back').innerHTML = tires;
        $('bf-wheels').innerHTML = option('', T('bk.wheelsStock')) + groups(B.WHEELS)
            + other([['astm-3', 'bk.astm3'], ['astm-4', 'bk.astm4'], ['astm-5', 'bk.astm5']]);
        $('bf-ws').innerHTML = B.WHEEL_SIZES.map(s => option(s, s === 'mx' ? T('bk.mullet') : `${s}"`)).join('');
        $('bf-brakes').innerHTML = option('', T('bk.unknown')) + groups(B.BRAKES)
            + other([['any-2', 'bk.brake2'], ['any-4', 'bk.brake4'], ['any-mech', 'bk.brakeMech'], ['any-rim', 'bk.brakeRim']]);
        $('bf-drive').innerHTML = option('', T('bk.unknown')) + Object.entries(B.DRIVES).map(([brand, names]) =>
            `<optgroup label="${escapeHtml(brand)}">${names.map(n => option(`${brand} ${n}`, `${brand} ${n}`)).join('')}</optgroup>`).join('');
        showValues();
    }

    const FIELDS = { frame: 'bf-frame', type: 'bf-type', rear: 'bf-rear', fork: 'bf-fork', travel: 'bf-travel', front: 'bf-front', back: 'bf-back', wheels: 'bf-wheels', ws: 'bf-ws', brakes: 'bf-brakes', drive: 'bf-drive' };

    function showValues() {
        for (const [key, id] of Object.entries(FIELDS)) {
            const select = $(id);
            select.value = bike[key];
            // a saved part that is no longer in the catalog
            if (select.selectedIndex < 0) {
                select.selectedIndex = 0;
                bike[key] = select.value;
            }
        }
        for (const radio of form.elements.rider) radio.checked = radio.value === bike.rider;
        $('bf-custom').hidden = bike.frame !== 'custom';
        $('bf-rear-field').hidden = bike.type !== 'fs';
    }

    // ===== Changes =====
    form.addEventListener('change', e => {
        const key = Object.keys(FIELDS).find(k => FIELDS[k] === e.target.id) || (e.target.name === 'rider' ? 'rider' : null);
        if (!key) return;
        bike[key] = ['rear', 'travel'].includes(key) ? Number(e.target.value) : e.target.value;

        if (key === 'frame' && bike.frame) {
            const frame = B.resolve(bike);
            if (!frame.custom) {
                bike.travel = frame.fork;
                bike.ws = frame.ws;
                bike.fork = '';
            }
        }
        if (key === 'fork' && bike.fork) {
            const fork = B.find(B.FORKS, bike.fork);
            bike.travel = Math.min(fork.max, Math.max(fork.min, bike.travel));
        }
        showValues();
        if (bike.frame) {
            const saved = B.save(bike);
            render();
            $('bf-saved').textContent = T(saved ? 'bk.saved' : 'bk.notSaved');
        } else {
            B.save(null);
            render();
        }
    });
    form.addEventListener('submit', e => e.preventDefault());

    $('bf-clear').addEventListener('click', () => {
        bike = { ...EMPTY };
        B.save(null);
        showValues();
        render();
        $('bf-frame').focus();
    });

    // ===== Result =====
    const MARK = { ok: '✓', edge: '~', no: '✕' };

    function forkNote() {
        const frame = bike.frame && B.resolve(bike);
        if (!frame || frame.custom) return '';
        if (frame.max && bike.travel > frame.max) return T('bk.forkMax', { max: frame.max });
        if (!frame.max && bike.travel > frame.fork + 10) return T('bk.forkLong', { diff: bike.travel - frame.fork });
        return '';
    }

    function render() {
        const has = !!bike.frame;
        const ev = has ? B.evaluate(bike) : null;
        const frame = has ? ev.frame : null;

        $('bike-name').textContent = !has ? T('bk.noBike') : frame.custom ? T(frame.rear ? 'bk.ownFs' : 'bk.ownHt') : `${frame.brand} ${frame.name}`;
        $('bike-facts').textContent = !has ? '' : [
            frame.rear ? T('bk.factRear', { mm: frame.rear }) : T('bk.factHt'),
            bike.travel ? T('bk.factFork', { mm: bike.travel }) : T('bk.rigid'),
            bike.ws === 'mx' ? T('bk.mullet') : `${bike.ws}"`
        ].join(' · ');

        const note = forkNote();
        $('bf-travel-note').textContent = note;
        $('bf-travel-note').hidden = !note;
        $('bf-saved').textContent = has ? T('bk.saved') : '';
        $('bf-clear').hidden = !has;
        $('bike-empty').hidden = has;
        $('bike-verdict').hidden = !has;
        drawBike(ev);
        if (!has) return;

        $('fit-scale').innerHTML = [0, 1, 2, 3, 4, 5].map(grade => {
            const { v } = B.verdictFor(grade, ev);
            return `<li class="fit-step fit-${v}"><strong>S${grade}</strong><span aria-hidden="true">${MARK[v]}</span><small>${escapeHtml(T(`fit.${v}`))}</small></li>`;
        }).join('');

        const lines = [];
        if (ev.riderCap < ev.cap) lines.push(T('bk.whyRider', { cap: `S${ev.cap}` }));
        else if (ev.limits.length) lines.push(T('bk.whyParts', { parts: ev.limits.map(p => T(`fit.why.${p}`)).join(', ') }));
        if (ev.downhill) lines.push(T('bk.whyHeavy'));
        const missing = [['tires', !bike.front && !bike.back], ['brakes', !bike.brakes]].filter(m => m[1]).map(m => T(`fit.why.${m[0]}`));
        if (missing.length) lines.push(T('bk.missing', { parts: missing.join(', ') }));
        $('bike-why').textContent = lines.join(' ');
        $('bike-why').hidden = !lines.length;
    }

    // ===== Search =====
    $('bs-city').value = from.get('city') || '';
    $('bike-search').addEventListener('submit', e => {
        e.preventDefault();
        const city = $('bs-city').value.trim();
        $('bs-error').hidden = !!city;
        if (!city) {
            $('bs-error').textContent = T('tr.enterCity');
            $('bs-city').focus();
            return;
        }
        const params = new URLSearchParams({ city });
        if (from.get('mode') === 'all') params.set('mode', 'all');
        if (from.get('radius')) params.set('radius', from.get('radius'));
        params.set('fit', '1');
        window.location.href = `index.html?${params}`;
    });

    // ===== Drawing =====
    // A side view built from the chosen parts: travel changes the angles and the fork length,
    // tires get thicker, a hardtail loses the shock, strong brakes get bigger discs.
    // The part that limits the bike is drawn in the warning colour.
    function drawBike(ev) {
        const rearTravel = ev ? ev.frame.rear : 0;
        const travel = ev ? ev.travel : 120;
        const limited = new Set(ev && ev.riderCap >= ev.cap ? ev.limits : []);
        const cls = (...parts) => (parts.some(p => limited.has(p)) ? ' is-limit' : '');
        const pt = (p, q) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}${q ? ` L${q[0].toFixed(1)} ${q[1].toFixed(1)}` : ''}`;
        const line = (p, q, c, width) => `<path d="M${pt(p, q)}" class="${c}" stroke-width="${width}"/>`;
        const along = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

        const RADIUS = { '29': 74, '27.5': 70, '26': 66 };
        const frontR = RADIUS[bike.ws === 'mx' ? '29' : bike.ws] || 74;
        const rearR = RADIUS[bike.ws === 'mx' ? '27.5' : bike.ws] || 74;
        const ground = 300;
        const long = Math.max(rearTravel, travel);
        const angle = (long >= 180 ? 62.5 : long >= 150 ? 64 : long >= 130 ? 66 : 68) * Math.PI / 180;
        const up = [-Math.cos(angle), -Math.sin(angle)]; // along the fork, towards the handlebar
        const from2 = (p, n) => [p[0] + up[0] * n, p[1] + up[1] * n];

        const rearAxle = [112, ground - rearR];
        const bb = [218, ground - 62 - (long >= 130 ? 4 : 0)];
        const frontAxle = [404 + (long >= 150 ? 10 : 0), ground - frontR];
        const crown = from2(frontAxle, 88 + travel * 0.16);
        const headLow = from2(crown, 5);
        const headTop = from2(headLow, 24);
        const seatTop = [bb[0] - 25, bb[1] - (long >= 130 ? 76 : 92)];
        const saddle = [seatTop[0] - 11, 92];
        const stem = from2(headTop, 9);
        const bar = [stem[0] + 13, stem[1] - 8];

        const tire = (center, r, id, part) => {
            const kind = B.tireClass(id) || 'trail';
            const width = { xc: 7, trail: 10, gravity: 13 }[kind];
            const knobs = { xc: '2 4', trail: '4 4', gravity: '6 5' }[kind];
            const [x, y] = center;
            const mid = r - width / 2;
            const spokes = Array.from({ length: 14 }, (_, i) => {
                const a = i * Math.PI / 7;
                return `M${x.toFixed(1)} ${y.toFixed(1)}L${(x + Math.cos(a) * (r - width - 3)).toFixed(1)} ${(y + Math.sin(a) * (r - width - 3)).toFixed(1)}`;
            }).join('');
            const disc = { 2: 15, 4: 19, mech: 14 }[B.brakeType(bike.brakes)] || (bike.brakes === 'any-rim' ? 0 : 16);
            return `<g class="bd-wheel">
                <path d="${spokes}" class="bd-spoke"/>
                <circle cx="${x}" cy="${y}" r="${r - width - 1}" class="bd-rim${cls('wheels')}"/>
                <circle cx="${x}" cy="${y}" r="${mid}" class="bd-tire${cls(part)}" stroke-width="${width}"/>
                <circle cx="${x}" cy="${y}" r="${r - 1}" class="bd-knobs${cls(part)}" stroke-width="3.5" stroke-dasharray="${knobs}"/>
                ${disc ? `<circle cx="${x}" cy="${y}" r="${disc}" class="bd-disc${cls('brakes')}"/>` : ''}
                <circle cx="${x}" cy="${y}" r="4.5" class="bd-hub"/></g>`;
        };

        // fork: thin upper legs, thick lower legs; downhill forks run past the head tube
        const legTop = from2(frontAxle, 46);
        const stanchionTop = travel >= 180 ? from2(headTop, 4) : crown;
        const side = travel >= 180 ? 7 : 0; // the legs stand in front of the head tube
        const shift = p => [p[0] + side, p[1] + side * 0.35];
        const fork = !travel
            ? line(frontAxle, crown, `bd-lower${cls('rigid')}`, 7)
            : line(shift(from2(frontAxle, 30)), shift(stanchionTop), `bd-stanchion${cls('fork')}`, travel >= 150 ? 8 : 6)
              + line(frontAxle, shift(legTop), `bd-lower${cls('fork')}`, travel >= 150 ? 13 : 10)
              + (travel >= 180 ? line(headTop, shift(headTop), 'bd-lower', 9) + line(crown, shift(crown), 'bd-lower', 9) : '');

        const F = `bd-frame${cls('hardtail')}`;
        let rearEnd;
        if (!rearTravel) {
            rearEnd = line(rearAxle, bb, F, 7) + line(rearAxle, along(seatTop, bb, 0.12), F, 5);
        } else {
            const rocker = [bb[0] - 4, bb[1] - 52];
            const shockEnd = along(headLow, bb, 0.42);
            const pivot = [bb[0] + 5, bb[1] - 16];
            const shockStart = [rocker[0] + 14, rocker[1] - 4];
            const S = cls('rear');
            const coil = rearTravel >= 165;
            rearEnd = line(rearAxle, pivot, F, 8)
                + line(rearAxle, [rocker[0] - 14, rocker[1] - 1], F, 6)
                + line(shockStart, shockEnd, `bd-stanchion${S}`, 5)
                + line(shockStart, along(shockStart, shockEnd, 0.62), coil ? `bd-coil${S}` : `bd-shock${S}`, coil ? 15 : 13)
                + line([rocker[0] - 14, rocker[1] - 1], shockStart, F, 9)
                + `<circle cx="${rocker[0]}" cy="${rocker[1]}" r="3.5" class="bd-hub"/><circle cx="${pivot[0]}" cy="${pivot[1]}" r="3.5" class="bd-hub"/>`;
        }
        const main = line(bb, headLow, F, 12)
            + line(along(seatTop, bb, 0.1), headTop, F, 9)
            + line(bb, seatTop, F, 9)
            + line(headLow, headTop, F, 14);
        const crank = [bb[0] + 24, bb[1] + 15];
        const cassette = 17;

        const label = (x, y, text, part) => `<text x="${x}" y="${y}" class="bd-label${cls(part)}">${escapeHtml(text)}</text>`;
        $('bike-drawing').innerHTML = `
            <svg viewBox="0 58 520 272" role="img" aria-label="${escapeHtml(ev ? T('bk.drawingAria', { name: $('bike-name').textContent, facts: $('bike-facts').textContent }) : T('bk.noBike'))}" class="${ev ? '' : 'is-empty'}">
                <path d="M20 ${ground + 1}H500" class="bd-ground"/>
                ${tire(rearAxle, rearR, bike.back, 'tires')}
                ${tire(frontAxle, frontR, bike.front, 'tires')}
                <path d="M${rearAxle[0]} ${rearAxle[1] - cassette}L${bb[0]} ${bb[1] - 13}M${rearAxle[0]} ${rearAxle[1] + cassette}L${bb[0]} ${bb[1] + 13}" class="bd-chain"/>
                <circle cx="${rearAxle[0]}" cy="${rearAxle[1]}" r="${cassette}" class="bd-cassette"/>
                ${fork}
                ${rearEnd}
                ${line(seatTop, [saddle[0] + 6, saddle[1] + 5], 'bd-post', 6)}
                <path d="M${saddle[0] - 22} ${saddle[1] - 1}Q${saddle[0] + 4} ${saddle[1] + 3} ${saddle[0] + 34} ${saddle[1] + 3}" class="bd-saddle"/>
                ${main}
                ${line(headTop, stem, 'bd-post', 8)}
                ${line(stem, bar, 'bd-post', 7)}
                <circle cx="${bar[0]}" cy="${bar[1]}" r="6" class="bd-grip"/>
                <circle cx="${bb[0]}" cy="${bb[1]}" r="14" class="bd-ring"/>
                ${line(bb, crank, 'bd-post', 6)}
                <path d="M${crank[0] - 11} ${crank[1] + 1}h22" class="bd-pedal"/>
                ${ev && rearTravel ? label(rearAxle[0], ground + 24, `${rearTravel} mm`, 'rear') : ''}
                ${ev ? label(frontAxle[0], ground + 24, mm(travel), travel ? 'fork' : 'rigid') : ''}
            </svg>`;
    }

    document.addEventListener('mtb:langchange', () => { fillLists(); render(); });
    fillLists();
    render();
})();
