(function () {
  const globeHost = document.getElementById('worldGlobe');
  const countryField = document.getElementById('country');
  const searchField = document.getElementById('countrySearch');
  const countryOptions = document.getElementById('countryOptions');
  const dropdownToggle = document.getElementById('countryDropdownToggle');
  const countryValidation = document.getElementById('countryValidation');
  const selectedName = document.getElementById('selectedCountryName');
  const questionPanel = document.getElementById('questionPanel');

  if (!globeHost || !countryField || !searchField || !countryOptions) return;

  let globe = null;
  let allCountries = [];
  let chosenCountry = null;

  function getName(feature) {
    const p = feature && feature.properties ? feature.properties : {};
    return p.ADMIN || p.NAME_EN || p.NAME || p.name || p.admin || p.SOVEREIGNT || '';
  }

  function showGlobeMessage(message) {
    globeHost.innerHTML = '';
    const note = document.createElement('div');
    note.className = 'globe-loading';
    note.textContent = message;
    globeHost.appendChild(note);
  }

  // Build a compact, scrollable country menu instead of the browser's native datalist.
  function closeCountryDropdown() {
    countryOptions.classList.remove('open');
    dropdownToggle.setAttribute('aria-expanded', 'false');
    searchField.setAttribute('aria-expanded', 'false');
  }

  function openCountryDropdown() {
    countryOptions.classList.add('open');
    dropdownToggle.setAttribute('aria-expanded', 'true');
    searchField.setAttribute('aria-expanded', 'true');
  }

  function renderCountrySuggestions(filter = '') {
    const query = filter.trim().toLocaleLowerCase();
    countryOptions.innerHTML = '';
    const matches = allCountries.filter(feature => getName(feature).toLocaleLowerCase().includes(query));
    matches.forEach(feature => {
      const name = getName(feature);
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'country-option';
      option.textContent = name;
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', String(chosenCountry === name));
      option.addEventListener('click', () => selectCountry(name, feature));
      countryOptions.appendChild(option);
    });
    if (!matches.length && query) {
      const empty = document.createElement('div');
      empty.className = 'country-option';
      empty.textContent = 'Geen landen gevonden';
      empty.style.cursor = 'default';
      countryOptions.appendChild(empty);
    }
  }

  function editDistance(a, b) {
    const row = Array.from({length: b.length + 1}, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let previous = row[0];
      row[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const old = row[j];
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
        previous = old;
      }
    }
    return row[b.length];
  }

  function findSimilarCountry(typed) {
    const query = typed.toLocaleLowerCase().replace(/[^\p{L}]/gu, '');
    if (query.length < 3) return null;
    let best = null;
    let bestDistance = Infinity;
    allCountries.forEach(feature => {
      const name = getName(feature);
      const candidate = name.toLocaleLowerCase().replace(/[^\p{L}]/gu, '');
      const distance = editDistance(query, candidate);
      const limit = query.length <= 5 ? 1 : query.length <= 9 ? 2 : 3;
      if (distance < bestDistance && distance <= limit) {
        best = feature;
        bestDistance = distance;
      }
    });
    return best;
  }

  function validateCountryInput() {
    const typed = searchField.value.trim();
    if (!typed) {
      countryValidation.classList.remove('visible');
      countryValidation.textContent = '';
      return false;
    }
    const match = allCountries.find(feature => getName(feature).toLocaleLowerCase() === typed.toLocaleLowerCase());
    if (match) {
      selectCountry(getName(match), match);
      return true;
    }
    const similar = findSimilarCountry(typed);
    countryValidation.innerHTML = '';
    const message = document.createElement('span');
    if (similar) {
      message.textContent = 'Dit land is niet gevonden. Bedoelde je ' + getName(similar) + '? ';
      countryValidation.appendChild(message);
      const suggestion = document.createElement('button');
      suggestion.type = 'button';
      suggestion.textContent = 'Ja, selecteer ' + getName(similar);
      suggestion.addEventListener('click', () => selectCountry(getName(similar), similar));
      countryValidation.appendChild(suggestion);
    } else {
      message.textContent = 'Dit land bestaat niet in de landenlijst. Controleer de spelling en probeer opnieuw.';
      countryValidation.appendChild(message);
    }
    countryValidation.classList.add('visible');
    return false;
  }

  function getFeatureCenter(feature) {
    const coords = [];
    function collect(value) {
      if (!Array.isArray(value)) return;
      if (typeof value[0] === 'number' && typeof value[1] === 'number') {
        coords.push(value);
      } else {
        value.forEach(collect);
      }
    }
    if (feature.geometry) collect(feature.geometry.coordinates);
    if (!coords.length) return {lat: 0, lng: 0};
    // Circular longitude average handles countries near the 180-degree meridian.
    let sin = 0, cos = 0, lat = 0;
    const step = Math.max(1, Math.floor(coords.length / 500));
    coords.filter((_, index) => index % step === 0).forEach(([lng, latitude]) => {
      const radians = lng * Math.PI / 180;
      sin += Math.sin(radians);
      cos += Math.cos(radians);
      lat += latitude;
    });
    const count = Math.ceil(coords.length / step);
    return {lat: lat / count, lng: Math.atan2(sin, cos) * 180 / Math.PI};
  }

  dropdownToggle.addEventListener('click', () => {
    if (countryOptions.classList.contains('open')) closeCountryDropdown();
    else {
      renderCountrySuggestions();
      openCountryDropdown();
    }
  });
  searchField.addEventListener('focus', () => {
    renderCountrySuggestions(searchField.value);
    openCountryDropdown();
  });
  searchField.addEventListener('input', () => {
    renderCountrySuggestions(searchField.value);
    openCountryDropdown();
    countryValidation.classList.remove('visible');
  });
  searchField.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      validateCountryInput();
    } else if (event.key === 'Escape') {
      closeCountryDropdown();
    }
  });
  searchField.addEventListener('change', validateCountryInput);
  document.addEventListener('click', event => {
    if (!event.target.closest('.country-search-wrap')) closeCountryDropdown();
  });

  // Show the questionnaire gradually and move down the page at a calm pace.
  let revealFrame = null;
  let revealTimer = null;
  function revealQuestionsSmoothly() {
    if (questionPanel.style.display !== 'block') {
      questionPanel.style.display = 'block';
      questionPanel.classList.remove('is-visible');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        questionPanel.classList.add('is-visible');
      }));
    } else {
      questionPanel.classList.add('is-visible');
    }

    if (revealFrame) cancelAnimationFrame(revealFrame);
    if (revealTimer) clearTimeout(revealTimer);
    revealTimer = window.setTimeout(() => {
      const start = window.scrollY;
      const target = Math.max(0, start + questionPanel.getBoundingClientRect().top - 24);
      const distance = target - start;
      const duration = 2600;
      let startedAt = null;

      // Animate the page position ourselves so no second scroll animation conflicts.
      document.documentElement.style.scrollBehavior = 'auto';
      function animateScroll(timestamp) {
        if (startedAt === null) startedAt = timestamp;
        const progress = Math.min((timestamp - startedAt) / duration, 1);
        const eased = progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        window.scrollTo(0, start + distance * eased);
        if (progress < 1) {
          revealFrame = requestAnimationFrame(animateScroll);
        } else {
          revealFrame = null;
          document.documentElement.style.scrollBehavior = '';
        }
      }
      revealFrame = requestAnimationFrame(animateScroll);
    }, 180);
  }

  function selectCountry(name, feature = null) {
    if (!name) return;
    chosenCountry = name;
    countryField.value = name;
    selectedName.textContent = name;
    searchField.value = name;
    countryValidation.classList.remove('visible');
    closeCountryDropdown();
    renderCountrySuggestions();

    if (globe) {
      globe.polygonCapColor(feature => getName(feature) === name ? '#3f8790' : '#c9d9dd');
      globe.polygonAltitude(feature => getName(feature) === name ? 0.075 : 0.012);
      globe.polygonStrokeColor(item => getName(item) === name ? '#24535b' : '#a9bec4');
      const selectedFeature = feature || allCountries.find(item => getName(item) === name);
      if (selectedFeature) {
        const center = getFeatureCenter(selectedFeature);
        globe.pointOfView({lat: center.lat, lng: center.lng, altitude: 2.15}, 1500);
      }
    }

    revealQuestionsSmoothly();
  }

  function resetCountryChoice() {
    chosenCountry = null;
    countryField.value = '';
    searchField.value = '';
    countryValidation.classList.remove('visible');
    closeCountryDropdown();
    selectedName.textContent = 'Nog geen land gekozen';
    questionPanel.classList.remove('is-visible');
    questionPanel.style.display = 'none';
    if (revealFrame) cancelAnimationFrame(revealFrame);
    if (revealTimer) clearTimeout(revealTimer);
    revealFrame = null;
    revealTimer = null;
    document.documentElement.style.scrollBehavior = '';
    if (globe) {
      globe.polygonCapColor(() => '#c9d9dd');
      globe.polygonAltitude(() => 0.012);
      globe.polygonStrokeColor(() => '#9db2b9');
    }
  }

  const newTestButton = document.getElementById('newTest');
  if (newTestButton) newTestButton.addEventListener('click', resetCountryChoice);

  const resetButton = document.getElementById('reset');
  if (resetButton) resetButton.addEventListener('click', () => setTimeout(resetCountryChoice, 0));

  function loadScript(url) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.onload = resolve;
      script.onerror = () => reject(new Error('Script kon niet worden geladen: ' + url));
      document.head.appendChild(script);
    });
  }

  async function loadGlobeLibrary() {
    if (typeof window.Globe === 'function') return true;
    const sources = [
      'https://cdn.jsdelivr.net/npm/globe.gl@2.45.0',
      'https://unpkg.com/globe.gl@2.45.0'
    ];
    for (const url of sources) {
      try {
        await loadScript(url);
        if (typeof window.Globe === 'function') return true;
      } catch (error) {
        console.warn(error);
      }
    }
    return false;
  }

  async function loadCountryData() {
    const sources = [
      'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson',
      'https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/ne_110m_admin_0_countries.geojson',
      'https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson'
    ];

    let lastError;
    for (const url of sources) {
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = await response.json();
        const features = (data.features || []).filter(feature => getName(feature));
        if (features.length > 100) return features;
        throw new Error('Het landenbestand bevat te weinig landen.');
      } catch (error) {
        lastError = error;
        console.warn('Landenbron mislukt:', url, error);
      }
    }
    throw lastError || new Error('Landen konden niet worden geladen.');
  }

  function createGlobe() {
    if (typeof window.Globe !== 'function') {
      showGlobeMessage('De 3D-wereldbol kon niet worden geladen. Gebruik de zoekbalk hierboven.');
      return;
    }

    try {
      globeHost.innerHTML = '';
      globe = window.Globe()(globeHost)
        .width(globeHost.clientWidth || 600)
        .height(globeHost.clientHeight || 360)
        .backgroundColor('rgba(0,0,0,0)')
        .globeImageUrl('https://cdn.jsdelivr.net/npm/three-globe@2.41.0/example/img/earth-blue-marble.jpg')
        .showAtmosphere(true)
        .atmosphereColor('#8ebdc3')
        .atmosphereAltitude(0.16)
        .polygonsData(allCountries)
        .polygonCapColor(() => '#c9d9dd')
        .polygonSideColor(() => '#a8bdc3')
        .polygonStrokeColor(() => '#9db2b9')
        .polygonAltitude(() => 0.012)
        .polygonLabel(feature => '<span style="font:12px Arial;color:#243b49">' + getName(feature) + '</span>')
        .onPolygonClick(feature => selectCountry(getName(feature), feature))
        .onPolygonHover(feature => {
          if (!globe) return;
          globe.polygonAltitude(item => {
            if (chosenCountry && getName(item) === chosenCountry) return 0.075;
            return feature && getName(item) === getName(feature) ? 0.04 : 0.012;
          });
        });

      const controls = globe.controls();
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.35;
      controls.enableZoom = true;
      controls.minDistance = 125;
      controls.maxDistance = 420;
      globe.pointOfView({ lat: 18, lng: 5, altitude: 2.15 });

      window.addEventListener('resize', () => {
        if (globe) globe.width(globeHost.clientWidth || 600).height(globeHost.clientHeight || 360);
      });
    } catch (error) {
      console.error('Fout bij het opbouwen van de wereldbol:', error);
      showGlobeMessage('De wereldbol kon niet worden weergegeven. Je kunt wel een land zoeken via de zoekbalk.');
    }
  }

  // Data and 3D library load independently, so one failure does not block the other.
  Promise.allSettled([loadCountryData(), loadGlobeLibrary()]).then(results => {
    const dataResult = results[0];
    const libraryResult = results[1];

    if (dataResult.status === 'fulfilled') {
      allCountries = dataResult.value.sort((a, b) => getName(a).localeCompare(getName(b), 'nl'));
      renderCountrySuggestions();
      if (libraryResult.status === 'fulfilled' && libraryResult.value) {
        createGlobe();
      } else {
        showGlobeMessage('De zoekfunctie is klaar. De 3D-wereldbol is tijdelijk niet beschikbaar.');
      }
    } else {
      console.error('Landen konden niet worden geladen:', dataResult.reason);
      countryOptions.innerHTML = '';
      searchField.placeholder = 'Landen konden niet worden geladen';
      showGlobeMessage('Landen konden niet worden geladen. Controleer je internetverbinding en laad de pagina opnieuw.');
    }
  });
})();
