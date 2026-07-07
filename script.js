// ==========================================================================
// 1. Constants & Dictionaries
// ==========================================================================
const WEATHER_CODES = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    95: "Thunderstorm"
};

// ==========================================================================
// 2. DOM Initialization & Event Setup (Execution)
// ==========================================================================
const weatherForm = document.getElementById('weather-form');
const cityInput = document.getElementById('city-input');
const resultsContainer = document.getElementById('results');
const recentSearchesContainer = document.getElementById('recent-searches');

// Setup form submit handler immediately
weatherForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const cityName = cityInput.value.trim();

    if (!cityName) return;
    getWeatherData(cityName);
    console.log("still here");
    
});

// Load and render recent searches immediately on page script execution
renderRecentSearches();

// ==========================================================================
// 3. Helper Functions
// ==========================================================================
function getWeatherDescription(code) {
    return WEATHER_CODES[code] || `Weather conditions (Code ${code})`;
}

function getHistory() {
    const history = localStorage.getItem('weather_history');
    return history ? JSON.parse(history) : [];
}

// ==========================================================================
// 4. UI Rendering Functions
// ==========================================================================
function renderLoading() {
    resultsContainer.textContent = '';
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'status-msg';
    loadingDiv.textContent = 'Loading weather details...';
    resultsContainer.appendChild(loadingDiv);
}

function renderError(message) {
    resultsContainer.textContent = '';
    const errorDiv = document.createElement('div');
    errorDiv.className = 'status-msg error';
    errorDiv.textContent = message;
    resultsContainer.appendChild(errorDiv);
}

function createWeatherGridCell(labelString, valueString) {
    const cell = document.createElement('div');
    cell.className = 'grid-cell';

    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = labelString;

    const value = document.createElement('span');
    value.className = 'value';
    value.textContent = valueString;

    cell.appendChild(label);
    cell.appendChild(value);
    return cell;
}

function createCardHeader(city, country, description) {
    const cardHeader = document.createElement('div');
    cardHeader.className = 'card-header';

    const cityName = document.createElement('h2');
    cityName.textContent = `${city}, ${country}`;

    const conditionText = document.createElement('h3');
    conditionText.className = 'text-light';
    conditionText.textContent = description;

    cardHeader.appendChild(cityName);
    cardHeader.appendChild(conditionText);
    return cardHeader;
}

function createWeatherGrid(data) {
    const grid = document.createElement('div');
    grid.className = 'weather-grid';

    grid.appendChild(createWeatherGridCell('Temperature', `${data.temperature}°C`));
    grid.appendChild(createWeatherGridCell('Humidity', `${data.humidity}%`));
    grid.appendChild(createWeatherGridCell('Wind Speed', `${data.windSpeed} km/h`));

    return grid;
}

function renderWeather(data) {
    resultsContainer.textContent = '';

    const card = document.createElement('article');
    card.className = 'weather-card';

    const cardHeader = createCardHeader(data.city, data.country, data.description);
    const grid = createWeatherGrid(data);

    card.appendChild(cardHeader);
    card.appendChild(grid);
    resultsContainer.appendChild(card);
}

// ==========================================================================
// 5. Core Logic (API Fetch Operations)
// ==========================================================================
async function fetchCoordinates(city) {
    const geocodingUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=5&format=json`;
    const response = await fetch(geocodingUrl);
    if (!response.ok) {
        throw new Error("Network response error while fetching coordinates.");
    }
    const data = await response.json();
    if (!data.results || data.results.length === 0) {
        throw new Error(`City "${city}" not found.`);
    }
    const firstResult = data.results[0];
    console.log("after geo data");
    
    return {
        latitude: firstResult.latitude,
        longitude: firstResult.longitude,
        matchedCityName: firstResult.name,
        country: firstResult.country
    };
}

async function fetchForecast(latitude, longitude) {
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`;
    const response = await fetch(forecastUrl);
    if (!response.ok) {
        throw new Error("Network response error while fetching forecast.");
    }
    console.log("after forecast data");
    
    return await response.json();
}

async function getWeatherData(city) {
    console.log("before loading");
    
    renderLoading();

    try {
        const { latitude, longitude, matchedCityName, country } = await fetchCoordinates(city);
        console.log("coordinates fetched");
        
        const weatherData = await fetchForecast(latitude, longitude);
        console.log("forecast data fetched");
        
        const currentMetrics = {
            city: matchedCityName,
            country: country,
            temperature: weatherData.current.temperature_2m,
            humidity: weatherData.current.relative_humidity_2m,
            windSpeed: weatherData.current.wind_speed_10m,
            description: getWeatherDescription(weatherData.current.weather_code)
        };

        console.log("weather data fetched");
        
        renderWeather(currentMetrics);
        saveToHistory(matchedCityName);
    } catch (error) {
        renderError(error.message);
    }
}

// ==========================================================================
// 6. History Storage & Layout
// ==========================================================================
function saveToHistory(city) {
    let history = getHistory();
    history = history.filter(item => item.toLowerCase() !== city.toLowerCase());
    history.unshift(city);

    if (history.length > 5) {
        history = history.slice(0, 5);
    }

    localStorage.setItem('weather_history', JSON.stringify(history));
    renderRecentSearches();
}

function renderRecentSearches() {
    // Keep header clean
    const heading = recentSearchesContainer.querySelector('h2');
    recentSearchesContainer.textContent = '';
    if (heading) recentSearchesContainer.appendChild(heading);

    const history = getHistory();

    if (history.length === 0) {
        const placeholder = document.createElement('p');
        placeholder.className = 'text-light';
        placeholder.style.fontSize = '0.875rem';
        placeholder.textContent = 'No recent searches yet.';
        recentSearchesContainer.appendChild(placeholder);
        return;
    }

    // Create the wrapper wrapper element defined in our mobile-first CSS rules
    const btnContainer = document.createElement('div');
    btnContainer.className = 'history-btn-container';

    history.forEach(city => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'history-btn';
        btn.textContent = city;

        btn.addEventListener('click', () => {
            cityInput.value = city;
            getWeatherData(city);
        });

        btnContainer.appendChild(btn);
    });

    recentSearchesContainer.appendChild(btnContainer);
}