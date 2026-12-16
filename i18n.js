// Language switcher (English / Polish).
// Static text: add data-i18n="key" (text), data-i18n-html="key" (text with links),
// data-i18n-placeholder / data-i18n-aria-label / data-i18n-title (attributes).
// Dynamic text in scripts: window.i18n.t('key', { name: 'value' }).
(function () {
    const DICT = {
        en: {
            // Navigation and toolbar
            'nav.home': 'Home',
            'nav.forecast': 'Forecast',
            'nav.trails': 'Trails',
            'nav.contact': 'Contact',
            'nav.profile': 'Profile',
            'nav.login': 'Log in',
            'nav.menu': 'Toggle navigation menu',
            "nav.map": "Map",
            "nav.guide": "Guide",
            "title.map": "MTB Weather - Trail map and weather",
            "title.guide": "MTB Weather - Trail guide",
            "title.moved": "MTB Weather",
            "map.kicker": "MTB Weather",
            "map.title": "Find a trail. Check the weather.",
            "map.text": "Enter a town: you get the weather there for today and the next days, and public trails where mountain biking is allowed, on the map.",
            "map.try": "Try:",
            "map.cityWeather": "Weather in {city}",
            "map.cwLoading": "Loading the weather…",
            "map.cwNA": "The weather is not available right now.",
            "map.wind": "wind {wind} km/h",
            "map.rain48": "rain in the last 2 days: {precip} mm",
            "map.prob": "rain {prob}%",
            "map.guideLink": "What do S0–S5 and the colours mean? <a href=\"guide.html\">Read the trail guide →</a>",
            "guide.kicker": "Guide",
            "guide.title": "Trail guide",
            "guide.text": "Trail types, the difficulty scale used on the map, and what to check before you ride.",
            "guide.scaleTitle": "Difficulty scale",
            "guide.scaleText": "Trails in OpenStreetMap are rated with the MTB scale (S0–S6) or the IMBA scale. The map shows them in four colours:",
            "guide.easy": "Wide paths and forest roads, almost no obstacles, good grip.",
            "guide.medium": "Roots and small stones, gentle turns and short steeper parts.",
            "guide.hard": "Bigger roots and stones, steps, steep and tight turns.",
            "guide.expert": "Rock gardens, high steps, switchbacks and very steep parts. For experienced riders.",
            "guide.unknown": "No rating in OpenStreetMap. Check the trail on the spot.",
            "guide.dashed": "A dashed line on the map is a path where bikes are allowed, without a rating.",
            "guide.tipsTitle": "Before you ride",
            "guide.ctaBtn": "Open the map",
            "footer.profile": "My profile",
            "footer.feedback": "Feedback",
            "footer.feedbackText": "Found a bug or have an idea?",
            "footer.feedbackLink": "Write to us on GitHub",
            "footer.dataText": "Trails © <a href=\"https://www.openstreetmap.org/copyright\" target=\"_blank\" rel=\"noopener\">OpenStreetMap contributors</a>. Weather: <a href=\"https://open-meteo.com/\" target=\"_blank\" rel=\"noopener\">Open-Meteo</a>.",
            "moved.text": "This page has moved.",
            "moved.link": "Go to the new page",
            "pr.favEmpty": "No saved trails yet. <a href=\"index.html\">Find trails</a> and press \"Save to favorites\".",
            'lang.group': 'Language',
            'lang.en': 'English',
            'lang.pl': 'Polski',
            'a11y.contrast': 'Contrast',
            'a11y.contrastTitle': 'High contrast mode',
            'a11y.contrastAria': 'Toggle high contrast mode',
            'a11y.smaller': 'Decrease text size',
            'a11y.reset': 'Reset text size',
            'a11y.bigger': 'Increase text size',
            "set.title": "Settings",
            "set.language": "Language",
            "set.contrast": "High contrast",
            "set.textSize": "Text size",
            "acc.menu": "Account menu",
            "acc.signedIn": "Signed in as",
            "acc.profile": "My profile",
            "acc.favorites": "Favorite trails",
            "acc.logout": "Log out",
            "acc.loading": "Loading…",

            // Page titles
            'title.home': 'MTB Weather - Home',
            'title.forecast': 'MTB Weather - Weather Forecast',
            'title.trails': 'MTB Weather - Trails',
            'title.contact': 'MTB Weather - Contact',
            'title.auth': 'Login and Registration - MTB Weather',
            'title.profile': 'My Profile - MTB Weather',

            // Home
            'home.heroTitle': 'Check the weather, plan your route. Ride safely.',
            'home.heroText': 'Your essential tool for planning mountain biking adventures. Current weather forecast and recommended trails in one place.',
            'home.ctaForecast': 'Check Forecast',
            'home.ctaTrails': 'Discover Trails',
            'home.goalTitle': 'Our Goal: Your Safety and Comfort',
            'home.goalText': 'We created this service to help mountain bikers make informed decisions. Our goal is to provide accurate weather forecasts and trail recommendations, which helps you plan your routes and stay safe in the mountains.',
            "home.kicker": "Mountain bike weather & trails",
            "home.searchLabel": "City or town",
            "home.searchPh": "Where do you ride? E.g. Szklarska Poręba",
            "home.searchBtn": "Find trails",
            "home.featuresKicker": "How it works",
            "home.featuresTitle": "Everything for the next ride",
            "home.f1Title": "Weather check",
            "home.f1Text": "Current conditions for any town, with a tip whether it is a good day to ride.",
            "home.f2Title": "Trail map",
            "home.f2Text": "Public MTB trails near a town, by difficulty, with terrain and a 3-day forecast on the trail.",
            "home.f3Title": "Favorites",
            "home.f3Text": "Save the trails you like to your profile and come back to them in one click.",
            "home.more": "Open →",
            "fc.kicker": "Forecast",
            "tr.kicker": "Trails",
            "ct.kicker": "Contact",
            "footer.tagline": "Weather and trails for mountain bikers, in one place.",
            "footer.menu": "Menu",
            "footer.data": "Data",

            // Forecast
            'fc.title': 'Check the weather forecast for any location',
            'fc.text': 'Enter the name of a city or region to see current conditions and recommendations.',
            'fc.placeholder': 'E.g. Bielsko-Biała, Karpacz...',
            'fc.inputLabel': 'Enter city name',
            'fc.search': 'Search',
            'fc.loading': 'Checking the weather...',
            'fc.notFound': 'City not found. Please try again.',
            'fc.error': 'Error: {msg}',
            'fc.weatherIn': 'Weather in: {city}',
            'fc.condition': 'Condition:',
            'fc.wind': 'Wind:',
            'fc.iconAlt': 'Weather icon: {desc}',
            'fc.tipTitle': 'MTB Recommendation:',
            'fc.tipPerfect': 'Perfect conditions for a trip! Remember to stay hydrated.',
            'fc.tipCold': 'Cold! Wear thermal underwear and thicker gloves.',
            'fc.tipWind': 'Strong wind! Be careful on exposed ridges and jumps.',
            'fc.tipOk': 'Conditions are OK, but check the precipitation forecast before leaving.',

            // Contact
            'ct.title': 'Contact Us',
            'ct.text': "Do you have questions about trails or forecasts? Write to us, and we'll try to respond as soon as possible.",
            'ct.name': 'Name',
            'ct.namePh': 'Your name...',
            'ct.email': 'Email',
            'ct.emailPh': 'Your email address...',
            'ct.message': 'Message',
            'ct.messagePh': 'How can we help you?',
            'ct.send': 'Send Message',

            // Auth
            'auth.loginTitle': 'Log In',
            'auth.email': 'Email',
            'auth.password': 'Password',
            'auth.loginBtn': 'Log In',
            'auth.noAccount': "Don't have an account?",
            'auth.signUp': 'Sign Up',
            'auth.registerTitle': 'Registration',
            'auth.createBtn': 'Create Account',
            'auth.haveAccount': 'Already have an account?',
            'auth.success': 'Success! Logging in...',
            'auth.noToken': 'Error: the server did not return an access key.',
            'auth.failed': 'Login failed',
            'auth.offline': 'Cannot reach the server. Please try again in a minute.',

            // Profile
            'pr.title': 'My Profile',
            'pr.email': 'Email:',
            'pr.loading': 'Loading...',
            'pr.logout': 'Log Out',
            'pr.favTitle': 'My favorite trails',
            'pr.remove': 'Remove',
            'pr.removeAria': 'Remove {name} from favorites',

            // Trails page – static
            'tr.heroTitle': 'Discover MTB Trails Around the World',
            'tr.heroText': 'Find public mountain bike trails in mountains, forests and fields anywhere in the world. Check the weather on the trail and choose the ones that match your skill level.',
            'tr.typesTitle': 'Trail Types',
            'tr.enduro': 'Long trails with challenges at every step.',
            'tr.downhill': 'Fast descents for experienced cyclists.',
            'tr.xc': 'Recreational trails through forest areas.',
            'tr.bikepark': 'Professional tracks with prepared challenges.',
            'tr.finderTitle': 'Find MTB Trails Anywhere',
            'tr.finderText': 'Enter a city or town. We search public trails where mountain biking is allowed, using OpenStreetMap data.',
            'tr.city': 'City or town',
            'tr.cityPh': 'e.g. Szklarska Poręba, Moab, Whistler',
            'tr.radius': 'Search radius',
            'tr.show': 'Trails to show',
            'tr.modeOfficial': 'Marked MTB trails only',
            'tr.modeAll': '+ all paths where bikes are allowed',
            'tr.searchBtn': 'Search trails',
            'tr.difficulty': 'Difficulty',
            'tr.mapAria': 'Map with found trails',
            'tr.listTitle': 'Trails',
            'tr.note': 'Always follow local signs and rules: trail access can change. Trail data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, weather © <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>.',
            'tr.safetyTitle': 'Safety Tips',
            'tr.safety1': 'Always check the weather forecast before leaving',
            'tr.safety2': 'Wear full protective gear (helmet, gloves, goggles)',
            'tr.safety3': 'Choose trails that match your skill level',
            'tr.safety4': 'Riding with a friend is always safer',
            'tr.safety5': 'Take care of your bike maintenance before riding',
            'tr.bringTitle': 'What to Bring',
            'tr.bring1': 'Water and energy drinks',
            'tr.bring2': 'Map and GPS or offline smartphone',
            'tr.bring3': 'Set of tools (spoke wrench, pump, keys)',
            'tr.bring4': 'Bandage and first aid kit',
            'tr.bring5': 'Flashlight or headlamp (evening)',
            'tr.weatherTitle': 'Check the Weather',
            'tr.weather1': 'Rain can make trails dangerous',
            'tr.weather2': 'Strong wind makes riding difficult on open areas',
            'tr.weather3': 'Low temperature requires additional clothing',
            'tr.weather4': 'High humidity affects tire grip',
            'tr.weather5': 'Check the forecast before every ride!',
            'tr.ctaTitle': 'Ready for Adventure?',
            'tr.ctaText': 'Check the current weather forecast and plan the perfect day on the trail!',
            'tr.ctaBtn': 'Check Forecast',

            // Trails page – dynamic
            'lvl.easy': 'Easy',
            'lvl.medium': 'Medium',
            'lvl.hard': 'Hard',
            'lvl.expert': 'Expert',
            'lvl.unknown': 'Not rated',
            'kind.official': 'Official MTB route',
            'kind.mtb': 'MTB trail',
            'kind.path': 'Bike-allowed path',
            'kind.track': 'Bike-allowed forest/field track',
            'kind.bridleway': 'Bike-allowed bridleway',
            'kind.cycleway': 'Unpaved cycleway',
            'kind.other': 'Bike-allowed way',
            'tr.unnamed': 'Unnamed: {kind} #{n}',
            'tr.enterCity': 'Please enter a city name.',
            'tr.searching': 'Searching trails near "{city}"...',
            'tr.slow': 'Still searching... the server may be waking up, this can take up to a minute.',
            'tr.offline': 'Cannot reach the server. Check your internet connection and try again.',
            'tr.noneOfficial': 'No marked MTB trails found within {radius} km of {place}. Try a bigger radius or "all paths where bikes are allowed".',
            'tr.noneAll': 'No trails found within {radius} km of {place}. Try a bigger radius.',
            'tr.found': 'Found {total} trails within {radius} km of {place}.',
            'tr.foundMore': 'Found {total} trails within {radius} km of {place} (showing the best {count}).',
            'tr.noMatch': 'No trails match the selected difficulty.',
            'tr.inFav': 'In your favorites',
            'tr.close': 'Close trail details',
            "tr.backToList": "Back to the list",
            'tr.surface': 'Surface: {surface}',
            'tr.terrain': 'Terrain:',
            'tr.terrainLoading': 'checking elevation...',
            'tr.terrainNA': 'elevation data not available.',
            'tr.mountains': 'Mountains',
            'tr.hills': 'Hills',
            'tr.flat': 'Flat – fields / lowland',
            'tr.terrainInfo': '{terrain}. Elevation {min}–{max} m, about {climb} m of climbing.',
            'tr.weatherOn': 'Weather on the trail:',
            'tr.weatherLoading': 'loading...',
            'tr.weatherNA': 'weather not available right now.',
            'tr.weatherNow': 'now {temp}°C, {desc}, wind {wind} km/h. Rain/snow in the last 2 days: {precip} mm.',
            'tr.today': 'Today',
            'tr.dayLine': '{min}…{max}°C, {desc}, precipitation {prob}%',
            'tr.tip': 'MTB tip:',
            'tr.saveFav': '☆ Save to favorites',
            'tr.removeFav': '★ Remove from favorites',
            'tr.directions': 'Directions',
            'tr.viewOsm': 'View on OpenStreetMap',
            'tr.website': 'Website',
            'tr.loginToSave': 'Please <a href="auth.html">log in</a> to save favorite trails.',
            'tr.sessionExpired': 'Your session expired. Please <a href="auth.html">log in</a> again.',
            'tr.saved': 'Saved to your profile.',
            'tr.removed': 'Removed from favorites.',
            'tr.favError': 'Could not update favorites.',
            'adv.storm': 'Thunderstorm – stay off exposed trails.',
            'adv.snow': 'Snow or frost – expect ice and slippery roots, wear warm layers. Fat tyres help.',
            'adv.rain': 'Raining now – roots and rocks will be slippery, consider another day.',
            'adv.mud': 'Lots of rain recently – expect mud. Riding wet trails also damages them.',
            'adv.wind': 'Very strong wind – avoid ridges and open areas.',
            'adv.someMud': 'Some rain recently – trails may be muddy in places.',
            'adv.hot': 'Hot – take plenty of water and avoid midday.',
            'adv.good': 'Good conditions for a ride. Have fun!',

            // Errors returned by the server (by code)
            'err.CITY_REQUIRED': 'Enter a city name',
            'err.CITY_NOT_FOUND': 'City "{city}" not found',
            'err.GEOCODER_DOWN': 'City search is not available right now',
            'err.TRAILS_BUSY': 'The trail database is busy, please try again in a minute',
            'err.TRAILS_FAILED': 'Trail search failed, please try again later',
            'err.FIELDS_REQUIRED': 'Email and password are required',
            'err.PASSWORD_SHORT': 'Password must be at least 6 characters',
            'err.EMAIL_TAKEN': 'This email is already registered',
            'err.WRONG_CREDENTIALS': 'Wrong email or password',
            'err.SERVER': 'Server error, please try again'
        },

        pl: {
            'nav.home': 'Start',
            'nav.forecast': 'Prognoza',
            'nav.trails': 'Trasy',
            'nav.contact': 'Kontakt',
            'nav.profile': 'Profil',
            'nav.login': 'Zaloguj się',
            'nav.menu': 'Pokaż lub ukryj menu',
            "nav.map": "Mapa",
            "nav.guide": "Poradnik",
            "title.map": "MTB Weather - Mapa tras i pogoda",
            "title.guide": "MTB Weather - Poradnik",
            "title.moved": "MTB Weather",
            "map.kicker": "MTB Weather",
            "map.title": "Znajdź trasę. Sprawdź pogodę.",
            "map.text": "Wpisz miejscowość: zobaczysz pogodę na dziś i kolejne dni oraz publiczne trasy, na których można jeździć rowerem górskim, na mapie.",
            "map.try": "Spróbuj:",
            "map.cityWeather": "Pogoda: {city}",
            "map.cwLoading": "Ładowanie pogody…",
            "map.cwNA": "Pogoda jest teraz niedostępna.",
            "map.wind": "wiatr {wind} km/h",
            "map.rain48": "opady w ostatnich 2 dniach: {precip} mm",
            "map.prob": "opady {prob}%",
            "map.guideLink": "Co oznaczają S0–S5 i kolory? <a href=\"guide.html\">Przeczytaj poradnik →</a>",
            "guide.kicker": "Poradnik",
            "guide.title": "Poradnik o trasach",
            "guide.text": "Rodzaje tras, skala trudności używana na mapie i co sprawdzić przed jazdą.",
            "guide.scaleTitle": "Skala trudności",
            "guide.scaleText": "Trasy w OpenStreetMap są oceniane w skali MTB (S0–S6) lub IMBA. Mapa pokazuje je w czterech kolorach:",
            "guide.easy": "Szerokie ścieżki i drogi leśne, prawie bez przeszkód, dobra przyczepność.",
            "guide.medium": "Korzenie i drobne kamienie, łagodne zakręty i krótkie strome odcinki.",
            "guide.hard": "Większe korzenie i kamienie, stopnie, strome i ciasne zakręty.",
            "guide.expert": "Kamieniste odcinki, wysokie stopnie, serpentyny i bardzo strome fragmenty. Dla doświadczonych.",
            "guide.unknown": "Brak oceny w OpenStreetMap. Sprawdź trasę na miejscu.",
            "guide.dashed": "Linia przerywana na mapie to ścieżka, po której można jeździć rowerem, bez oceny trudności.",
            "guide.tipsTitle": "Przed jazdą",
            "guide.ctaBtn": "Otwórz mapę",
            "footer.profile": "Mój profil",
            "footer.feedback": "Kontakt",
            "footer.feedbackText": "Znalazłeś błąd albo masz pomysł?",
            "footer.feedbackLink": "Napisz do nas na GitHubie",
            "footer.dataText": "Trasy © <a href=\"https://www.openstreetmap.org/copyright\" target=\"_blank\" rel=\"noopener\">współtwórcy OpenStreetMap</a>. Pogoda: <a href=\"https://open-meteo.com/\" target=\"_blank\" rel=\"noopener\">Open-Meteo</a>.",
            "moved.text": "Ta strona została przeniesiona.",
            "moved.link": "Przejdź do nowej strony",
            "pr.favEmpty": "Nie masz jeszcze zapisanych tras. <a href=\"index.html\">Znajdź trasy</a> i kliknij „Zapisz w ulubionych”.",
            'lang.group': 'Język',
            'lang.en': 'English',
            'lang.pl': 'Polski',
            'a11y.contrast': 'Kontrast',
            'a11y.contrastTitle': 'Tryb wysokiego kontrastu',
            'a11y.contrastAria': 'Przełącz tryb wysokiego kontrastu',
            'a11y.smaller': 'Zmniejsz tekst',
            'a11y.reset': 'Domyślny rozmiar tekstu',
            'a11y.bigger': 'Powiększ tekst',
            "set.title": "Ustawienia",
            "set.language": "Język",
            "set.contrast": "Wysoki kontrast",
            "set.textSize": "Rozmiar tekstu",
            "acc.menu": "Menu konta",
            "acc.signedIn": "Zalogowano jako",
            "acc.profile": "Mój profil",
            "acc.favorites": "Ulubione trasy",
            "acc.logout": "Wyloguj się",
            "acc.loading": "Ładowanie…",

            'title.home': 'MTB Weather - Strona główna',
            'title.forecast': 'MTB Weather - Prognoza pogody',
            'title.trails': 'MTB Weather - Trasy',
            'title.contact': 'MTB Weather - Kontakt',
            'title.auth': 'Logowanie i rejestracja - MTB Weather',
            'title.profile': 'Mój profil - MTB Weather',

            'home.heroTitle': 'Sprawdź pogodę, zaplanuj trasę. Jedź bezpiecznie.',
            'home.heroText': 'Twoje podstawowe narzędzie do planowania wypraw na rowerze górskim. Aktualna prognoza pogody i polecane trasy w jednym miejscu.',
            'home.ctaForecast': 'Sprawdź prognozę',
            'home.ctaTrails': 'Odkryj trasy',
            'home.goalTitle': 'Nasz cel: Twoje bezpieczeństwo i komfort',
            'home.goalText': 'Stworzyliśmy ten serwis, aby pomóc rowerzystom górskim podejmować świadome decyzje. Naszym celem są dokładne prognozy pogody i rekomendacje tras, które pomagają planować wyjazdy i bezpiecznie jeździć w górach.',
            "home.kicker": "Pogoda i trasy MTB",
            "home.searchLabel": "Miasto lub miejscowość",
            "home.searchPh": "Gdzie jeździsz? Np. Szklarska Poręba",
            "home.searchBtn": "Szukaj tras",
            "home.featuresKicker": "Jak to działa",
            "home.featuresTitle": "Wszystko na następną jazdę",
            "home.f1Title": "Sprawdź pogodę",
            "home.f1Text": "Aktualne warunki w dowolnej miejscowości i podpowiedź, czy to dobry dzień na jazdę.",
            "home.f2Title": "Mapa tras",
            "home.f2Text": "Publiczne trasy MTB w okolicy, według trudności, z ukształtowaniem terenu i prognozą na 3 dni.",
            "home.f3Title": "Ulubione",
            "home.f3Text": "Zapisz trasy, które lubisz, w profilu i wracaj do nich jednym kliknięciem.",
            "home.more": "Otwórz →",
            "fc.kicker": "Prognoza",
            "tr.kicker": "Trasy",
            "ct.kicker": "Kontakt",
            "footer.tagline": "Pogoda i trasy dla rowerzystów górskich w jednym miejscu.",
            "footer.menu": "Menu",
            "footer.data": "Dane",

            'fc.title': 'Sprawdź prognozę pogody dla dowolnego miejsca',
            'fc.text': 'Wpisz nazwę miasta lub regionu, aby zobaczyć aktualne warunki i rekomendacje.',
            'fc.placeholder': 'Np. Bielsko-Biała, Karpacz...',
            'fc.inputLabel': 'Wpisz nazwę miasta',
            'fc.search': 'Szukaj',
            'fc.loading': 'Sprawdzanie pogody...',
            'fc.notFound': 'Nie znaleziono miasta. Spróbuj ponownie.',
            'fc.error': 'Błąd: {msg}',
            'fc.weatherIn': 'Pogoda: {city}',
            'fc.condition': 'Warunki:',
            'fc.wind': 'Wiatr:',
            'fc.iconAlt': 'Ikona pogody: {desc}',
            'fc.tipTitle': 'Rekomendacja MTB:',
            'fc.tipPerfect': 'Idealne warunki na wyjazd! Pamiętaj o nawodnieniu.',
            'fc.tipCold': 'Zimno! Załóż bieliznę termiczną i grubsze rękawiczki.',
            'fc.tipWind': 'Silny wiatr! Uważaj na odsłoniętych grzbietach i skokach.',
            'fc.tipOk': 'Warunki są w porządku, ale przed wyjazdem sprawdź prognozę opadów.',

            'ct.title': 'Kontakt',
            'ct.text': 'Masz pytania o trasy lub prognozy? Napisz do nas, a postaramy się odpowiedzieć jak najszybciej.',
            'ct.name': 'Imię',
            'ct.namePh': 'Twoje imię...',
            'ct.email': 'E-mail',
            'ct.emailPh': 'Twój adres e-mail...',
            'ct.message': 'Wiadomość',
            'ct.messagePh': 'Jak możemy pomóc?',
            'ct.send': 'Wyślij wiadomość',

            'auth.loginTitle': 'Logowanie',
            'auth.email': 'E-mail',
            'auth.password': 'Hasło',
            'auth.loginBtn': 'Zaloguj się',
            'auth.noAccount': 'Nie masz konta?',
            'auth.signUp': 'Zarejestruj się',
            'auth.registerTitle': 'Rejestracja',
            'auth.createBtn': 'Utwórz konto',
            'auth.haveAccount': 'Masz już konto?',
            'auth.success': 'Sukces! Logowanie...',
            'auth.noToken': 'Błąd: serwer nie zwrócił klucza dostępu.',
            'auth.failed': 'Logowanie nie powiodło się',
            'auth.offline': 'Brak połączenia z serwerem. Spróbuj ponownie za minutę.',

            'pr.title': 'Mój profil',
            'pr.email': 'E-mail:',
            'pr.loading': 'Ładowanie...',
            'pr.logout': 'Wyloguj się',
            'pr.favTitle': 'Moje ulubione trasy',
            'pr.remove': 'Usuń',
            'pr.removeAria': 'Usuń {name} z ulubionych',

            'tr.heroTitle': 'Odkryj trasy MTB na całym świecie',
            'tr.heroText': 'Znajdź publiczne trasy dla rowerów górskich w górach, lasach i na polach w dowolnym miejscu na świecie. Sprawdź pogodę na trasie i wybierz te, które pasują do Twoich umiejętności.',
            'tr.typesTitle': 'Rodzaje tras',
            'tr.enduro': 'Długie trasy z wyzwaniami na każdym kroku.',
            'tr.downhill': 'Szybkie zjazdy dla doświadczonych rowerzystów.',
            'tr.xc': 'Rekreacyjne trasy przez tereny leśne.',
            'tr.bikepark': 'Profesjonalne trasy z przygotowanymi przeszkodami.',
            'tr.finderTitle': 'Znajdź trasy MTB w dowolnym miejscu',
            'tr.finderText': 'Wpisz miasto lub miejscowość. Szukamy publicznych tras, na których jazda na rowerze górskim jest dozwolona, korzystając z danych OpenStreetMap.',
            'tr.city': 'Miasto lub miejscowość',
            'tr.cityPh': 'np. Szklarska Poręba, Moab, Whistler',
            'tr.radius': 'Promień wyszukiwania',
            'tr.show': 'Pokaż trasy',
            'tr.modeOfficial': 'Tylko oznakowane trasy MTB',
            'tr.modeAll': '+ wszystkie ścieżki, gdzie rowery są dozwolone',
            'tr.searchBtn': 'Szukaj tras',
            'tr.difficulty': 'Trudność',
            'tr.mapAria': 'Mapa ze znalezionymi trasami',
            'tr.listTitle': 'Trasy',
            'tr.note': 'Zawsze przestrzegaj lokalnych oznaczeń i zasad: dostęp do tras może się zmienić. Dane tras © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">współtwórcy OpenStreetMap</a>, pogoda © <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>.',
            'tr.safetyTitle': 'Zasady bezpieczeństwa',
            'tr.safety1': 'Zawsze sprawdzaj prognozę pogody przed wyjazdem',
            'tr.safety2': 'Zakładaj pełny sprzęt ochronny (kask, rękawiczki, gogle)',
            'tr.safety3': 'Wybieraj trasy dopasowane do swoich umiejętności',
            'tr.safety4': 'Jazda ze znajomym jest zawsze bezpieczniejsza',
            'tr.safety5': 'Przed jazdą zadbaj o stan techniczny roweru',
            'tr.bringTitle': 'Co zabrać',
            'tr.bring1': 'Wodę i napoje energetyczne',
            'tr.bring2': 'Mapę i GPS lub smartfon z mapami offline',
            'tr.bring3': 'Zestaw narzędzi (klucz do szprych, pompka, klucze)',
            'tr.bring4': 'Bandaż i apteczkę',
            'tr.bring5': 'Latarkę lub czołówkę (wieczorem)',
            'tr.weatherTitle': 'Sprawdź pogodę',
            'tr.weather1': 'Deszcz może sprawić, że trasy będą niebezpieczne',
            'tr.weather2': 'Silny wiatr utrudnia jazdę na otwartych terenach',
            'tr.weather3': 'Niska temperatura wymaga dodatkowej odzieży',
            'tr.weather4': 'Wysoka wilgotność wpływa na przyczepność opon',
            'tr.weather5': 'Sprawdzaj prognozę przed każdą jazdą!',
            'tr.ctaTitle': 'Gotowy na przygodę?',
            'tr.ctaText': 'Sprawdź aktualną prognozę pogody i zaplanuj idealny dzień na trasie!',
            'tr.ctaBtn': 'Sprawdź prognozę',

            'lvl.easy': 'Łatwa',
            'lvl.medium': 'Średnia',
            'lvl.hard': 'Trudna',
            'lvl.expert': 'Ekspercka',
            'lvl.unknown': 'Bez oceny',
            'kind.official': 'Oficjalna trasa MTB',
            'kind.mtb': 'Ścieżka MTB',
            'kind.path': 'Ścieżka z dozwolonym ruchem rowerów',
            'kind.track': 'Droga leśna/polna z dozwolonym ruchem rowerów',
            'kind.bridleway': 'Szlak konny z dozwolonym ruchem rowerów',
            'kind.cycleway': 'Nieutwardzona droga rowerowa',
            'kind.other': 'Droga z dozwolonym ruchem rowerów',
            'tr.unnamed': 'Bez nazwy: {kind} #{n}',
            'tr.enterCity': 'Wpisz nazwę miasta.',
            'tr.searching': 'Szukam tras w pobliżu „{city}”...',
            'tr.slow': 'Nadal szukam... serwer może się wybudzać, to może potrwać do minuty.',
            'tr.offline': 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.',
            'tr.noneOfficial': 'Nie znaleziono oznakowanych tras MTB w promieniu {radius} km od: {place}. Zwiększ promień lub wybierz „wszystkie ścieżki, gdzie rowery są dozwolone”.',
            'tr.noneAll': 'Nie znaleziono tras w promieniu {radius} km od: {place}. Zwiększ promień.',
            'tr.found': 'Znaleziono tras: {total} w promieniu {radius} km od: {place}.',
            'tr.foundMore': 'Znaleziono tras: {total} w promieniu {radius} km od: {place} (pokazano {count} najlepszych).',
            'tr.noMatch': 'Brak tras o wybranej trudności.',
            'tr.inFav': 'W ulubionych',
            'tr.close': 'Zamknij szczegóły trasy',
            "tr.backToList": "Wróć do listy",
            'tr.surface': 'Nawierzchnia: {surface}',
            'tr.terrain': 'Teren:',
            'tr.terrainLoading': 'sprawdzam wysokość...',
            'tr.terrainNA': 'brak danych o wysokości.',
            'tr.mountains': 'Góry',
            'tr.hills': 'Pagórki',
            'tr.flat': 'Płasko – pola / niziny',
            'tr.terrainInfo': '{terrain}. Wysokość {min}–{max} m n.p.m., około {climb} m podjazdów.',
            'tr.weatherOn': 'Pogoda na trasie:',
            'tr.weatherLoading': 'ładowanie...',
            'tr.weatherNA': 'pogoda jest teraz niedostępna.',
            'tr.weatherNow': 'teraz {temp}°C, {desc}, wiatr {wind} km/h. Opady w ostatnich 2 dniach: {precip} mm.',
            'tr.today': 'Dziś',
            'tr.dayLine': '{min}…{max}°C, {desc}, szansa opadów {prob}%',
            'tr.tip': 'Rada MTB:',
            'tr.saveFav': '☆ Zapisz w ulubionych',
            'tr.removeFav': '★ Usuń z ulubionych',
            'tr.directions': 'Dojazd',
            'tr.viewOsm': 'Zobacz w OpenStreetMap',
            'tr.website': 'Strona WWW',
            'tr.loginToSave': '<a href="auth.html">Zaloguj się</a>, aby zapisywać ulubione trasy.',
            'tr.sessionExpired': 'Sesja wygasła. <a href="auth.html">Zaloguj się</a> ponownie.',
            'tr.saved': 'Zapisano w Twoim profilu.',
            'tr.removed': 'Usunięto z ulubionych.',
            'tr.favError': 'Nie udało się zaktualizować ulubionych.',
            'adv.storm': 'Burza – unikaj odsłoniętych tras.',
            'adv.snow': 'Śnieg lub mróz – uważaj na lód i śliskie korzenie, ubierz się ciepło. Szerokie opony pomagają.',
            'adv.rain': 'Teraz pada – korzenie i kamienie będą śliskie, rozważ inny dzień.',
            'adv.mud': 'Dużo deszczu w ostatnich dniach – spodziewaj się błota. Jazda po mokrych trasach też je niszczy.',
            'adv.wind': 'Bardzo silny wiatr – unikaj grzbietów i otwartych terenów.',
            'adv.someMud': 'Niedawno padało – miejscami może być błotniście.',
            'adv.hot': 'Upał – weź dużo wody i unikaj jazdy w południe.',
            'adv.good': 'Dobre warunki do jazdy. Miłej zabawy!',

            'err.CITY_REQUIRED': 'Wpisz nazwę miasta',
            'err.CITY_NOT_FOUND': 'Nie znaleziono miasta „{city}”',
            'err.GEOCODER_DOWN': 'Wyszukiwanie miast jest teraz niedostępne',
            'err.TRAILS_BUSY': 'Baza tras jest przeciążona, spróbuj ponownie za minutę',
            'err.TRAILS_FAILED': 'Wyszukiwanie tras nie powiodło się, spróbuj później',
            'err.FIELDS_REQUIRED': 'Podaj e-mail i hasło',
            'err.PASSWORD_SHORT': 'Hasło musi mieć co najmniej 6 znaków',
            'err.EMAIL_TAKEN': 'Ten e-mail jest już zarejestrowany',
            'err.WRONG_CREDENTIALS': 'Nieprawidłowy e-mail lub hasło',
            'err.SERVER': 'Błąd serwera, spróbuj ponownie'
        }
    };

    // Weather codes (WMO) used by Open-Meteo
    const WEATHER = {
        en: {
            0: 'clear sky', 1: 'mainly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'fog', 48: 'fog',
            51: 'light drizzle', 53: 'drizzle', 55: 'heavy drizzle', 56: 'freezing drizzle', 57: 'freezing drizzle',
            61: 'light rain', 63: 'rain', 65: 'heavy rain', 66: 'freezing rain', 67: 'freezing rain',
            71: 'light snow', 73: 'snow', 75: 'heavy snow', 77: 'snow grains',
            80: 'rain showers', 81: 'rain showers', 82: 'violent rain showers', 85: 'snow showers', 86: 'snow showers',
            95: 'thunderstorm', 96: 'thunderstorm with hail', 99: 'thunderstorm with hail'
        },
        pl: {
            0: 'bezchmurnie', 1: 'przeważnie pogodnie', 2: 'częściowe zachmurzenie', 3: 'pochmurno', 45: 'mgła', 48: 'mgła',
            51: 'lekka mżawka', 53: 'mżawka', 55: 'gęsta mżawka', 56: 'marznąca mżawka', 57: 'marznąca mżawka',
            61: 'lekki deszcz', 63: 'deszcz', 65: 'ulewa', 66: 'marznący deszcz', 67: 'marznący deszcz',
            71: 'lekki śnieg', 73: 'śnieg', 75: 'intensywny śnieg', 77: 'ziarna śniegu',
            80: 'przelotny deszcz', 81: 'przelotny deszcz', 82: 'gwałtowne ulewy', 85: 'przelotny śnieg', 86: 'przelotny śnieg',
            95: 'burza', 96: 'burza z gradem', 99: 'burza z gradem'
        }
    };

    // Common OpenStreetMap surface values
    const SURFACE = {
        en: {
            asphalt: 'asphalt', paved: 'paved', concrete: 'concrete', paving_stones: 'paving stones', sett: 'cobblestone',
            unpaved: 'unpaved', compacted: 'compacted gravel', fine_gravel: 'fine gravel', gravel: 'gravel', pebblestone: 'pebbles',
            ground: 'ground', dirt: 'dirt', earth: 'earth', grass: 'grass', sand: 'sand', mud: 'mud', rock: 'rock',
            wood: 'wood', woodchips: 'woodchips', roots: 'roots', stone: 'stone'
        },
        pl: {
            asphalt: 'asfalt', paved: 'utwardzona', concrete: 'beton', paving_stones: 'kostka brukowa', sett: 'bruk',
            unpaved: 'nieutwardzona', compacted: 'ubity żwir', fine_gravel: 'drobny żwir', gravel: 'żwir', pebblestone: 'otoczaki',
            ground: 'grunt', dirt: 'ziemia', earth: 'ziemia', grass: 'trawa', sand: 'piasek', mud: 'błoto', rock: 'skała',
            wood: 'drewno', woodchips: 'zrębki', roots: 'korzenie', stone: 'kamień'
        }
    };

    const STORAGE_KEY = 'lang';
    const SUPPORTED = ['en', 'pl'];

    function detectLang() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (SUPPORTED.includes(saved)) return saved;
        return (navigator.language || '').toLowerCase().startsWith('pl') ? 'pl' : 'en';
    }

    let lang = detectLang();

    function t(key, vars) {
        let text = DICT[lang][key] ?? DICT.en[key] ?? key;
        if (vars) text = text.replace(/\{(\w+)\}/g, (m, name) => (vars[name] ?? m));
        return text;
    }

    function apply(root) {
        const scope = root || document;
        scope.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
        // Only for trusted dictionary text that contains links
        scope.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
        scope.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
        scope.querySelectorAll('[data-i18n-aria-label]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel)); });
        scope.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
        if (!root) {
            document.documentElement.lang = lang;
            const pageTitle = document.querySelector('title[data-i18n]');
            if (pageTitle) document.title = t(pageTitle.dataset.i18n);
        }
    }

    function updateSwitcher() {
        document.querySelectorAll('.lang-switch button').forEach(btn => {
            btn.setAttribute('aria-pressed', btn.dataset.lang === lang ? 'true' : 'false');
        });
    }

    function setLang(next) {
        if (!SUPPORTED.includes(next) || next === lang) return;
        lang = next;
        localStorage.setItem(STORAGE_KEY, lang);
        apply();
        updateSwitcher();
        document.dispatchEvent(new CustomEvent('mtb:langchange', { detail: { lang } }));
    }

    function addSwitcher() {
        if (document.querySelector('.lang-switch')) return;
        // The settings menu (a11y.js) has a slot for the buttons; fall back to the nav
        const slot = document.querySelector('.settings-lang');
        const navList = document.querySelector('.main-header nav ul');
        if (!slot && !navList) return;
        const li = slot || document.createElement('li');
        const group = document.createElement('div');
        group.className = 'lang-switch';
        group.setAttribute('role', 'group');
        group.dataset.i18nAriaLabel = 'lang.group';
        for (const code of SUPPORTED) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'a11y-btn';
            btn.dataset.lang = code;
            btn.lang = code;
            btn.textContent = code.toUpperCase();
            btn.dataset.i18nAriaLabel = `lang.${code}`;
            btn.addEventListener('click', () => setLang(code));
            group.appendChild(btn);
        }
        li.appendChild(group);
        if (!slot) navList.appendChild(li);
        apply(li);
        updateSwitcher();
    }

    window.i18n = {
        t,
        apply,
        setLang,
        get lang() { return lang; },
        locale: () => (lang === 'pl' ? 'pl-PL' : 'en-GB'),
        weather: code => WEATHER[lang][code] ?? WEATHER.en[code] ?? '',
        surface: value => SURFACE[lang][value] ?? String(value).replace(/_/g, ' '),
        // Translate an error from the backend: prefer its code, fall back to its message
        error: (data, fallbackKey, vars) => {
            if (data && data.code && DICT.en[`err.${data.code}`]) return t(`err.${data.code}`, vars);
            return (data && data.message) || t(fallbackKey || 'err.SERVER', vars);
        }
    };

    apply();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', addSwitcher);
    } else {
        addSwitcher();
    }
})();
