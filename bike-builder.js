// The builder on bike.html: fills the lists from bike.js, draws the bike and shows what it suits.
// Every change is saved right away by garage.js. Only for signed-in riders: the others see an invitation to log in.
(function () {
    const B = window.mtbBike;
    const G = window.mtbGarage;
    const $ = id => document.getElementById(id);
    const T = (key, vars) => window.i18n.t(key, vars);
    const form = $('bike-form');
    if (!form || !B) return;

    // id: '' = a new bike, saved once its frame is chosen
    const empty = () => ({ id: '', name: '', frame: '', type: 'ht', rear: 120, fork: '', travel: 120, shock: '', front: '', back: '', rider: G.rider() });
    // the search the rider came from (index.html adds it to the link), or a bike to open (profile.html)
    const from = new URLSearchParams(window.location.search);
    if (from.get('bike')) G.activate(from.get('bike'));
    let bike = G.current() || empty();
    let saved = true; // false: the browser does not allow saving

    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    // ===== What the lists hold =====
    // { value, text, hint, group, keep }. keep: stays in the list when nothing else fits the typed text
    const mm = n => (n ? `${n} mm` : T('bk.rigid'));
    const model = (part, hint) => ({ value: part.id, text: `${part.brand} ${part.name}`, group: part.brand, hint });
    const other = pairs => pairs.map(([value, key]) => ({ value, text: T(key), keep: true }));
    const CLS = { xc: 'bk.clsXc', trail: 'bk.clsTrail', enduro: 'bk.clsEnduro', gravity: 'bk.clsGravity' };

    function frameItems() {
        return [...other([['custom', 'bk.custom']]), ...B.FRAMES.map(f => model(f))];
    }

    function forkItems() {
        const frame = B.resolve(bike);
        const stock = !frame ? [{ value: '', text: T('bk.forkStockAny') }]
            : frame.custom ? [] : [{ value: '', text: T('bk.forkStock', { mm: frame.fork }) }];
        return [...stock, ...other([['other', 'bk.forkOther']]), ...B.FORKS.map(f =>
            model(f, f.t.length > 1 ? `${f.t[0]}–${f.t[f.t.length - 1]} mm` : `${f.t[0]} mm`))];
    }

    function shockItems() {
        return [{ value: '', text: T('bk.shockStock') }, ...B.SHOCKS.map(s => model(s, T(CLS[s.cls]) + (s.coil ? ` · ${T('bk.coil')}` : ''))),
            ...other([['any-xc', 'bk.shockXc'], ['any-trail', 'bk.shockTrail'], ['any-enduro', 'bk.shockEnduro'], ['any-gravity', 'bk.shockGravity']])];
    }

    function tireItems() {
        return [{ value: '', text: T('bk.unknown') }, ...B.TIRES.map(t => model(t)),
            ...other([['any-xc', 'bk.tireXc'], ['any-trail', 'bk.tireTrail'], ['any-gravity', 'bk.tireGravity']])];
    }

    // ===== A field with a list that can be searched by typing =====
    const plain = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s-]/g, '');

    function combo(key, items) {
        const input = $(`bf-${key}`);
        const list = $(`bf-${key}-list`);
        let shown = [];
        let active = -1;

        const sync = () => { input.value = (items().find(i => i.value === bike[key] && bike[key] !== undefined) || {}).text || ''; };

        function setActive(n) {
            active = n;
            list.querySelectorAll('[role="option"]').forEach((li, i) => li.classList.toggle('is-active', i === n));
            const li = n >= 0 ? $(`bf-${key}-o${n}`) : null;
            if (li) {
                input.setAttribute('aria-activedescendant', li.id);
                if (li.offsetTop < list.scrollTop) list.scrollTop = li.offsetTop - 8;
                else if (li.offsetTop + li.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = li.offsetTop + li.offsetHeight - list.clientHeight + 8;
            } else {
                input.removeAttribute('aria-activedescendant');
            }
        }

        function open(query) {
            const words = query.split(/\s+/).map(plain).filter(Boolean);
            const all = items();
            // "x2" fits both Float X2 and Float DPX2: words that start with the typed text go first
            const inner = i => words.some(w => !i.text.split(/[\s-]+/).some(part => plain(part).startsWith(w)));
            const found = all.filter(i => !(words.length && i.keep) && words.every(w => plain(i.text).includes(w)))
                .sort((x, y) => inner(x) - inner(y));
            shown = words.length ? [...found, ...all.filter(i => i.keep)] : all;
            let group = '';
            list.innerHTML = (found.length ? '' : `<li class="combo-none" role="presentation">${escapeHtml(T('bk.nothing'))}</li>`) + shown.map((item, n) => {
                const head = !words.length && item.group && item.group !== group ? `<li class="combo-group" role="presentation">${escapeHtml(item.group)}</li>` : '';
                group = item.group;
                return `${head}<li class="combo-option" role="option" id="bf-${key}-o${n}" data-n="${n}" aria-selected="${item.value === bike[key]}">
                    <span>${escapeHtml(item.text)}</span>${item.hint ? `<small>${escapeHtml(item.hint)}</small>` : ''}</li>`;
            }).join('');
            list.hidden = false;
            list.scrollTop = 0;
            input.setAttribute('aria-expanded', 'true');
            $('bf-found').textContent = words.length ? (found.length ? T('bk.found', { n: found.length }) : T('bk.nothing')) : '';
            // typing: the first match is ready for Enter; otherwise start from the current choice
            setActive(words.length ? (found.length ? 0 : -1) : shown.findIndex(i => i.value === bike[key]));
        }

        function close() {
            list.hidden = true;
            input.setAttribute('aria-expanded', 'false');
            input.removeAttribute('aria-activedescendant');
            sync();
        }

        function pick(n) {
            const { value } = shown[n];
            close();
            if (value !== bike[key]) change({ [key]: value });
        }

        input.addEventListener('click', () => {
            if (!list.hidden) return;
            open('');
            input.select();
        });
        input.addEventListener('input', () => open(input.value));
        input.addEventListener('blur', close);
        input.addEventListener('keydown', e => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                if (list.hidden) open('');
                else setActive((active + (e.key === 'ArrowDown' ? 1 : active < 0 ? 0 : -1) + shown.length) % shown.length);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (list.hidden) open('');
                else if (active >= 0) pick(active);
            } else if (e.key === 'Escape' && !list.hidden) {
                e.stopPropagation();
                close();
                input.select();
            }
        });
        list.addEventListener('mousedown', e => e.preventDefault()); // keep the focus in the field
        list.addEventListener('click', e => {
            const li = e.target.closest('[role="option"]');
            if (!li) return;
            pick(Number(li.dataset.n));
            if (window.matchMedia('(pointer: coarse)').matches) input.blur(); // hides the phone keyboard
        });
        return { sync };
    }

    const COMBOS = [
        combo('frame', frameItems), combo('fork', forkItems), combo('shock', shockItems),
        combo('front', tireItems), combo('back', tireItems)
    ];

    function fillLists() {
        const options = list => list.map(n => `<option value="${n}">${escapeHtml(mm(n))}</option>`).join('');
        $('bf-rear').innerHTML = options(B.REAR_TRAVELS);
        $('bf-travel').innerHTML = options(B.TRAVELS);
        showValues();
    }

    // The travel is asked only when it is not known: a fork from the list offers its own versions
    function showVersions() {
        const fork = B.find(B.FORKS, bike.fork);
        const box = $('bf-versions-list');
        $('bf-versions').hidden = !fork || fork.t.length < 2;
        $('bf-travel-field').hidden = bike.fork !== 'other';
        if (box.dataset.fork !== bike.fork) {
            box.dataset.fork = bike.fork;
            box.innerHTML = !fork ? '' : fork.t.map(n => `<label><input type="radio" name="version" value="${n}"><span>${mm(n)}</span></label>`).join('');
        }
        for (const radio of box.querySelectorAll('input')) radio.checked = Number(radio.value) === bike.travel;
    }

    function showValues() {
        COMBOS.forEach(c => c.sync());
        $('bf-type').value = bike.type;
        $('bf-rear').value = bike.rear;
        $('bf-travel').value = bike.travel;
        for (const radio of form.elements.rider) radio.checked = radio.value === bike.rider;
        $('bf-name').value = bike.name;
        const frame = B.resolve(bike);
        $('bf-custom').hidden = bike.frame !== 'custom';
        $('bf-rear-field').hidden = bike.type !== 'fs';
        $('bf-shock-field').hidden = !frame || !frame.rear;
        showVersions();
    }

    // ===== Changes =====
    function change(patch) {
        const next = { ...bike, ...patch };
        const frame = B.resolve(next);
        const stock = frame && !frame.custom ? frame.fork : null;
        if ('frame' in patch && stock !== null) Object.assign(next, { fork: '', shock: '' });
        // a new fork starts from the version closest to what the frame was built for
        if (('frame' in patch || 'fork' in patch) && stock !== null && next.fork !== 'other') next.travel = stock;
        bike = { ...B.normalize(next), id: next.id, name: next.name.replace(/\s+/g, ' ').trim() };
        if (bike.frame) {
            const done = G.put(bike);
            if (done) ({ id: bike.id, saved } = done);
        }
        showValues();
        render();
    }

    // Another bike, or an empty form for a new one
    function show(next) {
        bike = next || empty();
        press.value = 0;
        showValues();
        render();
    }

    const FIELDS = { 'bf-type': 'type', 'bf-rear': 'rear', 'bf-travel': 'travel' };
    form.addEventListener('change', e => {
        const { id, name, value } = e.target;
        if (FIELDS[id]) change({ [FIELDS[id]]: value });
        else if (name === 'version') change({ travel: value });
        else if (id === 'bf-name') change({ name: value });
        else if (name === 'rider') {
            bike.rider = value;
            G.setRider(value);
            render();
        }
    });
    form.addEventListener('submit', e => e.preventDefault());

    $('bf-clear').addEventListener('click', () => {
        if (!window.confirm(T('bk.clearAsk', { name: G.title(bike) }))) return;
        G.remove(bike.id);
        show(G.current());
        $('bf-frame').focus();
    });

    // ===== The list of bikes =====
    function renderGarage() {
        const bikes = G.list();
        const full = bikes.length >= G.MAX;
        $('garage').hidden = !bikes.length;
        // the same buttons stay in place, so the keyboard focus is not lost
        const list = $('garage-list');
        const ids = bikes.map(b => b.id).join();
        if (list.dataset.ids !== ids) {
            list.dataset.ids = ids;
            list.innerHTML = bikes.map(b => `<button type="button" class="garage-bike" data-id="${escapeHtml(b.id)}"></button>`).join('');
        }
        bikes.forEach((b, i) => {
            list.children[i].textContent = G.title(b);
            list.children[i].setAttribute('aria-pressed', b.id === bike.id);
        });
        $('garage-add').hidden = full || !bike.id;
        $('garage-full').hidden = !full;
        $('garage-full').textContent = full ? T('bk.garageFull', { n: G.MAX }) : '';
    }

    $('garage-list').addEventListener('click', e => {
        const button = e.target.closest('[data-id]');
        if (!button || button.dataset.id === bike.id) return;
        G.activate(button.dataset.id);
        show(G.current());
    });
    $('garage-add').addEventListener('click', () => {
        show(null);
        $('bf-frame').focus();
    });

    function renderSaved() {
        const state = G.state(bike.id);
        $('bf-saved').textContent = !bike.id ? (G.connected() ? '' : T(state === 'offline' ? 'bk.loadFailed' : 'bk.loading'))
            : !saved ? T('bk.notSaved')
                : T({ sending: 'bk.savedSending', offline: 'bk.savedOffline', full: 'bk.savedFull', account: 'bk.savedAccount' }[state], { n: G.MAX });
    }

    // ===== Signed in or not =====
    const thisPage = encodeURIComponent('bike.html' + window.location.search);
    $('gate-login').href = `auth.html?next=${thisPage}`;
    $('gate-register').href = `auth.html?next=${thisPage}#register`;

    function showGate() {
        const inside = G.signedIn();
        $('bike-app').hidden = !inside;
        $('bike-gate').hidden = inside;
        if (inside) return;
        $('gate-waiting').hidden = !G.waiting();
        const example = B.find(B.FRAMES, 'canyon-spectral');
        $('gate-drawing').innerHTML = window.mtbDraw.draw({ ...example, travel: example.fork, front: 'trail', back: 'trail', piggy: true, limits: new Set(), label: '' }, 0);
    }

    // The account's bikes have arrived, a change has been sent, or the session has ended
    document.addEventListener('mtb:garage', e => {
        showGate();
        if (!G.signedIn()) return;
        if (e.detail.synced) {
            const now = G.list().find(b => b.id === bike.id);
            if (!now && (bike.id || !form.contains(document.activeElement))) show(G.current());
            else if (now) {
                const next = { ...now, rider: G.rider() };
                if (Object.keys(next).some(key => key !== 'unsent' && next[key] !== bike[key])) show(next);
            }
        }
        renderGarage();
        renderSaved();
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

    const textOf = (items, value) => (items.find(i => i.value === value) || {}).text;

    function partLabel(part, frame) {
        const values = {
            rear: { mm: frame.rear },
            fork: { mm: bike.travel },
            shock: { name: textOf(shockItems(), bike.shock) },
            tires: { front: textOf(tireItems(), bike.front), back: textOf(tireItems(), bike.back) },
            rider: { level: T({ new: 'bk.riderNew', mid: 'bk.riderMid', pro: 'bk.riderPro' }[bike.rider]) }
        };
        return T(`bk.part.${part}`, values[part]);
    }

    function render() {
        const has = !!bike.frame;
        const ev = has ? B.evaluate(bike) : null;
        const frame = has ? ev.frame : null;

        $('bike-name').textContent = has ? G.title(bike) : T('bk.noBike');
        $('bike-facts').textContent = has ? (bike.name ? `${G.model(bike)} · ` : '') + G.facts(bike) : '';
        $('bf-name-field').hidden = !has;
        $('bf-name').placeholder = has ? G.model(bike) : '';

        const note = forkNote();
        $('bf-travel-note').textContent = note;
        $('bf-travel-note').hidden = !note;
        renderGarage();
        renderSaved();
        $('bf-clear').hidden = !has;
        $('bike-empty').hidden = has;
        $('bike-verdict').hidden = !has;
        drawBike(ev);
        if (!has) return;

        $('fit-scale').innerHTML = [0, 1, 2, 3, 4, 5].map(grade => {
            const { v } = B.verdictFor(grade, ev);
            return `<li class="fit-step fit-${v}"><strong>S${grade}</strong><span aria-hidden="true">${MARK[v]}</span><small>${escapeHtml(T(`fit.${v}`))}</small></li>`;
        }).join('');

        // every part with the hardest grade it is good for; the weakest ones are marked
        const parts = [...ev.parts, { part: 'rider', cap: ev.riderCap }];
        const weakest = Math.min(...parts.map(p => p.cap));
        const uneven = parts.some(p => p.cap > weakest);
        $('fit-parts').innerHTML = parts.map(p => {
            const limit = uneven && p.cap === weakest;
            return `<li class="${limit ? 'is-limit' : ''}"><span>${escapeHtml(partLabel(p.part, frame))}</span>${limit ? ` <small>${escapeHtml(T('bk.limits'))}</small>` : ''}<strong>${escapeHtml(T('bk.upTo', { grade: `S${p.cap}` }))}</strong></li>`;
        }).join('');

        const lines = [];
        if (ev.downhill) lines.push(T('bk.whyHeavy'));
        if (!bike.front && !bike.back) lines.push(T('bk.missing', { parts: T('fit.why.tires') }));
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
    // bike-draw.js draws it from the chosen parts. The part that limits the bike gets the warning colour.
    // The slider under it presses the suspension.
    const press = $('bike-press');
    let drawing = null;

    function drawBike(ev) {
        const frame = ev ? ev.frame : { rear: 0, ws: '29' };
        const shock = B.find(B.SHOCKS, bike.shock);
        const shockClass = B.shockClass(bike.shock) || (frame.rear >= 180 ? 'gravity' : frame.rear >= 140 ? 'enduro' : 'trail');
        drawing = {
            ...frame,
            travel: ev ? ev.travel : 120,
            front: B.tireClass(bike.front) || 'trail',
            back: B.tireClass(bike.back) || 'trail',
            coil: shock ? shock.coil : frame.rear >= 180 && !bike.shock,
            piggy: ['enduro', 'gravity'].includes(shockClass),
            limits: new Set(ev && ev.riderCap >= ev.cap ? ev.limits : []),
            label: escapeHtml(ev ? T('bk.drawingAria', { name: $('bike-name').textContent, facts: $('bike-facts').textContent }) : T('bk.noBike'))
        };
        $('bike-drawing').classList.toggle('is-empty', !ev);
        $('bike-press-field').hidden = !ev || !(ev.travel || frame.rear);
        $('bike-scheme').hidden = !ev;
        const scheme = ev && frame.rear ? `${T(frame.custom ? 'bk.schemeOwn' : 'bk.scheme')} ` : '';
        $('bike-scheme').textContent = scheme + T('bk.approx');
        showPress();
    }

    function showPress() {
        const part = $('bike-press-field').hidden ? 0 : Number(press.value) / 100;
        $('bike-drawing').innerHTML = window.mtbDraw.draw(drawing, part);
        const mmNow = [
            drawing.rear ? T('bk.factRear', { mm: Math.round(drawing.rear * part) }) : '',
            drawing.travel ? T('bk.factFork', { mm: Math.round(drawing.travel * part) }) : ''
        ].filter(Boolean).join(' · ');
        $('bike-press-value').textContent = `${press.value}%`;
        press.style.setProperty('--press', `${press.value}%`);
        press.setAttribute('aria-valuetext', `${press.value}%, ${mmNow}`);
    }

    let frameAsked = 0;
    press.addEventListener('input', () => {
        cancelAnimationFrame(frameAsked);
        frameAsked = requestAnimationFrame(showPress);
    });

    document.addEventListener('mtb:langchange', () => { fillLists(); render(); });
    showGate();
    fillLists();
    render();
})();
