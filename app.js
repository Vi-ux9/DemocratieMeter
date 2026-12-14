
/* =========================================
   1. CATEGORIEEN, WEGINGEN EN VRAGEN
========================================= */

const categories = [
    {
        name: 'Eerlijke verkiezingen',
        weight: 20,
        questions: [
            'Kunnen burgers vrij stemmen bij verkiezingen zonder druk, bedreiging of intimidatie?',
            'Worden verkiezingen eerlijk georganiseerd en worden stemmen onafhankelijk en correct geteld?',
            'Kunnen verschillende politieke partijen zich vrij verkiesbaar stellen en campagne voeren?'
        ]
    },
    {
        name: 'Vrijheid van meningsuiting',
        weight: 20,
        questions: [
            'Kunnen burgers openlijk kritiek geven op de regering zonder daarvoor te worden gestraft?',
            'Kunnen journalisten en onafhankelijke media vrij berichten publiceren zonder politieke censuur?',
            'Kunnen burgers vreedzaam demonstreren tegen besluiten van de regering?'
        ]
    },
    {
        name: 'Mensenrechten',
        weight: 20,
        questions: [
            'Beschermt de overheid de fundamentele rechten en vrijheden van alle burgers?',
            'Worden burgers door de wet gelijk behandeld, ongeacht hun afkomst, geslacht of overtuiging?',
            'Worden minderheden beschermd tegen discriminatie en ongelijke behandeling?'
        ]
    },
    {
        name: 'Rechtsstaat',
        weight: 15,
        questions: [
            'Moeten alle mensen, ook politici en regeringsleiders, zich aan de wet houden?',
            'Kunnen rechters onafhankelijk beslissingen nemen zonder druk van de regering of politieke partijen?',
            'Heeft iedereen toegang tot een eerlijk proces en een onafhankelijke rechter?'
        ]
    },
    {
        name: 'Politieke vrijheid',
        weight: 15,
        questions: [
            'Kunnen burgers vrij lid worden van een politieke partij of zelf een politieke beweging oprichten?',
            'Kan het parlement de regering controleren en haar beleid kritisch onderzoeken?',
            'Kunnen politieke tegenstanders van de regering vrij hun mening geven en politiek actief zijn?'
        ]
    },
    {
        name: 'Gelijkheid en participatie',
        weight: 10,
        questions: [
            'Hebben alle volwassen burgers gelijke mogelijkheden om deel te nemen aan verkiezingen en de politiek?',
            'Kunnen burgers invloed uitoefenen op politieke besluiten, bijvoorbeeld via inspraak of maatschappelijke organisaties?',
            'Hebben vrouwen en mannen in de praktijk gelijke rechten en kansen om politiek actief te zijn?'
        ]
    }
];


/* =========================================
   2. ANTWOORDOPTIES
========================================= */

const labels = [
    ['0', 'Helemaal niet'],
    ['1', 'In beperkte mate'],
    ['2', 'Gedeeltelijk'],
    ['3', 'Grotendeels'],
    ['4', 'Volledig']
];


/* =========================================
   3. VRAGEN OPBOUWEN
========================================= */

const root = document.getElementById('questions');

let qIndex = 0;

categories.forEach((cat, ci) => {

    const section = document.createElement('section');
    section.className = 'category';

    section.innerHTML = `
        <div class="cathead">
            <h3>${ci + 1}. ${cat.name}</h3>
            <span class="weight">Gewicht: ${cat.weight}%</span>
        </div>
    `;

    cat.questions.forEach((q, qi) => {

        const id = `q${ci}_${qi}`;

        const block = document.createElement('div');
        block.className = 'question';

        block.innerHTML = `
            <div class="qtitle">${++qIndex}. ${q}</div>

            <div class="answers" role="radiogroup"
                 aria-label="Antwoorden voor vraag ${qIndex}">

                ${labels.map(([v, t]) => `
                    <div class="choice">
                        <input type="radio"
                               name="${id}"
                               id="${id}_${v}"
                               value="${v}">

                        <label for="${id}_${v}">
                            <strong>${v}</strong>${t}
                        </label>
                    </div>
                `).join('')}

            </div>
        `;

        section.appendChild(block);
    });

    root.appendChild(section);
});


/* =========================================
   4. VOORTGANG BIJHOUDEN
========================================= */

function answered() {
    return document.querySelectorAll(
        'input[type=radio]:checked'
    ).length;
}

function updateProgress() {

    const n = answered();
    const pct = Math.round(n / 18 * 100);

    document.getElementById('progressText').textContent =
        `${n} van 18 vragen beantwoord`;

    document.getElementById('progressPct').textContent =
        pct + '%';

    document.getElementById('progressBar').style.width =
        pct + '%';
}

document.addEventListener('change', e => {

    if (e.target.matches('input[type=radio]')) {
        updateProgress();
    }

});


/* =========================================
   5. EINDCLASSIFICATIE
========================================= */

function getBand(score) {

    if (score >= 80) {
        return [
            'Sterke democratie',
            'Het land scoort hoog op de onderzochte democratische kenmerken.'
        ];
    }

    if (score >= 60) {
        return [
            'Democratie met tekortkomingen',
            'Het land heeft democratische kenmerken, maar er zijn duidelijke verbeterpunten.'
        ];
    }

    if (score >= 40) {
        return [
            'Hybride systeem',
            'Democratische en autoritaire kenmerken komen naast elkaar voor.'
        ];
    }

    if (score >= 20) {
        return [
            'Autoritair systeem',
            'Er zijn grote beperkingen op belangrijke democratische kenmerken.'
        ];
    }

    return [
        'Sterk autoritair systeem',
        'De onderzochte democratische kenmerken zijn zeer beperkt aanwezig.'
    ];
}


