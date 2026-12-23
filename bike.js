// My bike: catalog of real models, the saved bike and the rules that match it to trails.
// Used by bike.html (the builder) and index.html (labels, sorting and the "only matching" switch).
//
// Travel figures were checked in December 2026 on makers' pages and in magazine tests.
// To add a bike: copy a line in FRAMES. rear: 0 = hardtail. max: longest fork the maker allows, if known.
    // link: the type of rear suspension for the drawing, a key of LAYOUTS in bike-draw.js. motor: an e-bike
(function () {
    const KEY = 'mtb_bike';

    const f = (id, brand, name, rear, fork, extra) => ({ id, brand, name, rear, fork, ws: '29', ...extra });
    const FRAMES = [
        f('canyon-grand-canyon', 'Canyon', 'Grand Canyon', 0, 120),
        f('canyon-lux', 'Canyon', 'Lux (100 mm)', 100, 110, { link: 'flex' }),
        f('canyon-neuron', 'Canyon', 'Neuron', 130, 140, { link: 'yoke' }),
        f('canyon-spectral', 'Canyon', 'Spectral CF (2024+)', 140, 150, { link: 'yoke' }),
        f('canyon-strive', 'Canyon', 'Strive CFR (2022+)', 160, 170, { link: 'rocker' }),
        f('canyon-torque', 'Canyon', 'Torque Mullet CF', 175, 170, { ws: 'mx', link: 'yoke' }),
        f('canyon-sender', 'Canyon', 'Sender CFR 29', 200, 200, { link: 'highlow' }),

        f('commencal-meta', 'Commencal', 'Meta V5', 150, 160, { link: 'uplink' }),
        f('commencal-meta-sx', 'Commencal', 'Meta SX V5', 165, 170, { ws: 'mx', link: 'uplink' }),
        f('commencal-supreme', 'Commencal', 'Supreme DH V5', 220, 200, { link: 'highlow' }),

        f('cube-attention', 'Cube', 'Attention', 0, 100),
        f('cube-reaction-pro', 'Cube', 'Reaction Pro', 0, 100),
        f('cube-reaction-tm', 'Cube', 'Reaction TM', 0, 130),
        f('cube-one22', 'Cube', 'Stereo ONE22', 120, 130, { link: 'rocker' }),
        f('cube-one44', 'Cube', 'Stereo ONE44', 140, 140, { link: 'rocker' }),
        f('cube-one55', 'Cube', 'Stereo ONE55', 155, 160, { link: 'rocker' }),
        f('cube-one77', 'Cube', 'Stereo ONE77', 170, 170, { link: 'rocker' }),
        f('cube-hybrid-one22', 'Cube', 'Stereo Hybrid ONE22 (e-bike)', 120, 130, { link: 'rocker', motor: true }),
        f('cube-hybrid-one77', 'Cube', 'Stereo Hybrid ONE77 (e-bike)', 170, 170, { link: 'rocker', motor: true }),

        f('dartmoor-primal', 'Dartmoor', 'Primal 29', 0, 140, { max: 160 }),
        f('dartmoor-hornet', 'Dartmoor', 'Hornet', 0, 150, { max: 180, ws: '27.5' }),
        f('dartmoor-blackbird', 'Dartmoor', 'Blackbird 29', 160, 160, { max: 170, link: 'single' }),

        f('giant-talon', 'Giant', 'Talon 29', 0, 100),
        f('giant-fathom', 'Giant', 'Fathom 29', 0, 130),
        f('giant-anthem', 'Giant', 'Anthem 29 (100 mm)', 100, 110, { link: 'flex' }),
        f('giant-anthem-x', 'Giant', 'Anthem X (2026)', 120, 130, { link: 'flex' }),
        f('giant-trance-x', 'Giant', 'Trance X (2024+)', 140, 150, { link: 'midlink' }),
        f('giant-trance-x-sx', 'Giant', 'Trance X SX (2024+)', 145, 160, { link: 'midlink' }),
        f('giant-reign', 'Giant', 'Reign Advanced', 160, 170, { link: 'midlink' }),

        f('kross-level', 'Kross', 'Level', 0, 100),
        f('kross-level-x100', 'Kross', 'Level X100', 0, 120),
        f('kross-earth', 'Kross', 'Earth', 90, 100, { link: 'flex' }),
        f('kross-soil', 'Kross', 'Soil', 130, 130, { link: 'midlink' }),
        f('kross-boost-soil', 'Kross', 'Boost Soil (e-bike)', 150, 150, { link: 'midlink', motor: true }),

        f('merida-one-twenty', 'Merida', 'One-Twenty (2024+)', 130, 130, { link: 'flex' }),

        f('ns-eccentric-lite', 'NS Bikes', 'Eccentric Lite', 0, 120),
        f('ns-eccentric-cromo', 'NS Bikes', 'Eccentric Cromo', 0, 140),
        f('ns-synonym-tr', 'NS Bikes', 'Synonym TR', 120, 120, { link: 'flex' }),
        f('ns-synonym-dc', 'NS Bikes', 'Synonym DC', 120, 140, { link: 'flex' }),

        f('orbea-alma', 'Orbea', 'Alma', 0, 110),
        f('orbea-laufey', 'Orbea', 'Laufey', 0, 140),
        f('orbea-oiz', 'Orbea', 'Oiz', 120, 120, { link: 'flex' }),
        f('orbea-occam-sl', 'Orbea', 'Occam SL', 140, 140, { link: 'axletop' }),
        f('orbea-occam-lt', 'Orbea', 'Occam LT', 150, 160, { link: 'axletop' }),
        f('orbea-rallon', 'Orbea', 'Rallon', 160, 170, { link: 'axle' }),

        f('romet-mustang', 'Romet', 'Mustang M7', 0, 100),
        f('romet-rambler', 'Romet', 'Rambler R9', 0, 100),

        f('santacruz-blur-xc', 'Santa Cruz', 'Blur 4 XC', 107, 110, { link: 'flex' }),
        f('santacruz-blur-tr', 'Santa Cruz', 'Blur 4 TR', 115, 120, { link: 'flex' }),
        f('santacruz-blur5', 'Santa Cruz', 'Blur 5', 120, 120, { max: 130, link: 'flex' }),
        f('santacruz-tallboy', 'Santa Cruz', 'Tallboy', 120, 130, { link: 'lowlink' }),
        f('santacruz-hightower', 'Santa Cruz', 'Hightower 4', 150, 160, { link: 'lowlink' }),
        f('santacruz-megatower', 'Santa Cruz', 'Megatower', 165, 170, { max: 180, link: 'lowlink' }),
        f('santacruz-nomad', 'Santa Cruz', 'Nomad 6', 170, 170, { max: 180, ws: 'mx', link: 'lowlink' }),
        f('santacruz-v10', 'Santa Cruz', 'V10', 208, 200, { max: 203, link: 'lowlink' }),

        f('scott-scale', 'Scott', 'Scale', 0, 110),
        f('scott-spark-rc', 'Scott', 'Spark RC', 120, 120, { link: 'hidden' }),
        f('scott-spark', 'Scott', 'Spark 900', 120, 130, { link: 'hidden' }),
        f('scott-genius', 'Scott', 'Genius ST (2023+)', 150, 160, { link: 'hidden4' }),
        f('scott-ransom', 'Scott', 'Ransom', 170, 170, { link: 'hiddenlow' }),

        f('specialized-chisel', 'Specialized', 'Chisel (full suspension)', 110, 120, { link: 'flex' }),
        f('specialized-epic', 'Specialized', 'Epic 8', 120, 120, { link: 'flex' }),
        f('specialized-epic-evo', 'Specialized', 'Epic 8 EVO', 120, 130, { link: 'flex' }),
        f('specialized-stumpjumper', 'Specialized', 'Stumpjumper 15', 145, 150, { link: 'toptube' }),
        f('specialized-stumpjumper-evo', 'Specialized', 'Stumpjumper 15 EVO', 145, 160, { link: 'toptube' }),
        f('specialized-enduro', 'Specialized', 'Enduro', 170, 170, { link: 'low' }),
        f('specialized-demo', 'Specialized', 'Demo Race', 200, 200, { ws: 'mx', link: 'low' }),

        f('trek-marlin', 'Trek', 'Marlin Gen 3', 0, 100, { max: 120 }),
        f('trek-roscoe', 'Trek', 'Roscoe (2022+)', 0, 140, { max: 150 }),
        f('trek-top-fuel', 'Trek', 'Top Fuel Gen 4', 120, 130, { max: 140, link: 'axle' }),
        f('trek-fuel-ex6', 'Trek', 'Fuel EX Gen 6', 140, 150, { link: 'axle' }),
        f('trek-fuel-ex7', 'Trek', 'Fuel EX Gen 7', 145, 150, { link: 'axle' }),
        f('trek-fuel-mx7', 'Trek', 'Fuel MX Gen 7', 150, 160, { ws: 'mx', link: 'axle' }),
        f('trek-fuel-lx7', 'Trek', 'Fuel LX Gen 7', 160, 170, { link: 'axle' }),
        f('trek-slash', 'Trek', 'Slash Gen 6', 170, 170, { ws: 'mx', link: 'high' }),
        f('trek-session', 'Trek', 'Session', 200, 200, { link: 'high' }),

        f('yt-izzo', 'YT', 'Izzo', 130, 130, { link: 'rocker' }),
        f('yt-jeffsy', 'YT', 'Jeffsy (2024+)', 145, 150, { link: 'yoke' }),
        f('yt-capra', 'YT', 'Capra 29', 165, 170, { link: 'yoke' }),
        f('yt-tues', 'YT', 'Tues', 200, 203, { link: 'yoke' })
    ];

    // t: the travel versions the fork is sold in, all model years together
    const k = (id, brand, name, ...t) => ({ id, brand, name, t });
    const FORKS = [
        k('rs-judy', 'RockShox', 'Judy', 80, 100, 120, 130),
        k('rs-30', 'RockShox', '30', 80, 100, 120),
        k('rs-recon', 'RockShox', 'Recon', 100, 120, 130, 140, 150),
        k('rs-35', 'RockShox', '35', 100, 120, 130, 140, 150, 160),
        k('rs-sektor', 'RockShox', 'Sektor', 130, 140, 150),
        k('rs-reba', 'RockShox', 'Reba', 80, 100, 110, 120, 130),
        k('rs-sid-sl', 'RockShox', 'SID SL', 100, 110),
        k('rs-sid', 'RockShox', 'SID', 100, 110, 120),
        k('rs-revelation', 'RockShox', 'Revelation', 120, 130, 140, 150, 160),
        k('rs-psylo', 'RockShox', 'Psylo', 130, 140, 150, 160),
        k('rs-pike', 'RockShox', 'Pike', 120, 130, 140, 150, 160),
        k('rs-yari', 'RockShox', 'Yari', 120, 130, 140, 150, 160, 170, 180),
        k('rs-lyrik', 'RockShox', 'Lyrik', 140, 150, 160, 170, 180),
        k('rs-domain', 'RockShox', 'Domain', 150, 160, 170, 180),
        k('rs-zeb', 'RockShox', 'ZEB', 150, 160, 170, 180, 190),
        k('rs-boxxer', 'RockShox', 'BoXXer', 180, 190, 200),

        k('fox-32', 'Fox', '32 / 32 Step-Cast', 100, 120),
        k('fox-34sc', 'Fox', '34 Step-Cast', 100, 110, 120),
        k('fox-34sl', 'Fox', '34 SL', 110, 120, 130),
        k('fox-34', 'Fox', '34', 120, 130, 140, 150),
        k('fox-36sl', 'Fox', '36 SL', 120, 130, 140),
        k('fox-36', 'Fox', '36', 130, 140, 150, 160, 170, 180),
        k('fox-38', 'Fox', '38', 160, 170, 180),
        k('fox-podium', 'Fox', 'Podium', 160, 170),
        k('fox-40', 'Fox', '40', 203),

        k('mz-dj', 'Marzocchi', 'Bomber DJ', 100),
        k('mz-z2', 'Marzocchi', 'Bomber Z2', 100, 120, 130, 140, 150),
        k('mz-z1', 'Marzocchi', 'Bomber Z1', 130, 140, 150, 160, 170, 180),
        k('mz-z', 'Marzocchi', 'Bomber Z', 150, 160, 170, 180, 190),
        k('mz-superz', 'Marzocchi', 'Super Z', 150, 160, 170, 180, 190),
        k('mz-58', 'Marzocchi', 'Bomber 58', 203)
    ];

    // cls: what the maker or tests name as its use: xc | trail | enduro | gravity
    const h = (id, brand, name, cls, coil) => ({ id, brand, name, cls, coil: !!coil });
    const SHOCKS = [
        h('rs-sidluxe', 'RockShox', 'SIDLuxe', 'xc'),
        h('rs-monarch', 'RockShox', 'Monarch', 'trail'),
        h('rs-deluxe', 'RockShox', 'Deluxe', 'trail'),
        h('rs-superdeluxe', 'RockShox', 'Super Deluxe', 'enduro'),
        h('rs-superdeluxe-dh', 'RockShox', 'Super Deluxe Ultimate DH', 'gravity'),
        h('rs-superdeluxe-coil', 'RockShox', 'Super Deluxe Coil', 'enduro', true),
        h('rs-superdeluxe-coil-dh', 'RockShox', 'Super Deluxe Coil Ultimate DH', 'gravity', true),
        h('rs-vivid', 'RockShox', 'Vivid', 'gravity'),
        h('rs-vivid-coil', 'RockShox', 'Vivid Coil', 'gravity', true),

        h('fox-float-sl', 'Fox', 'Float SL', 'xc'),
        h('fox-dps', 'Fox', 'Float DPS', 'trail'),
        h('fox-float', 'Fox', 'Float', 'trail'),
        h('fox-dpx2', 'Fox', 'Float DPX2', 'enduro'),
        h('fox-float-x', 'Fox', 'Float X', 'enduro'),
        h('fox-x2', 'Fox', 'Float X2', 'gravity'),
        h('fox-dhx', 'Fox', 'DHX', 'enduro', true),
        h('fox-dhx2', 'Fox', 'DHX2', 'gravity', true),

        h('mz-inline', 'Marzocchi', 'Bomber Inline', 'trail'),
        h('mz-air', 'Marzocchi', 'Bomber Air', 'gravity'),
        h('mz-cr', 'Marzocchi', 'Bomber CR', 'gravity', true)
    ];

    // For a fork that is not on the list. 0 = rigid
    const TRAVELS = [0, 80, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200, 203];
    const REAR_TRAVELS = [90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 200, 220];

    // cls: xc | trail | gravity
    const w = (id, brand, name, cls) => ({ id, brand, name, cls });
    const TIRES = [
        w('mx-aspen', 'Maxxis', 'Aspen', 'xc'),
        w('mx-ikon', 'Maxxis', 'Ikon', 'xc'),
        w('mx-forekaster', 'Maxxis', 'Forekaster', 'trail'),
        w('mx-rekon', 'Maxxis', 'Rekon', 'trail'),
        w('mx-dissector', 'Maxxis', 'Dissector', 'gravity'),
        w('mx-highroller', 'Maxxis', 'High Roller', 'gravity'),
        w('mx-dhf', 'Maxxis', 'Minion DHF', 'gravity'),
        w('mx-dhr', 'Maxxis', 'Minion DHR II', 'gravity'),
        w('mx-assegai', 'Maxxis', 'Assegai', 'gravity'),
        w('sw-ray', 'Schwalbe', 'Racing Ray', 'xc'),
        w('sw-ralph', 'Schwalbe', 'Racing Ralph', 'xc'),
        w('sw-nic', 'Schwalbe', 'Nobby Nic', 'trail'),
        w('sw-dampf', 'Schwalbe', 'Hans Dampf', 'trail'),
        w('sw-albert', 'Schwalbe', 'Albert', 'gravity'),
        w('sw-chan', 'Schwalbe', 'Tacky Chan', 'gravity'),
        w('sw-betty', 'Schwalbe', 'Big Betty', 'gravity'),
        w('sw-mary', 'Schwalbe', 'Magic Mary', 'gravity'),
        w('co-race', 'Continental', 'Race King', 'xc'),
        w('co-krypto', 'Continental', 'Kryptotal', 'gravity'),
        w('co-argo', 'Continental', 'Argotal', 'gravity'),
        w('co-xyno', 'Continental', 'Xynotal', 'gravity'),
        w('co-hydro', 'Continental', 'Hydrotal', 'gravity'),
        w('mi-am', 'Michelin', 'Wild AM2 / Force AM2', 'trail'),
        w('vi-barzo', 'Vittoria', 'Barzo', 'xc')
    ];

    const byId = (list, id) => list.find(x => x.id === id) || null;

    // ===== Saved bike (this browser only) =====
    function load() {
        try {
            const bike = JSON.parse(localStorage.getItem(KEY));
            return bike && resolve(bike) ? normalize(bike) : null;
        } catch (_) {
            return null;
        }
    }

    function save(bike) {
        try {
            if (bike) localStorage.setItem(KEY, JSON.stringify(bike));
            else localStorage.removeItem(KEY);
            return true;
        } catch (_) {
            return false;
        }
    }

    // Travel and wheels of a bike, from the catalog or from the fields the rider filled in
    function resolve(bike) {
        if (bike.frame === 'custom') {
            return { custom: true, brand: '', name: '', rear: bike.type === 'fs' ? Number(bike.rear) || 120 : 0, ws: '29', link: Number(bike.rear) <= 110 ? 'flex' : 'rocker' };
        }
        return byId(FRAMES, bike.frame);
    }

    const nearest = (list, n) => list.reduce((best, x) => (Math.abs(x - n) < Math.abs(best - n) ? x : best));

    // Keeps the fork, its travel and the shock in step with the frame. Also reads bikes saved by older
    // versions of the page, which let any travel be set for any fork.
    // fork: '' = the stock one, 'other' = not on the list, the rider enters the travel
    function normalize(saved) {
        const { frame, type, rear, front, back, rider } = saved;
        const bike = { frame, type: type === 'fs' ? 'fs' : 'ht', rear: Number(rear) || 120, fork: 'other', shock: '', front: front || '', back: back || '', rider: rider || 'mid' };
        const base = resolve(bike);
        const stock = base && !base.custom ? base.fork : null;
        const travel = saved.travel === undefined ? stock ?? 120 : Number(saved.travel) || 0;
        const fork = byId(FORKS, saved.fork);
        if (fork) {
            bike.fork = fork.id;
            bike.travel = nearest(fork.t, travel);
        } else if (!saved.fork && (!base || travel === stock)) {
            bike.fork = '';
            bike.travel = travel;
        } else {
            bike.travel = nearest(TRAVELS, travel);
        }
        if (base && base.rear && shockClass(saved.shock)) bike.shock = saved.shock;
        return bike;
    }

    // ===== What the bike can handle =====
    // A cap is the hardest S grade the part is comfortable on: 1 = S1 … 4 = S4.
    // One grade above it is "borderline". Suspension limits follow the usual classes:
    // XC up to ~110 mm, trail up to ~150, enduro 150-180, downhill about 200.
    const TIRE_CAP = { xc: 1, trail: 2, gravity: 4 };
    const SHOCK_CAP = { xc: 1, trail: 2, enduro: 3, gravity: 4 };
    const RIDER_CAP = { new: 0, mid: 1, pro: 4 };

    // Class of a catalog part or of a general one ("any-trail"), or null when it is not known
    function partClass(list, caps, id) {
        const generic = /^any-(\w+)$/.exec(id || '');
        if (generic) return generic[1] in caps ? generic[1] : null;
        const part = byId(list, id);
        return part ? part.cls : null;
    }
    const tireClass = id => partClass(TIRES, TIRE_CAP, id);
    const shockClass = id => partClass(SHOCKS, SHOCK_CAP, id);

    function evaluate(bike) {
        const frame = resolve(bike);
        const travel = Number(bike.travel) || 0;
        const parts = [];
        if (!frame.rear) parts.push({ part: 'hardtail', cap: 2 });
        else parts.push({ part: 'rear', cap: frame.rear <= 110 ? 1 : frame.rear < 150 ? 2 : frame.rear < 180 ? 3 : 4 });
        const shock = frame.rear ? shockClass(bike.shock) : null;
        if (shock) parts.push({ part: 'shock', cap: SHOCK_CAP[shock] });
        parts.push({ part: travel ? 'fork' : 'rigid', cap: !travel ? 0 : travel <= 120 ? 1 : travel < 150 ? 2 : travel < 180 ? 3 : 4 });

        const front = tireClass(bike.front);
        const rear = tireClass(bike.back);
        // the front tire matters most: a faster rear tire is a common choice
        const tireCaps = [];
        if (front) tireCaps.push(TIRE_CAP[front]);
        if (rear) tireCaps.push(TIRE_CAP[rear] + 1);
        if (tireCaps.length) parts.push({ part: 'tires', cap: Math.min(4, ...tireCaps) });

        const cap = Math.min(...parts.map(p => p.cap));
        const best = Math.max(...parts.map(p => p.cap));
        return {
            frame, travel, parts, cap,
            limits: cap === best ? [] : parts.filter(p => p.cap === cap).map(p => p.part),
            weakest: parts.filter(p => p.cap === cap).map(p => p.part),
            riderCap: RIDER_CAP[bike.rider] ?? 1,
            downhill: frame.rear >= 180
        };
    }

    // S grade of a trail as a number, or null. IMBA grades are put on the same scale as in the guide.
    function gradeOf(trail) {
        const scale = String((trail.difficulty && trail.difficulty.scale) || '');
        const s = /^S(\d)/.exec(scale);
        if (s) return Number(s[1]);
        const imba = /^IMBA (\d)/.exec(scale);
        return imba ? [0, 0, 1, 2, 3][Number(imba[1])] : null;
    }

    function verdictFor(grade, ev) {
        const cap = Math.min(ev.cap, ev.riderCap);
        if (grade <= cap) return { v: 'ok', why: [] };
        return { v: grade === cap + 1 ? 'edge' : 'no', why: ev.riderCap < ev.cap ? ['rider'] : ev.weakest };
    }

    const SMOOTH = ['asphalt', 'paved', 'concrete', 'paving_stones', 'compacted', 'fine_gravel', 'gravel'];

    // { v: 'ok' | 'edge' | 'no' | 'unknown', why: [part keys] }
    function match(trail, ev) {
        const disc = trail.discipline && trail.discipline.code;
        const grade = gradeOf(trail);
        let result;
        if (grade !== null) {
            result = verdictFor(grade, ev);
        } else if (disc === 'downhill') {
            // no grade, but a downhill line: only say no when the bike or the rider is clearly not up to it
            const guess = verdictFor(2, ev);
            result = guess.v === 'no' ? guess : { v: 'unknown', why: ['grade'] };
        } else if (['cycleway', 'track'].includes(trail.kindCode) || SMOOTH.includes(trail.surface)) {
            result = { v: 'ok', why: [] };
        } else {
            result = { v: 'unknown', why: ['grade'] };
        }
        // a downhill bike is heavy and geared for descents: long rides are not for it
        if (ev.downhill && disc !== 'downhill' && disc !== 'bikepark' && trail.lengthKm > 3 && result.v !== 'no') {
            result = { v: trail.lengthKm > 10 ? 'no' : 'edge', why: ['heavy'] };
        }
        return result;
    }

    window.mtbBike = {
        FRAMES, FORKS, SHOCKS, TIRES, TRAVELS, REAR_TRAVELS,
        load, save, resolve, normalize, evaluate, match, verdictFor, tireClass, shockClass, find: byId
    };
})();
