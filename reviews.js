// Riders' reviews in the trail card on the map page: average, my review, what others say.
// window.mtbReviews.mount(box, trail, { city, loginUrl, onRating })
(function () {
    const API = window.MTB_API_BASE;
    const T = (key, vars) => window.i18n.t(key, vars);
    const token = () => localStorage.getItem('token');
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const MAX_TEXT = 500;
    const drafts = new Map(); // trail id -> { stars, text } not saved yet (kept when the language changes)

    const average = rating => rating.avg.toLocaleString(window.i18n.locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    // "★ 4,6 (12)" for the list, with words for screen readers
    function badge(rating) {
        if (!rating) return '';
        const words = T('rv.average', { avg: average(rating), n: rating.count });
        return `<span class="rating" title="${escapeHtml(words)}"><span aria-hidden="true">★ ${average(rating)} (${rating.count})</span><span class="visually-hidden">${escapeHtml(words)}</span></span>`;
    }
    const starsHtml = n => `<span class="rv-given" role="img" aria-label="${escapeHtml(T('rv.of5', { n }))}">${'★'.repeat(n)}<span class="rv-off">${'★'.repeat(5 - n)}</span></span>`;
    const dateText = iso => new Date(iso).toLocaleDateString(window.i18n.locale(), { day: 'numeric', month: 'short', year: 'numeric' });
    const textHtml = text => (text ? `<p class="rv-text">${escapeHtml(text)}</p>` : '');

    async function call(path, method, body) {
        const headers = token() ? { Authorization: `Bearer ${token()}` } : {};
        if (body) headers['Content-Type'] = 'application/json';
        const res = await fetch(`${API}${path}`, { method, headers, body: body && JSON.stringify(body) });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401 && token()) {
            window.mtbAccount.sessionEnded();
            throw Object.assign(new Error('signed out'), { signedOut: true });
        }
        if (!res.ok) throw new Error(window.i18n.error(data, 'rv.error'));
        return data;
    }

    function mount(box, trail, { city, loginUrl, onRating }) {
        const ids = [trail.id, ...(trail.parts || [])].filter((id, i, all) => all.indexOf(id) === i).slice(0, 60);
        let data = null;
        let editing = drafts.has(trail.id);

        const say = (text, isError) => {
            const el = box.querySelector('.rv-msg');
            if (!el) return;
            el.textContent = text;
            el.classList.toggle('bs-error', !!isError);
        };
        const failed = e => {
            if (e.signedOut) { render(); say(T('rv.expired'), true); } else say(e instanceof TypeError ? T('tr.offline') : e.message, true);
        };

        async function load() {
            try {
                data = await call(`/reviews?trail=${ids.join(',')}`, 'GET');
            } catch (e) {
                if (e.signedOut) return load(); // read it again as a guest
                if (box.isConnected) box.innerHTML = `<h4>${escapeHtml(T('rv.title'))}</h4><p class="rv-none">${escapeHtml(T('rv.loadFailed'))}</p>`;
                return;
            }
            if (!box.isConnected) return;
            render();
            onRating(data.count ? { avg: data.avg, count: data.count } : null);
        }

        function formHtml() {
            const draft = drafts.get(trail.id) || data.mine || { stars: 0, text: '' };
            const user = window.mtbAccount.user;
            return `<form class="rv-form" novalidate>
                <fieldset class="rv-stars"><legend>${escapeHtml(T('rv.yourRating'))}</legend>
                    ${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="rv-stars" value="${n}"${draft.stars === n ? ' checked' : ''}><span aria-hidden="true">★</span><span class="visually-hidden">${escapeHtml(T('rv.of5', { n }))}</span></label>`).join('')}
                </fieldset>
                <label class="rv-label" for="rv-text">${escapeHtml(T('rv.text'))}</label>
                <textarea id="rv-text" rows="3" maxlength="${MAX_TEXT}" placeholder="${escapeHtml(T('rv.textPh'))}">${escapeHtml(draft.text)}</textarea>
                <p class="rv-sign">${user && user.nick ? escapeHtml(T('rv.sign', { nick: user.nick })) : T('rv.signNone')}</p>
                <div class="rv-actions">
                    <button type="submit" class="btn btn-small">${escapeHtml(T('rv.save'))}</button>
                    ${data.mine ? `<button type="button" class="tf-link" data-act="cancel">${escapeHtml(T('rv.cancel'))}</button>` : ''}
                </div>
            </form>`;
        }

        function mineHtml() {
            if (!token()) return `<p class="rv-login"><a href="${escapeHtml(loginUrl())}">${escapeHtml(T('rv.login'))}</a></p>`;
            if (data.mine && !editing) {
                return `<div class="rv-item rv-mine"><p class="rv-head"><strong>${escapeHtml(T('rv.mine'))}</strong> ${starsHtml(data.mine.stars)}</p>
                    ${textHtml(data.mine.text)}
                    <p class="rv-actions"><button type="button" class="tf-link" data-act="edit">${escapeHtml(T('rv.edit'))}</button>
                    <button type="button" class="tf-link" data-act="remove">${escapeHtml(T('rv.remove'))}</button></p></div>`;
            }
            return data.canReview ? formHtml() : `<p class="rv-none">${escapeHtml(T('err.OWN_TRAIL'))}</p>`;
        }

        const paintStars = () => {
            const picked = Number(box.querySelector('.rv-stars input:checked')?.value || 0);
            box.querySelectorAll('.rv-stars label').forEach((label, i) => label.classList.toggle('is-on', i < picked));
        };

        function render() {
            box.innerHTML = `<h4>${escapeHtml(T('rv.title'))}</h4>
                <p class="rv-sum">${data.count ? `<strong>★ ${average(data)}</strong> ${escapeHtml(T('rv.votes', { n: data.count }))}` : escapeHtml(T('rv.none'))}</p>
                ${mineHtml()}
                <p class="rv-msg" role="status" aria-live="polite"></p>
                <ul class="rv-list">${data.reviews.map(r => `
                    <li class="rv-item">
                        <p class="rv-head"><strong>${escapeHtml(r.nick || T('rv.rider'))}</strong> ${starsHtml(r.stars)} <span class="rv-date">${escapeHtml(dateText(r.date))}</span></p>
                        ${textHtml(r.text)}
                        ${r.text && token() ? `<p class="rv-actions">${r.reported ? `<span class="rv-date">${escapeHtml(T('rv.reported'))}</span>`
        : `<button type="button" class="tf-link rv-report" data-act="report" data-id="${escapeHtml(r.id)}">${escapeHtml(T('rv.report'))}</button>`}</p>` : ''}
                    </li>`).join('')}</ul>`;
            paintStars();
        }

        box.oninput = e => {
            if (!e.target.closest('.rv-form')) return;
            paintStars();
            drafts.set(trail.id, { stars: Number(box.querySelector('.rv-stars input:checked')?.value || 0), text: box.querySelector('#rv-text').value });
        };

        box.onsubmit = async e => {
            e.preventDefault();
            const draft = drafts.get(trail.id) || data.mine || { stars: 0, text: '' };
            if (!draft.stars) {
                say(T('rv.pickStars'), true);
                box.querySelector('.rv-stars input').focus();
                return;
            }
            const button = box.querySelector('.rv-form .btn');
            button.disabled = true;
            try {
                await call(`/reviews/${data.mine ? data.mine.trail : trail.id}`, 'PUT', { ...draft, name: trail.name, city });
                drafts.delete(trail.id);
                editing = false;
                await load();
                say(T('rv.saved'));
            } catch (err) {
                button.disabled = false;
                failed(err);
            }
        };

        box.onclick = async e => {
            const button = e.target.closest('button[data-act]');
            if (!button) return;
            const act = button.dataset.act;
            if (act === 'edit' || act === 'cancel') {
                editing = act === 'edit';
                drafts.delete(trail.id);
                render();
                box.querySelector(editing ? '#rv-text' : '[data-act="edit"]').focus();
                return;
            }
            if (act === 'remove' && !window.confirm(T('rv.removeAsk'))) return;
            button.disabled = true;
            try {
                if (act === 'remove') await call(`/reviews/${data.mine.trail}`, 'DELETE');
                else await call(`/reviews/${button.dataset.id}/report`, 'POST');
                await load();
                say(T(act === 'remove' ? 'rv.removed' : 'rv.reportSent'));
            } catch (err) {
                button.disabled = false;
                failed(err);
            }
        };

        box.innerHTML = `<h4>${escapeHtml(T('rv.title'))}</h4><p class="rv-none">${escapeHtml(T('pr.loading'))}</p>`;
        load();
    }

    window.mtbReviews = { mount, badge, starsHtml };
})();
