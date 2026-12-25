// Account menu in the header. Logged out: the "Log in" button stays.
// Logged in: a round button with the first letter of the email opens a menu
// with the email, My profile, Favorite trails (with a count), Requests (only for moderators) and Log out.
(function () {
    const API = window.MTB_API_BASE || 'https://mtb-weather-backend.onrender.com/api';
    const CACHE_KEY = 'mtb_account';
    const T = (key, vars) => (window.i18n ? window.i18n.t(key, vars) : key);

    const USER_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';

    // A token that has run out is dropped at once, before the pages show anything for a signed-in rider
    try {
        const { exp } = JSON.parse(atob(localStorage.getItem('token').split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (exp * 1000 < Date.now()) localStorage.removeItem('token');
    } catch (_) { /* no token, or one we cannot read: the server decides */ }

    function readCache(token) {
        try {
            const data = JSON.parse(sessionStorage.getItem(CACHE_KEY));
            return data && data.token === token ? data : null;
        } catch (_) {
            return null;
        }
    }

    function writeCache(token, email, favCount) {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ token, email, favCount }));
    }

    // The bikes stay in the account, so they do not have to stay in a browser that others may use.
    // Changes that could not be sent are kept: garage.js gives them only to the same rider.
    async function logout() {
        if (window.mtbGarage) await window.mtbGarage.finish();
        try {
            const g = JSON.parse(localStorage.getItem('mtb_garage'));
            if (g && g.owner && !g.removed.length && !g.unsentSettings && !g.bikes.some(b => b.unsent)) localStorage.removeItem('mtb_garage');
        } catch (_) { /* nothing saved */ }
        localStorage.removeItem('token');
        sessionStorage.removeItem(CACHE_KEY);
        window.location.href = 'index.html';
    }

    // garage.js waits for this: the account with its bikes, or null when it could not be read
    const tellGarage = user => document.dispatchEvent(new CustomEvent('mtb:account', { detail: user }));

    let profile = null; // the account as the server sent it, once it has arrived

    // Moderators see how many trails and reviews wait for them; the avatar gets a dot
    function setModeration(n) {
        const link = document.getElementById('acc-moderation');
        if (!link) return;
        link.hidden = false;
        const badge = link.querySelector('.badge');
        badge.textContent = n;
        badge.hidden = !n;
        document.querySelector('.avatar-btn').classList.toggle('has-news', n > 0);
    }

    // Set by build(): puts the "Log in" button back when the server does not accept the token any more
    let sessionEnded = () => localStorage.removeItem('token');

    function build(loginLi, token) {
        const li = document.createElement('li');
        li.className = 'nav-account';

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'icon-btn avatar-btn';
        button.innerHTML = USER_SVG;
        button.dataset.i18nAriaLabel = 'acc.menu';
        button.dataset.i18nTitle = 'acc.menu';
        if (/\/profile\.html$/.test(location.pathname)) button.classList.add('active');

        const panel = document.createElement('div');
        panel.className = 'dropdown account-panel';
        panel.id = 'account-panel';
        panel.innerHTML = `
            <div class="account-head">
                <span class="account-label" data-i18n="acc.signedIn">Signed in as</span>
                <span class="account-email" data-i18n="acc.loading">Loading…</span>
            </div>
            <a class="dropdown-item" href="profile.html" data-i18n="acc.profile">My profile</a>
            <a class="dropdown-item" href="profile.html#fav-title">
                <span data-i18n="acc.favorites">Favorite trails</span>
                <span class="badge" hidden>♥\uFE0E <span class="fav-count"></span></span>
            </a>
            <a class="dropdown-item" id="acc-moderation" href="profile.html#moderation" hidden>
                <span data-i18n="acc.moderation">Requests</span>
                <span class="badge" hidden></span>
            </a>
            <button type="button" class="dropdown-item danger" data-i18n="acc.logout">Log out</button>`;
        panel.querySelector('button.danger').addEventListener('click', logout);

        li.append(button, panel);
        loginLi.replaceWith(li);
        if (window.mtbHeader) window.mtbHeader.makeDropdown(button, panel);
        if (window.i18n) window.i18n.apply(li);

        const emailEl = panel.querySelector('.account-email');
        const badge = panel.querySelector('.badge');
        const countEl = panel.querySelector('.fav-count');

        function show(email, favCount) {
            emailEl.removeAttribute('data-i18n');
            emailEl.textContent = email;
            emailEl.title = email;
            const letter = (email || '?').trim().charAt(0).toUpperCase();
            button.textContent = letter;
            button.classList.add('has-letter');
            countEl.textContent = favCount;
            badge.hidden = !favCount;
        }

        const cached = readCache(token);
        if (cached) show(cached.email, cached.favCount);

        sessionEnded = () => {
            profile = null;
            localStorage.removeItem('token');
            sessionStorage.removeItem(CACHE_KEY);
            if (window.mtbHeader) window.mtbHeader.closeAllDropdowns();
            li.replaceWith(loginLi);
            setLoginLink(loginLi.querySelector('a.login'));
            tellGarage(null);
        };

        // Refresh in the background (the server may be waking up)
        fetch(`${API}/profile`, { headers: { Authorization: `Bearer ${token}` } })
            .then(res => {
                if (res.status === 401 || res.status === 403 || res.status === 404) {
                    // Token expired or user gone: back to the "Log in" button
                    sessionEnded();
                    return null;
                }
                if (res.ok) return res.json();
                tellGarage(null);
                return null;
            })
            .then(user => {
                if (!user) return;
                const favCount = Array.isArray(user.favorites) ? user.favorites.length : 0;
                writeCache(token, user.email, favCount);
                show(user.email, favCount);
                profile = user;
                if (user.moderation) setModeration(user.moderation.trails + user.moderation.reviews);
                tellGarage(user);
            })
            .catch(() => tellGarage(null)); // offline: keep what we have
    }

    function setLoginLink(link) {
        const page = location.pathname.split('/').pop() || 'index.html';
        if (page !== 'auth.html') link.href = 'auth.html?next=' + encodeURIComponent(page + location.search);
    }

    function init() {
        const navList = document.querySelector('.main-header nav ul');
        if (!navList) return;
        const loginLink = navList.querySelector('a.login');
        const token = localStorage.getItem('token');
        if (loginLink && !token) setLoginLink(loginLink);
        if (!loginLink || !token) return;
        build(loginLink.closest('li'), token);
    }

    // Other scripts can call this after saving or removing a favorite
    window.mtbAccount = {
        logout,
        sessionEnded: () => sessionEnded(),
        setModeration,
        get user() { return profile; },
        setFavCount(n) {
            const token = localStorage.getItem('token');
            const cached = token && readCache(token);
            if (cached) writeCache(token, cached.email, n);
            const countEl = document.querySelector('.account-panel .fav-count');
            const badge = document.querySelector('.account-panel .badge');
            if (countEl && badge) { countEl.textContent = n; badge.hidden = !n; }
        }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