/* =========================================
   6. UNIVERSELE VLOEIENDE SCROLLANIMATIE
========================================= */

let scrollAnimationFrame = null;

function smoothScrollToElement(element, duration = 2600) {

    if (!element) return;

    // Stop een vorige animatie
    if (scrollAnimationFrame !== null) {
        cancelAnimationFrame(scrollAnimationFrame);
        scrollAnimationFrame = null;
    }

    const startPosition = window.scrollY;

    const targetPosition = Math.max(
        0,
        startPosition +
        element.getBoundingClientRect().top -
        24
    );

    const distance = targetPosition - startPosition;

    let startTime = null;

    // Voorkomt conflicten met CSS smooth scrolling
    document.documentElement.style.scrollBehavior = 'auto';

    function animate(timestamp) {

        if (startTime === null) {
            startTime = timestamp;
        }

        const elapsed = timestamp - startTime;

        const progress = Math.min(elapsed / duration, 1);

        // Ease-in-out: langzaam starten en eindigen
        const eased = 0.5 - Math.cos(Math.PI * progress) / 2;

        window.scrollTo(
            0,
            startPosition + distance * eased
        );

        if (progress < 1) {

            scrollAnimationFrame =
                requestAnimationFrame(animate);

        } else {

            scrollAnimationFrame = null;

            document.documentElement.style.scrollBehavior = '';

        }
    }

    scrollAnimationFrame = requestAnimationFrame(animate);
}


/* =========================================
   7. RESULTATEN BEREKENEN EN TONEN
========================================= */

document.getElementById('showResults').addEventListener('click', () => {

    const country = document.getElementById('country').value.trim();
    const err = document.getElementById('error');

    // Controleer of alle vragen beantwoord zijn
    if (!country || answered() !== 18) {

        err.style.display = 'block';

        const first = document.querySelector(
            'input[type=radio]:not(:checked)'
        );

        if (!country) {
            document.getElementById('country').focus();
        } else if (first) {
            first.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        }

        return;
    }

    err.style.display = 'none';

    let total = 0;
    const scores = [];

    // Bereken de score per categorie
    categories.forEach((cat, ci) => {

        let sum = 0;

        cat.questions.forEach((q, qi) => {

            const answer = document.querySelector(
                `input[name="q${ci}_${qi}"]:checked`
            );

            sum += Number(answer.value);
        });

        const pct =
            sum / (cat.questions.length * 4) * 100;

        const weighted =
            pct / 100 * cat.weight;

        total += weighted;

        scores.push({
            name: cat.name,
            weight: cat.weight,
            weighted,
            pct
        });

    });

    // Eindscore
    const rounded = Math.round(total);

    const [band, desc] = getBand(rounded);

    // Vul het rapport in
    document.getElementById('reportCountryTitle').textContent =
        'Democratie in ' + country;

    document.getElementById('resultCountry').textContent =
        'Onderzocht land: ' + country;

    document.getElementById('totalScore').textContent =
        rounded;

    document.getElementById('classification').textContent =
        band;

    document.getElementById('conclusionText').textContent =
        `${country} behaalt ${rounded} van de 100 punten en valt in de categorie “${band}”. ${desc} Bekijk de scores per categorie om te zien waar het land relatief sterk of zwak scoort.`;

    // Toon de categorie-resultaten
    document.getElementById('categoryResults').innerHTML =
        scores.map(s => `
            <div class="resultcard">

                <div class="rhead">
                    <span>${s.name}</span>

                    <span class="rscore">
                        ${s.weighted.toFixed(1).replace('.', ',')} / ${s.weight}
                    </span>
                </div>

                <div class="bar">
                    <div style="width:${s.pct}%"></div>
                </div>

                <div class="rmeta">
                    ${Math.round(s.pct)}% van de punten in deze categorie
                    · Gewicht in totaalscore: ${s.weight}%
                </div>

            </div>
        `).join('');

    // Toon het rapport
    const report = document.getElementById('results');

    report.style.display = 'block';
    report.classList.remove('is-visible');

    // Wacht totdat de browser het rapport heeft weergegeven
    requestAnimationFrame(() => {

        requestAnimationFrame(() => {

            report.classList.add('is-visible');

            // Wacht op de volgende layout-update
            requestAnimationFrame(() => {

                smoothScrollToElement(report, 2600);

            });

        });

    });

});


/* =========================================
   8. ANTWOORDEN AANPASSEN
========================================= */

document.getElementById('editAnswers').addEventListener('click', () => {

    const report = document.getElementById('results');

    report.style.display = 'none';
    report.classList.remove('is-visible');

    smoothScrollToElement(
        document.getElementById('questionPanel'),
        1800
    );

});


/* =========================================
   9. NIEUWE TEST
========================================= */

document.getElementById('newTest').addEventListener('click', () => {

    document.querySelectorAll(
        'input[type=radio]'
    ).forEach(x => {
        x.checked = false;
    });

    document.getElementById('country').value = '';

    const report = document.getElementById('results');

    report.style.display = 'none';
    report.classList.remove('is-visible');

    updateProgress();

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });

});


/* =========================================
   10. ALLES WISSEN
========================================= */

document.getElementById('reset').addEventListener('click', () => {

    if (confirm('Wil je alle antwoorden en de landnaam wissen?')) {

        document.getElementById('newTest').click();

    }

});
