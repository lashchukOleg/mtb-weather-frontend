// Technical drawing of a bike from the side. 1 unit = 1 mm, x goes forward, y goes down.
// The rear suspension is a real mechanism: every pivot is solved for the given wheel position, so a part
// can only move the way the linkage lets it. Pivot places are approximate, the type of linkage is not.
(function () {
    const RAD = Math.PI / 180;
    const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k];
    const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
    const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
    const unit = (p, q) => { const l = len(p, q) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
    const dir = deg => [Math.cos(deg * RAD), -Math.sin(deg * RAD)]; // 0 = forward, 90 = up
    const angle = (p, q) => Math.atan2(p[1] - q[1], q[0] - p[0]) / RAD;
    const cross = (p, q, x) => (q[0] - p[0]) * (x[1] - p[1]) - (q[1] - p[1]) * (x[0] - p[0]);

    // ===== Mechanism =====
    // Turns p around c. Positive = the way the rear end turns when the wheel goes up
    function turn(p, c, a) {
        const [x, y] = sub(p, c);
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        return [c[0] + x * cos - y * sin, c[1] + x * sin + y * cos];
    }

    // The point at distance rp from p and rq from q, on the same side as in the starting position
    function joint(p, rp, q, rq, side) {
        const d = len(p, q);
        const a = (d * d + rp * rp - rq * rq) / (2 * d);
        const h2 = rp * rp - a * a;
        if (h2 < 0) return null; // the linkage cannot get there
        const u = unit(p, q);
        const base = add(p, u, a);
        const n = [-u[1], u[0]];
        return add(base, n, Math.sqrt(h2) * Math.sign(side));
    }

    // Moves x together with the rigid part that went from a0-b0 to a-b
    function carry(x, a0, b0, a, b) {
        return add(turn(x, a0, Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(b0[1] - a0[1], b0[0] - a0[0])), sub(a, a0));
    }

    // m: starting points. Returns the position of every moving point when the part next to the bottom bracket has turned by a
    function pose(m, a) {
        const r = {};
        if (m.kind === 'twin') { // a rigid rear triangle on two short links
            r.P1 = turn(m.P1, m.F1, a);
            r.P2 = joint(r.P1, len(m.P1, m.P2), m.F2, len(m.F2, m.P2), cross(m.P1, m.F2, m.P2));
            if (!r.P2) return null;
            r.A = carry(m.A, m.P1, m.P2, r.P1, r.P2);
            r.D = m.low ? turn(m.D, m.F1, a) : carry(m.D, m.F2, m.P2, m.F2, r.P2);
            return r;
        }
        r.J = turn(m.J, m.MP, a);
        if (m.kind === 'single') {
            r.A = turn(m.A, m.MP, a);
            r.R = turn(m.R, m.MP, a);
            r.D = turn(m.D, m.MP, a);
            return r;
        }
        r.R = joint(r.J, len(m.J, m.R), m.RP, len(m.RP, m.R), cross(m.J, m.RP, m.R));
        if (!r.R) return null;
        r.A = m.horst ? carry(m.A, m.J, m.R, r.J, r.R) : turn(m.A, m.MP, a);
        if (m.kind === 'stay') {
            r.D = carry(m.D, m.J, m.R, r.J, r.R);
        } else if (m.kind === 'six') { // the rocker pushes a second link next to the bottom bracket
            r.E = carry(m.E, m.RP, m.R, m.RP, r.R);
            r.K1 = joint(r.E, len(m.E, m.K1), m.K, len(m.K, m.K1), cross(m.E, m.K, m.K1));
            if (!r.K1) return null;
            r.D = carry(m.D, m.K, m.K1, m.K, r.K1);
        } else {
            r.D = carry(m.D, m.RP, m.R, m.RP, r.R);
        }
        return r;
    }

    // Position with the rear axle raised by s mm
    function solve(m, s) {
        let lo = 0;
        let hi = 1.6;
        for (let i = 0; i < 26; i++) {
            const mid = (lo + hi) / 2;
            const r = pose(m, mid);
            if (!r || m.A[1] - r.A[1] > s) hi = mid; else lo = mid;
        }
        return pose(m, lo);
    }

    // Finds the arm that gives the shock its stroke. build(x) returns a mechanism
    function tune(build, lo, hi, travel, stroke) {
        for (let i = 0; i < 18; i++) {
            const mid = (lo + hi) / 2;
            const m = build(mid);
            const r = solve(m, travel);
            if (len(m.D, m.M) - len(r.D, m.M) < stroke) lo = mid; else hi = mid;
        }
        return build((lo + hi) / 2);
    }

    // ===== Layouts =====
    // mp: height of the main pivot on the seat tube, otherwise it sits right above the bottom bracket
    // joint: 'horst' = pivot in front of the axle, 'axle' = pivot around the axle, 'flex' = the stays bend instead
    // drive: which way the shock is pushed, degrees (0 = forward, 90 = up). h: height of the link on the seat tube
    // inside: the shock is hidden in the frame. under: it hangs below the top tube, so its reservoir points down. grow: how much longer the links get per mm of travel above 150
    const HIGH = { mp: 176, idler: true };
    const SIX = { kind: 'six', joint: 'horst', drive: 46, grow: 0.0027, h: 299, arm: 114, e: [23, 60], k: [56, 91], k1: [33, 70], off: 24 };
    const LAYOUTS = {
        rocker: { kind: 'rocker', joint: 'horst', drive: -78, h: 268, arm: 96 },
        yoke: { kind: 'stay', joint: 'horst', drive: 4 },
        toptube: { kind: 'rocker', joint: 'horst', drive: 14, h: 246, arm: 94, under: true },
        flex: { kind: 'rocker', joint: 'flex', drive: 15, h: 284, arm: 84, under: true },
        axle: { kind: 'rocker', joint: 'axle', drive: -78, h: 268, arm: 96 },
        axletop: { kind: 'rocker', joint: 'axle', drive: 14, h: 246, arm: 94, under: true },
        high: { kind: 'rocker', joint: 'axle', drive: -76, h: 280, arm: 98, ...HIGH, mp: 158 },
        highlow: { ...SIX, ...HIGH, grow: 0.002, h: 275, arm: 98, e: [17, 67], k: [59, 95], k1: [25, 78], off: 21 },
        low: SIX,
        hiddenlow: { ...SIX, inside: true },
        hidden: { kind: 'rocker', joint: 'flex', drive: -74, h: 300, arm: 88, inside: true },
        hidden4: { kind: 'rocker', joint: 'horst', drive: -74, h: 300, arm: 92, inside: true },
        lowlink: { kind: 'twin', low: true, drive: 40, grow: 0.0031, f1: [17, 80], p1: [220, 61], h: 216, p2: [178, 91], off: 175 },
        midlink: { kind: 'twin', drive: -78, grow: 0.0034, f1: [37, 63], p1: [218, 90], h: 252, p2: [152, 104], off: 34 },
        uplink: { kind: 'twin', drive: -8, grow: 0.0025, f1: [32, 70], p1: [220, 92], h: 208, p2: [159, 108], off: 108 },
        single: { kind: 'single', drive: 6 }
    };

    // A: the rear axle, at(x, y): a point x mm in front of and y mm above the bottom bracket, seat(h): the seat tube at this height
    function mechanism(name, travel, A, at, seat) {
        const L = LAYOUTS[name];
        const stroke = travel / 2.65;
        const eye = 122 + 1.68 * stroke;
        const size = 1 + (travel - 150) * (L.grow || 0);
        const base = { ...L, A, horst: L.joint === 'horst', MP: L.mp ? add(seat(L.mp), [-6, 0]) : at(24, 60) };
        base.J = base.horst ? add(A, L.idler ? [50, -8] : [48, 10]) : A;
        const arm = (from, [deg, l], k = 1) => add(from, dir(deg), l * k);
        const mount = m => ({ ...m, M: arm(m.D, [L.drive, eye]) });
        const fit = (build, lo, hi) => tune(x => mount(build(x)), lo, hi, travel, stroke);

        if (L.kind === 'rocker' || L.kind === 'six') {
            // the arm stands across the seat stay in the middle of the travel
            const RP = seat(L.h);
            const stay = angle(base.J, arm(RP, [140, L.arm], size));
            const sweep = travel * Math.sin(stay * RAD) / (L.arm * size) / RAD * 0.45;
            const m = { ...base, RP, R: arm(RP, [stay + 90 + sweep, L.arm], size) };
            if (L.kind === 'rocker') return fit(x => ({ ...m, D: arm(RP, [L.drive + 90 + sweep, x]) }), 15, 110);
            m.E = arm(RP, [L.e[0] + sweep, L.e[1]]);
            m.K = at(...L.k);
            m.K1 = arm(m.K, L.k1);
            return fit(x => ({ ...m, D: arm(m.K, [L.drive + 90 + L.off, x]) }), 12, 130);
        }
        if (L.kind === 'stay') {
            // the lower the link sits, the flatter the stays and the shorter the stroke
            const link = 76 + Math.max(0, travel - 150) * 0.5;
            return fit(x => {
                const RP = seat(x);
                const R = arm(RP, [118, link]);
                return { ...base, RP, R, D: add(R, [64, 4]) };
            }, 40, 230);
        }
        if (L.kind === 'single') {
            return fit(x => {
                const R = add(seat(x), [-46, 0]);
                return { ...base, R, D: add(R, [92, -4]) };
            }, 90, 330);
        }
        const m = { ...base, F1: at(...L.f1), F2: seat(L.h) };
        m.P1 = arm(m.F1, L.p1, size);
        m.P2 = arm(m.F2, L.p2, size);
        return fit(x => ({ ...m, D: arm(L.low ? m.F1 : m.F2, [L.off, x]) }), 15, 140);
    }

    // ===== Shapes =====
    const n1 = x => Math.round(x * 10) / 10;
    const P = p => `${n1(p[0])} ${n1(p[1])}`;
    const line = (...pts) => `M${pts.map(P).join('L')}`;

    // point and direction on a curve of 2, 3 or 4 control points
    function on(c, t) {
        let pts = c;
        let way = null;
        while (pts.length > 1) {
            if (pts.length === 2) way = unit(pts[0], pts[1]);
            pts = pts.slice(1).map((p, i) => mix(pts[i], p, t));
        }
        return { p: pts[0], way };
    }

    // outline of a tube along a curve, w0 wide at the start and w1 at the end
    function outline(c, w0, w1) {
        const steps = c.length === 2 ? 1 : 14;
        const left = [];
        const right = [];
        for (let i = 0; i <= steps; i++) {
            const { p, way } = on(c, i / steps);
            const w = (w0 + (w1 - w0) * i / steps) / 2;
            left.push(add(p, [way[1], -way[0]], w));
            right.unshift(add(p, [way[1], -way[0]], -w));
        }
        return `${line(...left, ...right)}Z`;
    }

    // Closest point of a curve to p
    function nearest(c, p) {
        let best = on(c, 0).p;
        for (let t = 0.02; t <= 1; t += 0.02) {
            const q = on(c, t).p;
            if (len(q, p) < len(best, p)) best = q;
        }
        return best;
    }

    const circle = (c, r, cls, extra = '') => `<circle cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(r)}" class="${cls}" ${extra}/>`;
    const path = (d, cls) => `<path d="${d}" class="${cls}"/>`;
    const pivot = c => circle(c, 15, 'bd-line bd-fill') + circle(c, 6, 'bd-line');
    // a link plate: one thick line under a thinner one makes the outline
    const plate = pts => path(`${line(...pts)}${pts.length > 2 ? 'Z' : ''}`, 'bd-plate') + path(`${line(...pts)}${pts.length > 2 ? 'Z' : ''}`, 'bd-plate-in');

    // ===== Geometry =====
    // Everything that stays in place while the suspension moves. Longer travel means a slacker, longer and lower bike.
    // The frame gives way to the wheels: with the suspension fully compressed they still clear the tubes.
    const W = 2150;
    const G = 1118;
    const RADIUS = { 29: 372, 27.5: 356 };
    const GAP = 12;        // between a tire and a tube
    const LEFT = 20;       // fork leg that stays visible at the end of the travel
    const SEAT_HALF = 25;  // half of the seat tube width
    const BRACE = 24;      // the upright of a rear triangle that hangs on two links

    function geometry(o) {
        const { rear, travel } = o;
        const q = Math.min(1, Math.max(0, (Math.max(rear, travel) - 100) / 100));
        const dh = rear >= 180;
        const Rf = RADIUS[o.ws === 'mx' ? 29 : o.ws];
        const Rr = RADIUS[o.ws === 'mx' ? 27.5 : o.ws];
        const wb = 1180 + 120 * q;
        const ha = (68 - 5.2 * q) * RAD;
        const d = [Math.cos(ha), Math.sin(ha)];  // down the steering axis
        const n = [Math.sin(ha), -Math.cos(ha)]; // forward, across it
        const x0 = (W - wb - Rr - Rf) / 2 + Rr;
        const A = [x0, G - Rr];
        const F = [x0 + wb, G - Rf];
        const drop = 46 - 20 * q - (372 - (Rr + Rf) / 2);
        const stay = 436 + 12 * q;
        const BB = [A[0] + Math.sqrt(stay * stay - drop * drop), (A[1] + F[1]) / 2 + drop];
        const at = (x, y) => [BB[0] + x, BB[1] - y];
        const a2c = 416 + (travel || 90); // axle to crown, as on RockShox forks
        const HB = add(add(F, n, -44), d, -a2c);
        const headLen = 102 + 14 * q;
        const HT = add(HB, d, -headLen);

        // down tube: leaves the head tube flat enough for the front wheel to come up under it
        const downStart = add(HB, d, -34);
        const downHalf = o.motor ? 48 : 34;
        const top = add(F, d, -travel);
        let downCurve;
        for (let back = 120; back < 420; back += 15) {
            downCurve = [add(downStart, n, 8), add(downStart, n, -back), add(add(BB, unit(BB, downStart), 330), [4, 10 - back / 12]), add(BB, [6, -6])];
            if (len(nearest(downCurve, top), top) > Rf + GAP + downHalf) break;
        }

        // seat tube: moves forward until the rear wheel clears it at the end of the travel
        const lean = rear ? 72 : 75;
        const seatTop = dh ? 375 : 440 - 45 * q;
        let base = rear ? 60 : 0;
        let m = null;
        const seat = h => at(base - h / Math.tan(lean * RAD), h);
        for (let i = 0; rear && i < 4; i++) {
            m = mechanism(o.link, rear, A, at, seat);
            const end = solve(m, rear).A;
            const room = Math.abs(cross(seat(0), seat(100), end)) / len(seat(0), seat(100));
            base += (Rr + GAP + SEAT_HALF + (m.kind === 'twin' ? BRACE + 4 : 0) - room) / Math.sin(lean * RAD);
        }
        if (rear) {
            base = Math.max(base, 35); // a high pivot takes the wheel back, away from the seat tube
            m = mechanism(o.link, rear, A, at, seat);
        }
        let foot = 0; // the seat tube stands on the down tube
        while (rear && foot < 200 && below(downCurve, seat(foot))) foot += 4;

        return { o, q, dh, Rf, Rr, d, n, A, F, BB, at, a2c, HB, HT, headLen, downCurve, seat, seatTop, foot, m, saddle: seat(dh ? 590 : 700 - 45 * q) };
    }

    // Is p under the curve?
    function below(c, p) {
        for (let t = 0; t <= 1; t += 0.01) {
            const x = on(c, t).p;
            if (x[0] <= p[0]) return p[1] > x[1];
        }
        return false;
    }

    let last = { key: '' };
    function geometryFor(o) {
        const key = [o.link, o.rear, o.travel, o.ws, o.motor].join();
        if (last.key !== key) last = { key, g: geometry(o) };
        return last.g;
    }

    // ===== The drawing =====
    // o: { rear, travel (mm, 0 = none), ws: '29' | 'mx' | '27.5', front, back: 'xc' | 'trail' | 'gravity', link: a key of LAYOUTS,
    //      coil, piggy (a shock with a reservoir), motor, limits: Set of part keys, label }
    // press: 0 = the bike stands still, 1 = the suspension is fully compressed
    function draw(o, press = 0) {
        const { rear, travel, limits } = o;
        const { q, dh, Rf, Rr, d, n, A: A0, F: F0, BB, at, a2c, HB, HT, headLen, downCurve, seat, seatTop, foot, m, saddle: C } = geometryFor(o);
        const tone = (...parts) => (parts.some(p => limits.has(p)) ? ' is-limit' : '');
        const ST = seat(seatTop);
        const up = unit(seat(0), seat(100)); // the line of the seat post

        const tube = (c, w0, w1, cls) => path(outline(c, w0, w1), cls);
        const F = `bd-frame${tone('hardtail')}`;

        // ----- where everything is now -----
        const r = m ? solve(m, rear * press) : null;
        const A = r ? r.A : A0;
        const sunk = travel * press;
        const Fx = add(F0, d, -sunk);

        // ----- wheels -----
        function wheel(c, R, cls, isRear) {
            const knob = { xc: 5, trail: 9, gravity: 13 }[cls];
            const pitch = { xc: 15, trail: 21, gravity: 27 }[cls];
            const step = 2 * Math.PI * (R - knob / 2) / Math.round(2 * Math.PI * R / pitch);
            const rim = R - 62;
            const spokes = Array.from({ length: 28 }, (_, i) => {
                const a = i * 2 * Math.PI / 28;
                const b = a + (i % 2 ? 1 : -1) * 1.15;
                return line(add(c, [Math.cos(b), Math.sin(b)], 27), add(c, [Math.cos(a), Math.sin(a)], rim - 22));
            }).join('');
            return `<g class="bd-tire${tone('tires')}">${circle(c, R - knob / 2, 'bd-knobs', `style="stroke-width:${knob}px;stroke-dasharray:${n1(step * 0.62)} ${n1(step * 0.38)}"`)}
                ${circle(c, R - knob, 'bd-line')}${circle(c, rim, 'bd-line')}</g>${circle(c, rim - 24, 'bd-thin')}${path(spokes, 'bd-spoke')}
                ${circle(c, isRear ? 98 : 92, 'bd-thin')}${isRear ? [82, 66, 50].map(x => circle(c, x, 'bd-hair')).join('') : circle(c, 74, 'bd-hair')}${circle(c, 27, 'bd-line')}${circle(c, 9, 'bd-line')}`;
        }

        // ----- fork: the lower legs go up with the wheel -----
        const single = travel < 180 || (travel < 200 && !dh); // one crown
        const wide = travel >= 160;
        const leg = k => add(F0, d, -k);
        const low = k => leg(k + sunk);
        const crownAt = a2c - 18;
        const wiper = a2c - 44 - LEFT - travel;
        const legTop = single ? crownAt : a2c + headLen + 14;
        const S = 'bd-part';
        const crown = k => tube([add(leg(k), n, 24), add(leg(k), n, -76)], 36, 36, S);
        const fork = !travel
            ? tube([leg(-4), add(leg(a2c * 0.6), n, -4), add(leg(crownAt), n, -26)], 30, 48, S) + crown(crownAt)
            : tube([low(wiper - 14), leg(legTop)], wide ? 40 : 35, wide ? 40 : 35, S)
                + tube([low(-4), low(wiper * 0.45), low(wiper)], 40, wide ? 64 : 56, S)
                + tube([add(low(wiper - 34), n, 20), add(low(wiper + 12), n, wide ? 44 : 40), add(low(wiper + 38), n, wide ? 54 : 50)], 30, 18, S)
                + tube([low(wiper - 5), low(wiper + 8)], wide ? 58 : 50, wide ? 52 : 45, S)
                + (single ? crown(crownAt) : crown(crownAt) + crown(a2c + headLen + 14));

        // ----- main frame -----
        const topStart = add(HT, d, 27);
        const topEnd = seat(seatTop - 32);
        const sag = rear ? 20 : 5;
        const topCurve = [topStart, add(mix(topStart, topEnd, 0.35), [0, sag]), add(mix(topStart, topEnd, 0.7), [0, sag]), topEnd];
        const fat = o.motor ? 40 : 0; // the battery is inside
        const shell = rear ? tube([at(2, 0), seat(foot + 14)], 62, 54, F) : '';
        const housing = m && m.inside ? tube([add(m.M, unit(m.D, m.M), 44), add(m.D, unit(m.M, m.D), m.kind === 'six' ? -10 : 36)], 118, 84, F) : '';
        const main = shell + housing + tube([seat(foot), ST], 2 * SEAT_HALF, 42, F) + tube(topCurve, 58, 40, F) + tube(downCurve, 64 + fat * 0.6, 78 + fat, F)
            + tube([add(HT, d, -10), add(HT, d, 4)], 52, 58, S) + tube([add(HB, d, -4), add(HB, d, 9)], 64, 58, S)
            + tube([add(HT, d, 2), add(HB, d, -2)], 60, 66, F);

        // ----- shock -----
        function shock() {
            const e = len(r.D, m.M);
            const full = len(m.D, m.M);
            const w = unit(m.M, r.D); // from the frame to the link
            const s = k => add(m.M, w, k);
            const side = [w[1], -w[0]];
            const out = side[1] > 0 !== !!m.under ? side.map(x => -x) : side;
            const can = full * 0.62;
            const parts = [tube([s(4), s(e - 4)], 18, 18, S)];
            if (o.coil) {
                const from = full * 0.2;
                const to = e - 34;
                const turns = 7;
                const coil = Array.from({ length: turns }, (_, i) => {
                    const k = from + (i + 0.15) * (to - from) / turns;
                    return line(add(s(k), side, 33), add(s(k + (to - from) / turns * 0.55), side, -33));
                }).join('');
                parts.push(tube([s(14), s(full * 0.56)], 34, 34, S), path(coil, 'bd-spring'), tube([s(from - 12), s(from)], 70, 70, S), tube([s(to), s(to + 10)], 70, 70, S));
            } else {
                parts.push(tube([s(14), s(can * 0.55)], 38, 38, S), tube([s(e - full * 0.4), s(e - 24)], 58, 58, S));
            }
            if (o.piggy) parts.unshift(tube([add(s(4), out, 56), add(s(full * 0.5), out, 56)], 36, 36, S), tube([add(s(16), out, 56), s(14)], 30, 34, S));
            return `<g class="bd-shock${tone('shock', 'rear')}${m.inside ? ' is-inside' : ''}">${parts.join('')}${pivot(m.M)}${pivot(r.D)}</g>`;
        }

        // ----- rear end -----
        let behind = ''; // drawn under the main frame
        let front = '';  // and over it
        if (!rear) {
            const join = seat(seatTop - 62);
            behind = tube([A, add(mix(A, BB, 0.5), [0, 16]), add(BB, [-14, 2])], 26, 40, F) + tube([A, add(mix(A, join, 0.55), [-10, -6]), join], 22, 28, F);
        } else {
            // a tab that holds the shock on the closest tube
            const holder = m.inside ? '' : [downCurve, topCurve, [seat(foot), ST]].map(c => nearest(c, m.M)).sort((a, b) => len(a, m.M) - len(b, m.M))[0];
            if (holder) behind += tube([holder, m.M], 74, 34, F);
            // the upright goes around the tire
            const brace = pose => {
                const middle = mix(pose.P1, pose.P2, 0.5);
                const reach = Rr + 6 + BRACE / 2;
                return [pose.P2, add(middle, unit(A, middle), Math.max(0, 2 * (reach - len(A, middle)))), pose.P1];
            };
            const bend = (p, t, x, y) => add(mix(A, p, t), [x, y]);
            if (m.kind === 'twin') {
                front = tube([A, bend(r.P1, 0.5, 0, 16), r.P1], 28, 46, F) + tube([A, bend(r.P2, 0.5, -12, -8), r.P2], 24, 34, F) + tube(brace(r), BRACE, BRACE, F)
                    + shock() + plate(m.low ? [m.F1, r.P1, r.D] : [m.F1, r.P1]) + plate(m.low ? [m.F2, r.P2] : [m.F2, r.P2, r.D])
                    + [m.F1, m.F2, r.P1, r.P2, r.D].map(pivot).join('');
            } else if (m.kind === 'single') {
                front = tube([A, bend(m.MP, 0.5, 0, 16), m.MP], 28, 50, F) + tube([A, bend(r.R, 0.5, -12, -8), r.R], 24, 34, F) + tube([r.R, m.MP], 30, 40, F)
                    + shock() + plate([r.R, r.D]) + [m.MP, r.D].map(pivot).join('');
            } else {
                const toStay = m.horst ? r.J : A;
                front = tube([toStay, add(mix(toStay, m.MP, 0.5), [0, m.idler ? -6 : 16]), m.MP], 28, 50, F)
                    + (m.horst ? plate([A, r.J]) : '')
                    + tube([A, bend(r.R, 0.5, -14, -8), r.R], 24, 32, F)
                    + shock();
                if (m.kind === 'stay') front += plate([r.R, r.D]) + plate([m.RP, r.R]);
                else if (m.kind === 'six' && !m.inside) front += plate([r.R, m.RP, r.E]) + plate([r.E, r.K1]) + plate([m.K, r.K1, r.D]) + [r.E, m.K, r.K1].map(pivot).join('');
                else front += m.inside ? plate([r.R, m.RP]) : plate([r.R, m.RP, r.D]);
                front += [m.MP, m.RP, r.R].map(pivot).join('') + (m.horst ? pivot(r.J) : '') + (m.inside ? '' : pivot(r.D));
            }
        }

        // ----- drivetrain -----
        const RING = 66;
        const cage1 = add(A, [26, 128]);
        const cage2 = add(A, [62, 214]);
        const idler = m && m.idler ? add(m.MP, [-4, -26]) : null; // a high pivot needs the chain to go over a pulley
        const chain = line(add(A, [0, -62]), ...(idler ? [add(idler, [0, -20]), add(idler, [20, 4])] : []), add(BB, idler ? [RING, -10] : [0, -RING]))
            + line(add(BB, [-6, RING]), add(cage2, [6, 20])) + line(add(cage2, [-18, -8]), add(cage1, [18, 8])) + line(add(cage1, [-18, -4]), add(A, [-10, 62]));
        const pedal = add(BB, [158, 58]);
        const drive = path(chain, 'bd-chain') + (idler ? circle(idler, 22, 'bd-line bd-fill') + circle(idler, 7, 'bd-line') : '')
            + tube([add(A, [14, 30]), add(A, [40, 78]), cage1], 34, 30, S) + tube([cage1, cage2], 22, 22, S) + circle(cage1, 17, 'bd-line bd-fill') + circle(cage2, 17, 'bd-line bd-fill')
            + (o.motor ? circle(at(32, 10), 84, 'bd-line bd-fill') : '')
            + circle(BB, RING, 'bd-line bd-fill') + circle(BB, RING - 12, 'bd-hair') + circle(BB, 26, 'bd-line bd-fill')
            + tube([BB, pedal], 46, 32, S) + circle(BB, 11, 'bd-line') + circle(pedal, 9, 'bd-line')
            + `<rect x="${n1(pedal[0] - 54)}" y="${n1(pedal[1] - 11)}" width="108" height="22" rx="7" class="bd-line bd-fill"/>`;

        // ----- saddle and handlebar -----
        const c = (x, y) => P(add(C, [x, y]));
        const collar = add(ST, up, dh ? 40 : 62);
        const saddle = tube([add(ST, up, -10), collar], 36, 36, S) + tube([collar, add(C, up, -14)], 29, 29, S) + tube([add(collar, up, -8), add(collar, up, 6)], 42, 40, S) + tube([add(C, [-26, 20]), add(C, [26, 20])], 22, 22, S)
            + path(`M${c(-78, 6)}L${c(-46, 20)}L${c(44, 20)}L${c(92, -8)}`, 'bd-line')
            + path(`M${c(-142, -40)}C${c(-90, -50)} ${c(-40, -30)} ${c(30, -32)}S${c(110, -40)} ${c(134, -28)}C${c(146, -20)} ${c(138, -10)} ${c(120, -10)}C${c(40, -12)} ${c(-20, 0)} ${c(-70, 8)}C${c(-120, 14)} ${c(-158, -10)} ${c(-142, -40)}Z`, S);
        const stem = add(HT, d, single ? -44 : -58);
        const bar = add(add(stem, n, 48), d, -4);
        const grip = add(bar, [-26, -36]);
        const cockpit = tube([add(HT, d, -8), add(HT, d, -70)], 40, 38, S) + tube([add(stem, n, -16), add(bar, n, 8)], 44, 40, S) + tube([bar, add(bar, [-4, -24]), grip], 32, 30, S)
            + tube([add(grip, [22, 2]), add(grip, [62, 18]), add(grip, [74, 66])], 15, 9, S) + circle(grip, 21, 'bd-line bd-fill') + circle(grip, 12, 'bd-thin');
        const hose = `M${P(add(grip, [40, 12]))}C${P(add(grip, [128, 30]))} ${P(add(HB, [130, -40]))} ${P(add(HB, [18, -20]))}`;

        // ----- travel: arrows as long as the travel itself, with a mark at the current position -----
        const text = (p, value, t, turned) => `<text x="${n1(p[0])}" y="${n1(p[1])}" class="bd-text${t}" ${turned ? `text-anchor="middle" transform="rotate(-90 ${P(p)})"` : ''}>${value} mm</text>`;
        const head = (p, u) => line(add(add(p, u, -20), [u[1], -u[0]], 8), p, add(add(p, u, -20), [u[1], -u[0]], -8));
        const size = (p, to, t) => path(line(p, to) + head(to, unit(p, to)) + head(p, unit(to, p)), `bd-dim${t}`);
        const mark = (p, to) => (press ? circle(mix(p, to, press), 13, 'bd-mark') : '');
        let notes = path(line(add(HT, d, -150), add(add(F0, n, -44), d, 240)), 'bd-axis');
        if (travel) {
            const f0 = add(leg(wiper + 6), n, 92);
            const f1 = add(f0, d, -travel);
            notes += path(line(add(f0, n, -50), add(f0, n, 14)) + line(add(f1, n, -56), add(f1, n, 14)), 'bd-ext') + size(f0, f1, tone('fork')) + mark(f0, f1) + text(add(mix(f0, f1, 0.5), [28, 6]), travel, tone('fork'));
        }
        if (rear) {
            const x = A0[0] - Rr - 34;
            const top = [x, A0[1] - rear];
            notes += size([x, A0[1]], top, tone('rear')) + mark([x, A0[1]], top) + text([x - 24, A0[1] - rear / 2], rear, tone('rear'), true);
        }
        // the wheels before the hit, to see how far they went
        const ghosts = press ? (rear ? circle(A0, Rr, 'bd-ghost') : '') + (travel ? circle(F0, Rf, 'bd-ghost') : '') : '';

        return `<svg viewBox="-90 -40 ${W + 120} ${G + 80}" role="img" aria-label="${o.label}">
            ${path(`M40 ${G + 2}H${W - 40}`, 'bd-ground')}${ghosts}
            ${wheel(A, Rr, o.back, true)}${wheel(Fx, Rf, o.front, false)}
            ${path(hose, 'bd-hair')}
            <g class="bd-fork${tone('fork', 'rigid')}">${fork}</g>${pivot(Fx)}
            ${behind}${saddle}${main}${front}${m && m.joint === 'axle' ? circle(A, 24, 'bd-line bd-fill') : ''}${pivot(A)}
            ${drive}${cockpit}${notes}
        </svg>`;
    }

    window.mtbDraw = { draw, geometry, solve, LAYOUTS, len, nearest, mix, unit, add };
})();
