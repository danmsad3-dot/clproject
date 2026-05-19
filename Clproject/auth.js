/**
 * auth.js — Login / Register logic
 */

document.addEventListener('DOMContentLoaded', function () {
    KARDA.injectNavbar('');
    KARDA.Theme.init();
    KARDA.CartCounter.update();
    KARDA.NavAuth.update();

    // If already logged in, redirect home
    const session = KARDA.Storage.getSession();
    if (session && session.loggedIn) {
        window.location.href = '/index.html';
        return;
    }

    // Password visibility toggles
    $(document).on('click', '.toggle-pw', function () {
        const input = $(this).siblings('input[type="password"], input[type="text"]').first();
        const isHidden = input.attr('type') === 'password';
        input.attr('type', isHidden ? 'text' : 'password');
        $(this).find('i').toggleClass('fa-eye fa-eye-slash');
    });

    // Login form
    $('#loginForm').on('submit', function (e) {
        e.preventDefault();
        const form = this;
        form.classList.add('was-validated');

        const email    = $('#loginEmail').val().trim();
        const password = $('#loginPassword').val();
        const remember = $('#rememberMe').is(':checked');

        if (!form.checkValidity()) return;

        // Static prototype: accept any valid email + password >= 6 chars
        const session = {
            name:     email.split('@')[0],
            email:    email,
            phone:    '',
            loggedIn: true,
            remember: remember
        };

        KARDA.Storage.saveSession(session);
        KARDA.showToast('تم تسجيل الدخول بنجاح', 'success');

        setTimeout(() => {
            const redirect = new URLSearchParams(window.location.search).get('redirect');
            window.location.href = redirect || '/index.html';
        }, 700);
    });

    // Register form
    $('#registerForm').on('submit', function (e) {
        e.preventDefault();
        const form = this;
        form.classList.add('was-validated');

        const name     = $('#regName').val().trim();
        const phone    = $('#regPhone').val().trim();
        const email    = $('#regEmail').val().trim();
        const password = $('#regPassword').val();
        const confirm  = $('#regConfirm').val();

        // Password match check
        const confirmInput = document.getElementById('regConfirm');
        if (password !== confirm) {
            confirmInput.setCustomValidity('mismatch');
            document.getElementById('confirmError').textContent = 'كلمة المرور غير متطابقة';
        } else {
            confirmInput.setCustomValidity('');
        }

        if (!form.checkValidity()) return;

        const session = {
            name:     name,
            email:    email,
            phone:    phone,
            loggedIn: true,
            remember: false
        };

        KARDA.Storage.saveSession(session);
        KARDA.showToast(`مرحباً ${name}! تم إنشاء حسابك بنجاح`, 'success');

        setTimeout(() => {
            window.location.href = '/index.html';
        }, 700);
    });

    // Clear custom validity on confirm field when user types
    $('#regConfirm, #regPassword').on('input', function () {
        document.getElementById('regConfirm').setCustomValidity('');
    });
});
