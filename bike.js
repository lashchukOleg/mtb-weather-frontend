// My bike: catalog of real models, the saved bike and the rules that match it to trails.
// Used by bike.html (the builder) and index.html (labels, sorting and the "only matching" switch).
//
// Travel figures were checked in December 2026 on makers' pages and in magazine tests.
// To add a bike: copy a line in FRAMES. rear: 0 = hardtail. max: longest fork the maker allows, if known.
(function () {
    const KEY = 'mtb_bike';

    const f = (id, brand, name, rear, fork, extra) => ({ id, brand, name, rear, fork, ws: '29', ...extra });
    const FRAMES = [
        f('canyon-grand-canyon', 'Canyon', 'Grand Canyon', 0, 120),
        f('canyon-lux', 'Canyon', 'Lux (100 mm)', 100, 110),
        f('canyon-neuron', 'Canyon', 'Neuron', 130, 140),
        f('canyon-spectral', 'Canyon', 'Spectral CF (2024+)', 140, 150),
        f('canyon-strive', 'Canyon', 'Strive CFR (2022+)', 160, 170),
        f('canyon-torque', 'Canyon', 'Torque Mullet CF', 175, 170, { ws: 'mx' }),
        f('canyon-sender', 'Canyon', 'Sender CFR 29', 200, 200),

        f('commencal-meta', 'Commencal', 'Meta V5', 150, 160),
        f('commencal-meta-sx', 'Commencal', 'Meta SX V5', 165, 170, { ws: 'mx' }),
        f('commencal-supreme', 'Commencal', 'Supreme DH V5', 220, 200),

        f('cube-attention', 'Cube', 'Attention', 0, 100),
        f('cube-reaction-pro', 'Cube', 'Reaction Pro', 0, 100),
        f('cube-reaction-tm', 'Cube', 'Reaction TM', 0, 130),
        f('cube-one22', 'Cube', 'Stereo ONE22', 120, 130),
        f('cube-one44', 'Cube', 'Stereo ONE44', 140, 140),
        f('cube-one55', 'Cube', 'Stereo ONE55', 155, 160),
        f('cube-one77', 'Cube', 'Stereo ONE77', 170, 170),
        f('cube-hybrid-one22', 'Cube', 'Stereo Hybrid ONE22 (e-bike)', 120, 130),
        f('cube-hybrid-one77', 'Cube', 'Stereo Hybrid ONE77 (e-bike)', 170, 170),

        f('dartmoor-primal', 'Dartmoor', 'Primal 29', 0, 140, { max: 160 }),
        f('dartmoor-hornet', 'Dartmoor', 'Hornet', 0, 150, { max: 180, ws: '27.5' }),
        f('dartmoor-blackbird', 'Dartmoor', 'Blackbird 29', 160, 160, { max: 170 }),

        f('giant-talon', 'Giant', 'Talon 29', 0, 100),
        f('giant-fathom', 'Giant', 'Fathom 29', 0, 130),
        f('giant-anthem', 'Giant', 'Anthem 29 (100 mm)', 100, 110),
        f('giant-anthem-x', 'Giant', 'Anthem X (2026)', 120, 130),
        f('giant-trance-x', 'Giant', 'Trance X (2024+)', 140, 150),
        f('giant-trance-x-sx', 'Giant', 'Trance X SX (2024+)', 145, 160),
        f('giant-reign', 'Giant', 'Reign Advanced', 160, 170),

        f('kross-level', 'Kross', 'Level', 0, 100),
        f('kross-level-x100', 'Kross', 'Level X100', 0, 120),
        f('kross-earth', 'Kross', 'Earth', 90, 100),
        f('kross-soil', 'Kross', 'Soil', 130, 130),
        f('kross-boost-soil', 'Kross', 'Boost Soil (e-bike)', 150, 150),

        f('merida-one-twenty', 'Merida', 'One-Twenty (2024+)', 130, 130),

        f('ns-eccentric-lite', 'NS Bikes', 'Eccentric Lite', 0, 120),
        f('ns-eccentric-cromo', 'NS Bikes', 'Eccentric Cromo', 0, 140),
        f('ns-synonym-tr', 'NS Bikes', 'Synonym TR', 120, 120),
        f('ns-synonym-dc', 'NS Bikes', 'Synonym DC', 120, 140),

        f('orbea-alma', 'Orbea', 'Alma', 0, 110),
        f('orbea-laufey', 'Orbea', 'Laufey', 0, 140),
        f('orbea-oiz', 'Orbea', 'Oiz', 120, 120),
        f('orbea-occam-sl', 'Orbea', 'Occam SL', 140, 140),
        f('orbea-occam-lt', 'Orbea', 'Occam LT', 150, 160),
        f('orbea-rallon', 'Orbea', 'Rallon', 160, 170),

        f('romet-mustang', 'Romet', 'Mustang M7', 0, 100),
        f('romet-rambler', 'Romet', 'Rambler R9', 0, 100),

        f('santacruz-blur-xc', 'Santa Cruz', 'Blur 4 XC', 107, 110),
        f('santacruz-blur-tr', 'Santa Cruz', 'Blur 4 TR', 115, 120),
        f('santacruz-blur5', 'Santa Cruz', 'Blur 5', 120, 120, { max: 130 }),
        f('santacruz-tallboy', 'Santa Cruz', 'Tallboy', 120, 130),
        f('santacruz-hightower', 'Santa Cruz', 'Hightower 4', 150, 160),
        f('santacruz-megatower', 'Santa Cruz', 'Megatower', 165, 170, { max: 180 }),
        f('santacruz-nomad', 'Santa Cruz', 'Nomad 6', 170, 170, { max: 180, ws: 'mx' }),
        f('santacruz-v10', 'Santa Cruz', 'V10', 208, 200, { max: 203 }),

        f('scott-scale', 'Scott', 'Scale', 0, 110),
        f('scott-spark-rc', 'Scott', 'Spark RC', 120, 120),
        f('scott-spark', 'Scott', 'Spark 900', 120, 130),
        f('scott-genius', 'Scott', 'Genius ST (2023+)', 150, 160),
        f('scott-ransom', 'Scott', 'Ransom', 170, 170),

        f('specialized-chisel', 'Specialized', 'Chisel (full suspension)', 110, 120),
        f('specialized-epic', 'Specialized', 'Epic 8', 120, 120),
        f('specialized-epic-evo', 'Specialized', 'Epic 8 EVO', 120, 130),
        f('specialized-stumpjumper', 'Specialized', 'Stumpjumper 15', 145, 150),
        f('specialized-stumpjumper-evo', 'Specialized', 'Stumpjumper 15 EVO', 145, 160),
        f('specialized-enduro', 'Specialized', 'Enduro', 170, 170),
        f('specialized-demo', 'Specialized', 'Demo Race', 200, 200, { ws: 'mx' }),

        f('trek-marlin', 'Trek', 'Marlin Gen 3', 0, 100, { max: 120 }),
        f('trek-roscoe', 'Trek', 'Roscoe (2022+)', 0, 140, { max: 150 }),
        f('trek-top-fuel', 'Trek', 'Top Fuel Gen 4', 120, 130, { max: 140 }),
        f('trek-fuel-ex6', 'Trek', 'Fuel EX Gen 6', 140, 150),
        f('trek-fuel-ex7', 'Trek', 'Fuel EX Gen 7', 145, 150),
        f('trek-fuel-mx7', 'Trek', 'Fuel MX Gen 7', 150, 160, { ws: 'mx' }),
        f('trek-fuel-lx7', 'Trek', 'Fuel LX Gen 7', 160, 170),
        f('trek-slash', 'Trek', 'Slash Gen 6', 170, 170, { ws: 'mx' }),
        f('trek-session', 'Trek', 'Session', 200, 200),

        f('yt-izzo', 'YT', 'Izzo', 130, 130),
        f('yt-jeffsy', 'YT', 'Jeffsy (2024+)', 145, 150),
        f('yt-capra', 'YT', 'Capra 29', 165, 170),
        f('yt-tues', 'YT', 'Tues', 200, 203)
    ];

    // min and max: the travel range this fork is made in. Picking a fork moves the travel into it.
    const k = (id, brand, name, min, max) => ({ id, brand, name, min, max });
    const FORKS = [
        k('rs-judy', 'RockShox', 'Judy', 100, 120),
        k('rs-recon', 'RockShox', 'Recon', 100, 140),
        k('rs-sid-sl', 'RockShox', 'SID SL', 100, 110),
        k('rs-sid', 'RockShox', 'SID', 110, 120),
        k('rs-pike', 'RockShox', 'Pike', 120, 160),
        k('rs-lyrik', 'RockShox', 'Lyrik', 140, 170),
        k('rs-zeb', 'RockShox', 'ZEB', 150, 190),
        k('rs-boxxer', 'RockShox', 'BoXXer', 180, 200),
        k('fox-32', 'Fox', '32 Step-Cast', 100, 100),
        k('fox-34sl', 'Fox', '34 SL / Step-Cast', 100, 130),
        k('fox-34', 'Fox', '34', 130, 140),
        k('fox-36', 'Fox', '36', 140, 160),
        k('fox-38', 'Fox', '38', 160, 180),
        k('fox-40', 'Fox', '40', 203, 203),
        k('mz-z2', 'Marzocchi', 'Bomber Z2', 120, 140),
        k('mz-z1', 'Marzocchi', 'Bomber Z1', 160, 180),
        k('man-mattoc', 'Manitou', 'Mattoc', 140, 140),
        k('man-mezzer', 'Manitou', 'Mezzer', 160, 180),
        k('oh-dh38', 'Öhlins', 'DH38', 200, 200),
        k('sr-xct', 'SR Suntour', 'XCT', 100, 100),
        k('sr-xcm', 'SR Suntour', 'XCM', 80, 120)
    ];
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

    // type: 2 or 4 pistons
    const b = (id, brand, name, type) => ({ id, brand, name, type });
    const BRAKES = [
        b('sh-deore2', 'Shimano', 'Deore M6100', 2),
        b('sh-deore4', 'Shimano', 'Deore M6120', 4),
        b('sh-slx2', 'Shimano', 'SLX M7100', 2),
        b('sh-slx4', 'Shimano', 'SLX M7120', 4),
        b('sh-xt2', 'Shimano', 'XT M8100', 2),
        b('sh-xt4', 'Shimano', 'XT M8120', 4),
        b('sh-xtr2', 'Shimano', 'XTR M9100', 2),
        b('sh-xtr4', 'Shimano', 'XTR M9120', 4),
        b('sh-saint', 'Shimano', 'Saint M820', 4),
        b('sr-level', 'SRAM', 'Level', 2),
        b('sr-g2', 'SRAM', 'G2', 4),
        b('sr-code', 'SRAM', 'Code', 4),
        b('sr-maven', 'SRAM', 'Maven', 4),
        b('ma-mt5', 'Magura', 'MT5', 4),
        b('ma-mt7', 'Magura', 'MT7', 4),
        b('ha-a4', 'Hayes', 'Dominion A4 / T4', 4)
    ];

    // astm: the maker's use category, 3 trail, 4 enduro, 5 downhill
    const WHEELS = [
        { id: 'dt-xrc1700', brand: 'DT Swiss', name: 'XRC 1700', astm: 3 },
        { id: 'dt-xm1700', brand: 'DT Swiss', name: 'XM 1700', astm: 4 },
        { id: 'dt-hx1700', brand: 'DT Swiss', name: 'HX 1700', astm: 4 },
        { id: 'dt-ex1700', brand: 'DT Swiss', name: 'EX 1700', astm: 5 },
        { id: 'dt-fr1500', brand: 'DT Swiss', name: 'FR 1500', astm: 5 }
    ];
    const WHEEL_SIZES = ['29', 'mx', '27.5', '26'];

    // Only for the description: the gears do not change which trails match.
    const DRIVES = {
        Shimano: ['CUES', 'Deore', 'SLX', 'XT', 'XTR'],
        SRAM: ['SX Eagle', 'NX Eagle', 'GX Eagle', 'X01 Eagle', 'XX1 Eagle', 'S1000 / GX Transmission', 'X0 / XX Transmission']
    };

    const byId = (list, id) => list.find(x => x.id === id) || null;

    // ===== Saved bike (this browser only) =====
    function load() {
        try {
            const bike = JSON.parse(localStorage.getItem(KEY));
            return bike && resolve(bike) ? bike : null;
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
            return { custom: true, brand: '', name: '', rear: bike.type === 'fs' ? Number(bike.rear) || 120 : 0, ws: '29' };
        }
        return byId(FRAMES, bike.frame);
    }

    // ===== What the bike can handle =====
    // A cap is the hardest S grade the part is comfortable on: 1 = S1 … 4 = S4.
    // One grade above it is "borderline". Suspension limits follow the usual classes:
    // XC up to ~110 mm, trail up to ~150, enduro 150-180, downhill about 200.
    const TIRE_CAP = { xc: 1, trail: 2, gravity: 4 };
    const RIDER_CAP = { new: 0, mid: 1, pro: 4 };
    const GENERIC_TIRE = /^any-(xc|trail|gravity)$/;

    function tireClass(id) {
        const generic = GENERIC_TIRE.exec(id || '');
        if (generic) return generic[1];
        const tire = byId(TIRES, id);
        return tire ? tire.cls : null;
    }

    function brakeType(id) {
        if (id === 'any-rim' || id === 'any-mech') return id.slice(4);
        if (id === 'any-2' || id === 'any-4') return Number(id.slice(4));
        const brake = byId(BRAKES, id);
        return brake ? brake.type : null;
    }

    function wheelAstm(id) {
        const generic = /^astm-([345])$/.exec(id || '');
        if (generic) return Number(generic[1]);
        const wheel = byId(WHEELS, id);
        return wheel ? wheel.astm : null;
    }

    function evaluate(bike) {
        const frame = resolve(bike);
        const travel = Number(bike.travel) || 0;
        const parts = [];
        if (!frame.rear) parts.push({ part: 'hardtail', cap: 2 });
        else parts.push({ part: 'rear', cap: frame.rear <= 110 ? 1 : frame.rear < 150 ? 2 : frame.rear < 180 ? 3 : 4 });
        parts.push({ part: travel ? 'fork' : 'rigid', cap: !travel ? 0 : travel <= 120 ? 1 : travel < 150 ? 2 : travel < 180 ? 3 : 4 });

        const front = tireClass(bike.front);
        const rear = tireClass(bike.back);
        // the front tire matters most: a faster rear tire is a common choice
        const tireCaps = [];
        if (front) tireCaps.push(TIRE_CAP[front]);
        if (rear) tireCaps.push(TIRE_CAP[rear] + 1);
        if (tireCaps.length) parts.push({ part: 'tires', cap: Math.min(4, ...tireCaps) });

        const brakes = brakeType(bike.brakes);
        if (brakes) parts.push({ part: 'brakes', cap: brakes === 4 ? 4 : brakes === 2 ? 2 : 1 });
        const astm = wheelAstm(bike.wheels);
        if (astm) parts.push({ part: 'wheels', cap: astm - 1 });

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
        FRAMES, FORKS, TIRES, BRAKES, WHEELS, WHEEL_SIZES, DRIVES, TRAVELS, REAR_TRAVELS,
        load, save, resolve, evaluate, match, verdictFor, tireClass, brakeType, find: byId
    };
})();
