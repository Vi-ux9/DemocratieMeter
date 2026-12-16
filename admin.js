
/* =========================================
   1. ПОДКЛЮЧЕНИЕ К SUPABASE
========================================= */

// Адрес твоего проекта
const SUPABASE_URL = "https://pnqdfbrcikqgbiijnnxp.supabase.co";

// Публичный ключ проекта
const SUPABASE_KEY = "sb_publishable_298PvxEN0tAdlKtf8sLpaQ_bPegFIff";

// Создаём подключение
const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


/* =========================================
   2. ПОЛУЧАЕМ ЭЛЕМЕНТЫ HTML
========================================= */

const loginSection = document.getElementById("loginSection");
const adminSection = document.getElementById("adminSection");

const loginForm = document.getElementById("loginForm");
const loginButton = document.getElementById("loginButton");
const logoutButton = document.getElementById("logoutButton");

const loginMessage = document.getElementById("loginMessage");
const adminEmail = document.getElementById("adminEmail");


/* =========================================
   3. ПОКАЗЫВАЕМ СООБЩЕНИЕ
========================================= */

function showMessage(message) {
    loginMessage.textContent = message;
}


/* =========================================
   4. ПРОВЕРЯЕМ ПРАВА АДМИНИСТРАТОРА
========================================= */

async function checkAdmin() {

    // Сначала получаем текущую сессию
    const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError) {
        showMessage("Could not check your session.");
        return;
    }

    const user = sessionData.session?.user;

    // Если пользователь не вошёл
    if (!user) {
        loginSection.hidden = false;
        adminSection.hidden = true;
        return;
    }

    // Проверяем права через функцию Supabase
    const { data: isAdmin, error } =
        await supabaseClient.rpc("is_admin");

    // Если проверка не удалась
    if (error || isAdmin !== true) {

        await supabaseClient.auth.signOut();

        loginSection.hidden = false;
        adminSection.hidden = true;

        showMessage("Access denied. Administrator rights required.");

        return;
    }

    // Если пользователь является администратором
    loginSection.hidden = true;
    adminSection.hidden = false;

    adminEmail.textContent = user.email || "Administrator";
}


/* =========================================
   5. ВХОД В АККАУНТ
========================================= */

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    // Получаем данные формы
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    showMessage("");

    // Проверяем логин и пароль
    const { error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    loginButton.disabled = false;
    loginButton.textContent = "Sign in";

    // Если данные неправильные
    if (error) {
        showMessage("Login failed. Check your email and password.");
        return;
    }

    // Проверяем, есть ли административные права
    await checkAdmin();

});


/* =========================================
   6. ВЫХОД ИЗ АККАУНТА
========================================= */

logoutButton.addEventListener("click", async function() {

    await supabaseClient.auth.signOut();

    adminSection.hidden = true;
    loginSection.hidden = false;

    loginForm.reset();

    showMessage("You have logged out.");

});


/* =========================================
   7. ПРОВЕРКА ПРИ ОТКРЫТИИ СТРАНИЦЫ
========================================= */

// Если сессия уже существует,
// проверяем администратора автоматически.

checkAdmin();
