// My bikes: they belong to the account, so the pages see them only while the rider is signed in.
// A copy is kept in the browser. It is always written first, so the pages work at once and offline.
// What the account has not got yet is marked and sent later: "unsent" bikes, "removed" ids, "unsentSettings".
// A bike built before signing in was required stays in the copy and joins the account at the next sign-in.
(function () {
    const B = window.mtbBike;
    if (!B) return;
    const API = window.MTB_API_BASE || 'https://mtb-weather-backend.onrender.com/api';
    const KEY = 'mtb_garage';
    const OLD_KEY = 'mtb_bike'; // one bike, saved by older versions of the site
    const MAX = 10;             // the same limit as on the server

    const FIELDS = ['frame', 'type', 'rear', 'fork', 'travel', 'shock', 'front', 'back'];
    const blank = () => ({ owner: null, bikes: [], active: '', rider: '', removed: [], unsentSettings: false });
    const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => n.toString(16).padStart(2, '0')).join('');
    const token = () => localStorage.getItem('token');

    let memory = null;       // used when the browser does not allow saving
    let connected = false;   // the account's bikes were read on this page
    let failed = false;      // the last try to reach the account did not work
    let busy = false;
    let timer = 0;
    const refused = new Set(); // bikes the account did not take

    // ===== The browser copy =====
    // Only known fields, checked against the catalog; null when the frame is not in it
    function tidy(raw) {
        if (!raw || !raw.id || !B.resolve(raw)) return null;
        const clean = B.normalize(raw);
        const bike = { id: String(raw.id), name: String(raw.name || '').slice(0, 40) };
        for (const key of FIELDS) bike[key] = clean[key];
        if (raw.unsent) bike.unsent = true;
        return bike;
    }

    function read() {
        if (memory) return memory;
        let g = null;
        try { g = JSON.parse(localStorage.getItem(KEY)); } catch (_) { /* damaged: start again */ }
        if (g && Array.isArray(g.bikes)) {
            g = { ...blank(), ...g };
            g.bikes = g.bikes.map(tidy).filter(Boolean);
            return g;
        }
        g = blank();
        try {
            const old = JSON.parse(localStorage.getItem(OLD_KEY));
            const bike = old && tidy({ ...old, id: newId(), unsent: true });
            if (bike) Object.assign(g, { bikes: [bike], active: bike.id, rider: B.normalize(old).rider });
        } catch (_) { /* nothing to take over */ }
        if (g.bikes.length && write(g)) localStorage.removeItem(OLD_KEY);
        return g;
    }

    function write(g) {
        if (!g.bikes.some(b => b.id === g.active)) g.active = g.bikes.length ? g.bikes[0].id : '';
        try {
            localStorage.setItem(KEY, JSON.stringify(g));
            memory = null;
            return true;
        } catch (_) {
            memory = g;
            return false;
        }
    }

    const emit = (synced = false) => document.dispatchEvent(new CustomEvent('mtb:garage', { detail: { synced } }));
    const pending = g => g.unsentSettings || g.removed.length > 0 || g.bikes.some(b => b.unsent && !refused.has(b.id));

    function changed(g) {
        const saved = write(g);
        emit();
        clearTimeout(timer);
        timer = setTimeout(flush, 600);
        return saved;
    }

    // ===== Changes made on the pages =====
    // what the pages may see: nothing when signed out
    const visible = () => (token() ? read() : blank());
    const withRider = (g, bike) => (bike ? { ...bike, rider: g.rider || 'mid' } : null);

    function current() {
        const g = visible();
        return withRider(g, g.bikes.find(b => b.id === g.active) || g.bikes[0]);
    }

    // Adds the bike or updates the one with the same id, and makes it the one used for trails.
    // Returns { id, saved } or null when there is no room for another bike.
    function put(bike) {
        if (!token()) return null;
        const g = read();
        const next = tidy({ ...bike, id: bike.id || newId(), unsent: true });
        if (!next) return null;
        const at = g.bikes.findIndex(b => b.id === next.id);
        if (at < 0 && g.bikes.length >= MAX) return null;
        if (at < 0) g.bikes.push(next);
        else g.bikes[at] = next;
        refused.delete(next.id);
        if (g.active !== next.id) Object.assign(g, { active: next.id, unsentSettings: true });
        return { id: next.id, saved: changed(g) };
    }

    function remove(id) {
        const g = read();
        g.bikes = g.bikes.filter(b => b.id !== id);
        if (g.owner && !g.removed.includes(id)) g.removed.push(id);
        if (g.active === id) Object.assign(g, { active: g.bikes.length ? g.bikes[0].id : '', unsentSettings: true });
        refused.clear(); // there is room again
        changed(g);
    }

    function activate(id) {
        if (!token()) return;
        const g = read();
        if (g.active === id || !g.bikes.some(b => b.id === id)) return;
        Object.assign(g, { active: id, unsentSettings: true });
        changed(g);
    }

    function setRider(rider) {
        const g = read();
        Object.assign(g, { rider, unsentSettings: true });
        changed(g);
    }

    // ===== The account =====
    const sameBike = (a, b) => a.name === b.name && FIELDS.every(key => a[key] === b[key]);

    // Puts the bikes of this browser and of the account together. Changes made here win, as they are newer.
    function join(user) {
        if (!user || !user.garage) return;
        const server = user.garage;
        let g = read();
        if (g.owner && g.owner !== user._id) g = blank(); // bikes of someone else who used this browser
        const mine = g.owner === user._id;

        const unsent = g.bikes.filter(b => !mine || b.unsent).map(b => ({ ...b, unsent: true }));
        const bikes = server.bikes.filter(b => !g.removed.includes(b.id))
            .map(b => unsent.find(u => u.id === b.id) || tidy(b)).filter(Boolean);
        let { active } = g;
        for (const bike of unsent) {
            if (bikes.some(b => b.id === bike.id)) continue;
            const twin = !mine && bikes.find(b => sameBike(b, bike)); // built the same bike before signing in
            if (!twin) bikes.push(bike);
            else if (active === bike.id) active = twin.id;
        }
        const keep = !mine || g.unsentSettings; // the choices made in this browser are newer
        const next = {
            owner: user._id, bikes, removed: g.removed,
            active: (keep && active) || server.active || active,
            rider: (keep && g.rider) || server.rider || g.rider
        };
        next.unsentSettings = next.active !== server.active || (!!next.rider && next.rider !== server.rider);
        write(next);
        connected = true;
        failed = false;
        emit(true);
        flush();
    }

    // What to send next: [method, path, body, what to do when it is done]
    function nextJob() {
        const g = read();
        if (g.removed.length) {
            const id = g.removed[0];
            return ['DELETE', `/garage/bikes/${id}`, undefined, now => { now.removed = now.removed.filter(x => x !== id); }];
        }
        const bike = g.bikes.find(b => b.unsent && !refused.has(b.id));
        if (bike) {
            const { id, unsent, ...body } = bike;
            return ['PUT', `/garage/bikes/${id}`, body, now => {
                const same = now.bikes.find(b => b.id === id);
                if (same && sameBike(same, bike)) delete same.unsent; // not changed again in the meantime
            }, id];
        }
        if (!g.unsentSettings) return null;
        const { active, rider } = g;
        return ['PUT', '/garage', rider ? { active, rider } : { active }, now => {
            if (now.active === active && now.rider === rider) now.unsentSettings = false;
        }];
    }

    async function flush() {
        clearTimeout(timer);
        if (busy || !connected || !token()) return;
        busy = true;
        failed = false;
        let job = nextJob();
        while (job && token()) {
            const [method, path, body, done, bikeId] = job;
            let res;
            try {
                res = await fetch(API + path, {
                    method,
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
                    body: body && JSON.stringify(body),
                    keepalive: true // goes through even when the rider leaves the page
                });
            } catch (_) {
                failed = true;
                break;
            }
            if (res.ok) {
                const g = read();
                done(g);
                write(g);
            } else if (res.status === 400 && bikeId) {
                refused.add(bikeId);
            } else if (res.status === 401 || res.status === 404) {
                window.mtbAccount.sessionEnded(); // the changes wait for the next sign-in
                break;
            } else {
                failed = true;
                break;
            }
            job = nextJob();
        }
        busy = false;
        emit();
    }

    // Back online: read the account first, then send what is waiting
    async function reconnect() {
        if (!token()) return;
        if (connected) { flush(); return; }
        try {
            const res = await fetch(`${API}/profile`, { headers: { Authorization: `Bearer ${token()}` } });
            if (res.ok) join(await res.json());
        } catch (_) { /* still offline */ }
    }

    // Before signing out: send the last changes, but do not keep the rider waiting
    function finish() {
        return Promise.race([
            (async () => { while (busy) await new Promise(r => setTimeout(r, 50)); await flush(); })(),
            new Promise(resolve => setTimeout(resolve, 3000))
        ]);
    }

    // 'sending' | 'offline' | 'full' | 'account'
    function state(id) {
        if (id && refused.has(id)) return 'full';
        if (failed) return 'offline';
        return !connected || pending(read()) ? 'sending' : 'account';
    }

    const T = (key, vars) => window.i18n.t(key, vars);
    function model(bike) {
        const frame = B.resolve(bike);
        return frame.custom ? T(frame.rear ? 'bk.ownFs' : 'bk.ownHt') : `${frame.brand} ${frame.name}`;
    }
    function facts(bike) {
        const frame = B.resolve(bike);
        return [
            frame.rear ? T('bk.factRear', { mm: frame.rear }) : T('bk.factHt'),
            bike.travel ? T('bk.factFork', { mm: bike.travel }) : T('bk.rigid')
        ].join(' · ');
    }

    document.addEventListener('mtb:account', e => {
        if (e.detail) join(e.detail);
        else { failed = true; emit(); }
    });
    window.addEventListener('online', reconnect);
    window.addEventListener('pagehide', flush);

    window.mtbGarage = {
        MAX, current, put, remove, activate, setRider, state, finish, model, facts,
        signedIn: () => !!token(),
        connected: () => connected,
        waiting: () => !token() && read().bikes.some(b => b.unsent), // bikes that will join the account at the next sign-in
        list: () => visible().bikes,
        rider: () => visible().rider || 'mid',
        title: bike => bike.name || model(bike)
    };
})();
