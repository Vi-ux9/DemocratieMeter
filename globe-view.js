(function () {
  const globeHost = document.getElementById('worldGlobe');
  const countryField = document.getElementById('country');
  const searchField = document.getElementById('countrySearch');
  const countryList = document.getElementById('countrySelect');
  const selectedName = document.getElementById('selectedCountryName');
  const questionPanel = document.getElementById('questionPanel');
  const resultPanel = document.getElementById('results');

  if (!globeHost || !countryField || !searchField || !countryList) return;

  let globe = null;
  let allCountries = [];
  let chosenCountry = null;

  function countryName(feature) {
    const p = feature.properties || {};
    return p.ADMIN || p.name || p.NAME || p.NAME_EN || p.formal_en || '';
  }

  function renderCountryList(query = '') {
    const term = query.trim().toLocaleLowerCase();
    const matches = allCountries.filter(feature =>
      countryName(feature).toLocaleLowerCase().includes(term)
    );
    countryList.innerHTML = '';
    if (!matches.length) {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = 'Geen land gevonden';
      countryList.appendChild(option);
      return;
    }
    matches.forEach(feature => {
      const name = countryName(feature);
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      countryList.appendChild(option);
    });
    if (chosenCountry && matches.some(f => countryName(f) === chosenCountry)) {
      countryList.value = chosenCountry;
    }
  }

  function selectCountry(name) {
    if (!name) return;
    chosenCountry = name;
    countryField.value = name;
    selectedName.textContent = name;
    searchField.value = name;
    renderCountryList(name);
    countryList.value = name;

    if (globe) {
      globe.polygonCapColor(f => countryName(f) === name ? '#3f8790' : '#c9d9dd');
      globe.polygonAltitude(f => countryName(f) === name ? 0.075 : 0.012);
      globe.polygonStrokeColor(f => countryName(f) === name ? '#24535b' : '#a9bec4');
    }

    questionPanel.style.display = 'block';
    questionPanel.scrollIntoView({behavior:'smooth', block:'start'});
  }

  searchField.addEventListener('input', () => renderCountryList(searchField.value));
  countryList.addEventListener('change', () => {
    if (countryList.value) selectCountry(countryList.value);
  });

  // Reset the selected country together with the existing "Nieuwe test" button.
  const newTestButton = document.getElementById('newTest');
  if (newTestButton) {
    newTestButton.addEventListener('click', () => {
      chosenCountry = null;
      countryField.value = '';
      searchField.value = '';
      selectedName.textContent = 'Nog geen land gekozen';
      renderCountryList('');
      questionPanel.style.display = 'none';
      if (globe) {
        globe.polygonCapColor(() => '#c9d9dd');
        globe.polygonAltitude(() => 0.012);
      }
    });
  }

  // Also keep the list and question panel consistent when "Alles wissen" is used.
  const resetButton = document.getElementById('reset');
  if (resetButton) {
    resetButton.addEventListener('click', () => {
      setTimeout(() => {
        chosenCountry = null;
        countryField.value = '';
        searchField.value = '';
        selectedName.textContent = 'Nog geen land gekozen';
        renderCountryList('');
        questionPanel.style.display = 'none';
        if (globe) {
          globe.polygonCapColor(() => '#c9d9dd');
          globe.polygonAltitude(() => 0.012);
        }
      }, 0);
    });
  }

  if (typeof Globe === 'undefined' || typeof topojson === 'undefined') {
    globeHost.innerHTML = '<div class="globe-loading">De 3D-wereldbol kan niet worden geladen. Controleer je internetverbinding.</div>';
    return;
  }

  fetch('https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson')
    .then(response => {
      if (!response.ok) throw new Error('Landenbestand niet beschikbaar');
      return response.json();
    })
    .then(data => {
      allCountries = (data.features || [])
        .filter(feature => countryName(feature))
        .sort((a,b) => countryName(a).localeCompare(countryName(b), 'nl'));
      renderCountryList('');

      globeHost.innerHTML = '';
      globe = Globe()(globeHost)
        .width(globeHost.clientWidth)
        .height(globeHost.clientHeight)
        .backgroundColor('rgba(0,0,0,0)')
        .globeImageUrl('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
        .bumpImageUrl('https://unpkg.com/three-globe/example/img/earth-topology.png')
        .showAtmosphere(true)
        .atmosphereColor('#8ebdc3')
        .atmosphereAltitude(0.16)
        .polygonsData(allCountries)
        .polygonCapColor(() => '#c9d9dd')
        .polygonSideColor(() => '#a8bdc3')
        .polygonStrokeColor(() => '#9db2b9')
        .polygonAltitude(() => 0.012)
        .polygonLabel(feature => `<span style="font:12px Arial;color:#243b49">${countryName(feature)}</span>`)
        .onPolygonClick(feature => selectCountry(countryName(feature)))
        .onPolygonHover(feature => {
          globe.polygonAltitude(item => {
            if (chosenCountry && countryName(item) === chosenCountry) return 0.075;
            return feature && countryName(item) === countryName(feature) ? 0.04 : 0.012;
          });
        });

      globe.controls().autoRotate = true;
      globe.controls().autoRotateSpeed = 0.38;
      globe.controls().enableZoom = true;
      globe.controls().minDistance = 125;
      globe.controls().maxDistance = 420;
      globe.pointOfView({lat:18, lng:5, altitude:2.15});

      window.addEventListener('resize', () => {
        if (globe) globe.width(globeHost.clientWidth).height(globeHost.clientHeight);
      });
    })
    .catch(error => {
      console.error(error);
      globeHost.innerHTML = '<div class="globe-loading">De wereldbol kon niet worden geladen.<br>Je kunt de landenlijst nog gebruiken zodra de landen beschikbaar zijn.</div>';
    });
})();
