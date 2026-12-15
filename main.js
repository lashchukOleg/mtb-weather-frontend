const API_KEY = 'b0610d5161b497605e5952146cd9c3f0'

const weatherForm = document.getElementById('weather-form');
const cityInput = document.getElementById('city-input');
const weatherResults = document.getElementById('weather-results');
const tr = (key, vars) => (window.i18n ? window.i18n.t(key, vars) : key);
let lastWeather = null;


if (weatherForm) {
    weatherForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const city = cityInput.value.trim();
        if (!city) return;

        weatherResults.innerHTML = `<p>${tr('fc.loading')}</p>`;

        try {
            const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric&lang=${window.i18n ? window.i18n.lang : 'en'}`);
            
            if (!response.ok) {
                throw new Error(tr('fc.notFound'));
            }

            const data = await response.json();
            lastWeather = city;
            displayWeather(data);

        } catch (error) {
            const p = document.createElement('p');
            p.className = 'is-error';
            p.textContent = tr('fc.error', { msg: error.message });
            weatherResults.replaceChildren(p);
        }
    });

    // Weather descriptions come from OpenWeather in the chosen language: search again on switch.
    document.addEventListener('mtb:langchange', () => {
        if (lastWeather) {
            cityInput.value = lastWeather;
            weatherForm.requestSubmit();
        }
    });
}

function escapeText(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function displayWeather(data) {
    const { name, main, weather, wind } = data;
    const temp = Math.round(main.temp);
    const desc = weather[0].description;
    const icon = weather[0].icon;
    const windSpeed = (wind.speed * 3.6).toFixed(1); 

    
    let recommendation = "";
    if (temp > 10 && temp < 25 && wind.speed < 8) {
        recommendation = tr('fc.tipPerfect');
    } else if (temp <= 5) {
        recommendation = tr('fc.tipCold');
    } else if (wind.speed >= 8) {
        recommendation = tr('fc.tipWind');
    } else {
        recommendation = tr('fc.tipOk');
    }

    weatherResults.innerHTML = `
        <div class="weather-card">
            <h3>${escapeText(tr('fc.weatherIn', { city: name }))}</h3>
            <div class="weather-info">
                <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="${escapeText(tr('fc.iconAlt', { desc }))}">
                <div class="temp">${temp}°C</div>
                <div class="details">
                    <p><strong>${tr('fc.condition')}</strong> ${escapeText(desc)}</p>
                    <p><strong>${tr('fc.wind')}</strong> ${windSpeed} km/h</p>
                </div>
            </div>
            <div class="mtb-tip">
                <strong>${tr('fc.tipTitle')}</strong><br>
                ${recommendation}
            </div>
        </div>
    `;
}


