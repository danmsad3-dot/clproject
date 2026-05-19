/**
 * main.js — KARDA shared logic
 * Runs on every page: theme, storage, cart counter, nav auth, toast, lazy load, addToCart
 */

window.KARDA = window.KARDA || {};

/* ============================================================
   Constants
   ============================================================ */
KARDA.KEYS = {
    theme:    'karda_theme',
    cart:     'karda_cart',
    session:  'karda_session',
    products: 'karda_products',
    orders:   'karda_orders'
};

KARDA.DEFAULT_PRODUCTS = [
    {
        id:       'prod_5L',
        name:     'كركديه 5 لتر',
        desc:     'كركديه طبيعي عالي الجودة مناسب للمقاهي والمحلات',
        price:    189,
        oldPrice: 210,
        discount: 'خصم 10%',
        image:    '/5L.png',
        stock:    50,
        active:   true
    },
    {
        id:       'prod_10L',
        name:     'كركديه 10 لتر',
        desc:     'عبوة اقتصادية للاستخدام التجاري المكثف',
        price:    189,
        oldPrice: null,
        discount: null,
        image:    '/10L.png',
        stock:    30,
        active:   true
    }
];

/* ============================================================
   Storage helpers
   ============================================================ */
KARDA.Storage = {
    get(key) {
        try {
            const v = localStorage.getItem(key);
            return v ? JSON.parse(v) : null;
        } catch { return null; }
    },
    set(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
    },
    remove(key) {
        try { localStorage.removeItem(key); } catch {}
    },

    getCart()     { return this.get(KARDA.KEYS.cart)     || []; },
    saveCart(c)   { this.set(KARDA.KEYS.cart, c); },
    getSession()  { return this.get(KARDA.KEYS.session); },
    saveSession(s){ this.set(KARDA.KEYS.session, s); },
    clearSession(){ this.remove(KARDA.KEYS.session); },

    getProducts() {
        let p = this.get(KARDA.KEYS.products);
        if (!p || !p.length) {
            p = KARDA.DEFAULT_PRODUCTS;
            this.set(KARDA.KEYS.products, p);
        }
        return p;
    },
    saveProducts(p) { this.set(KARDA.KEYS.products, p); },

    getOrders()    { return this.get(KARDA.KEYS.orders) || []; },
    saveOrders(o)  { this.set(KARDA.KEYS.orders, o); }
};

/* ============================================================
   Theme
   ============================================================ */
KARDA.Theme = {
    init() {
        const saved = localStorage.getItem(KARDA.KEYS.theme);
        if (saved === 'dark') this._apply(true);
        const btn = document.getElementById('themeToggle');
        if (btn) btn.addEventListener('click', () => this.toggle());
    },
    toggle() {
        const isDark = document.body.classList.toggle('dark');
        this._apply(isDark);
        localStorage.setItem(KARDA.KEYS.theme, isDark ? 'dark' : 'light');
    },
    _apply(isDark) {
        document.body.classList.toggle('dark', isDark);
        const icon = document.getElementById('themeIcon');
        if (icon) {
            icon.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
        }
    }
};

/* ============================================================
   Cart Counter (navbar badge)
   ============================================================ */
KARDA.CartCounter = {
    update() {
        const cart  = KARDA.Storage.getCart();
        const total = cart.reduce((sum, item) => sum + item.qty, 0);
        const badge = document.getElementById('cartCount');
        if (!badge) return;
        badge.textContent = total;
        badge.style.display = total > 0 ? 'inline-flex' : 'none';
    }
};

/* ============================================================
   Nav Auth (swap login/logout link)
   ============================================================ */
KARDA.NavAuth = {
    update() {
        const session = KARDA.Storage.getSession();
        const btn     = document.getElementById('navAuthBtn');
        if (!btn) return;
        if (session && session.loggedIn) {
            btn.textContent = 'خروج';
            btn.href        = '#';
            btn.onclick     = (e) => { e.preventDefault(); KARDA.NavAuth.logout(); };
        } else {
            btn.textContent = 'دخول';
            btn.href        = '/login.html';
            btn.onclick     = null;
        }
    },
    logout() {
        KARDA.Storage.clearSession();
        KARDA.showToast('تم تسجيل الخروج بنجاح', 'info');
        setTimeout(() => { window.location.href = '/index.html'; }, 800);
    }
};

/* ============================================================
   Toast Notifications
   ============================================================ */
KARDA.showToast = function(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const icons = {
        success: 'fa-circle-check',
        error:   'fa-circle-xmark',
        info:    'fa-circle-info',
        warning: 'fa-triangle-exclamation'
    };

    const id   = 'toast_' + Date.now();
    const html = `
        <div id="${id}" class="toast karda-toast toast-${type} show align-items-center" role="alert" aria-live="assertive">
            <div class="toast-body">
                <i class="fa-solid ${icons[type] || icons.success} me-2"></i>
                <span>${message}</span>
            </div>
        </div>`;

    container.insertAdjacentHTML('beforeend', html);

    const el = document.getElementById(id);
    setTimeout(() => {
        el.classList.remove('show');
        el.classList.add('hide');
        setTimeout(() => el.remove(), 300);
    }, 3000);
};

/* ============================================================
   Lazy Loading
   ============================================================ */
KARDA.LazyLoad = {
    init() {
        if (!('IntersectionObserver' in window)) {
            // Fallback: load all immediately
            document.querySelectorAll('img[data-src]').forEach(img => {
                img.src = img.dataset.src;
                img.classList.add('loaded');
            });
            return;
        }
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    img.onload  = () => img.classList.add('loaded');
                    img.onerror = () => img.classList.add('loaded'); // still show even on error
                    observer.unobserve(img);
                }
            });
        }, { rootMargin: '100px' });

        document.querySelectorAll('img[data-src]').forEach(img => observer.observe(img));
    }
};

/* ============================================================
   Add to Cart (called from product grid)
   ============================================================ */
KARDA.addToCart = function(productId) {
    const products = KARDA.Storage.getProducts();
    const product  = products.find(p => p.id === productId);
    if (!product) return;

    if (product.stock <= 0) {
        KARDA.showToast('هذا المنتج غير متوفر حالياً', 'error');
        return;
    }

    const cart     = KARDA.Storage.getCart();
    const existing = cart.find(item => item.id === productId);

    if (existing) {
        if (existing.qty >= product.stock) {
            KARDA.showToast('لا يمكن إضافة المزيد، الكمية المتاحة محدودة', 'warning');
            return;
        }
        existing.qty += 1;
    } else {
        cart.push({
            id:    product.id,
            name:  product.name,
            price: product.price,
            qty:   1,
            image: product.image
        });
    }

    KARDA.Storage.saveCart(cart);
    KARDA.CartCounter.update();
    KARDA.showToast(`تمت إضافة "${product.name}" إلى السلة`, 'success');
};

/* ============================================================
   Product Grid Renderer (used on index.html)
   ============================================================ */
KARDA.renderProducts = function(filter = 'all', search = '') {
    const grid = document.getElementById('productGrid');
    if (!grid) return;

    let products = KARDA.Storage.getProducts().filter(p => p.active);

    if (search.trim()) {
        const q = search.trim().toLowerCase();
        products = products.filter(p => p.name.toLowerCase().includes(q) || (p.desc || '').toLowerCase().includes(q));
    }

    if (filter === 'discount') products = products.filter(p => p.discount);
    if (filter === 'instock')  products = products.filter(p => p.stock > 0);

    if (!products.length) {
        grid.innerHTML = `
            <div class="col-12 text-center py-5 text-muted animate-fade">
                <i class="fa-solid fa-box-open fa-3x mb-3 d-block" style="color:var(--karda-border)"></i>
                <p>لا توجد منتجات مطابقة</p>
            </div>`;
        return;
    }

    grid.innerHTML = products.map((p, i) => {
        const hasDiscount = p.oldPrice && p.discount;
        const outOfStock  = p.stock <= 0;

        return `
        <div class="col animate-in" style="animation-delay:${i * 0.07}s">
            <div class="card product-card h-100">
                ${hasDiscount ? `<span class="discount-badge">${p.discount}</span>` : ''}
                ${outOfStock  ? `<div class="out-of-stock-overlay"><span>نفذت الكمية</span></div>` : ''}
                <img
                    data-src="${p.image}"
                    src=""
                    alt="${p.name}"
                    class="card-img-top lazy-img"
                    loading="lazy"
                >
                <div class="card-body d-flex flex-column">
                    <h5 class="card-title">${p.name}</h5>
                    <p class="text-muted small mb-2">${p.desc || ''}</p>
                    <div class="mt-auto">
                        <div class="mb-2">
                            ${hasDiscount ? `<span class="price-old ms-2">${p.oldPrice} SR</span>` : ''}
                            <span class="price-new">${p.price} SR</span>
                        </div>
                        <button
                            class="btn btn-karda w-100"
                            onclick="KARDA.addToCart('${p.id}')"
                            ${outOfStock ? 'disabled' : ''}
                        >
                            <i class="fa-solid fa-cart-plus ms-2"></i>
                            ${outOfStock ? 'نفذت الكمية' : 'أضف للسلة'}
                        </button>
                    </div>
                </div>
            </div>
        </div>`;
    }).join('');

    KARDA.LazyLoad.init();
};

/* ============================================================
   Shared Navbar HTML (injected into #navbarPlaceholder if present)
   ============================================================ */
KARDA.injectNavbar = function(activePage) {
    const placeholder = document.getElementById('navbarPlaceholder');
    if (!placeholder) return;

    const links = [
        { href: '/index.html',    label: 'الرئيسية',    key: 'home'     },
        { href: '/cart.html',     label: 'السلة',       key: 'cart'     },
        { href: '/admin.html',    label: 'لوحة التحكم', key: 'admin'    }
    ];

    const navLinks = links.map(l => `
        <li class="nav-item">
            <a class="nav-link ${activePage === l.key ? 'active' : ''}" href="${l.href}">${l.label}</a>
        </li>`).join('');

    placeholder.innerHTML = `
    <nav class="navbar navbar-expand-lg karda-nav">
        <div class="container">
            <a class="navbar-brand" href="/index.html">
                <img src="/logo.jpeg" alt="KARDA" class="rounded">
            </a>
            <button class="navbar-toggler" type="button"
                    data-bs-toggle="collapse" data-bs-target="#navMenu"
                    aria-controls="navMenu" aria-expanded="false" aria-label="القائمة">
                <i class="fa-solid fa-bars"></i>
            </button>
            <div class="collapse navbar-collapse" id="navMenu">
                <ul class="navbar-nav me-auto mb-2 mb-lg-0">
                    ${navLinks}
                </ul>
                <div class="d-flex align-items-center gap-2 mt-2 mt-lg-0">
                    <a href="/cart.html" class="btn btn-outline-gold position-relative" aria-label="السلة">
                        <i class="fa-solid fa-cart-shopping"></i>
                        <span class="position-absolute top-0 start-100 translate-middle
                                     badge rounded-pill bg-danger"
                              id="cartCount" style="display:none">0</span>
                    </a>
                    <a href="/login.html" class="btn btn-outline-gold" id="navAuthBtn">دخول</a>
                    <button class="btn btn-outline-gold" id="themeToggle" aria-label="تبديل الوضع">
                        <i class="fa-solid fa-moon" id="themeIcon"></i>
                    </button>
                </div>
            </div>
        </div>
    </nav>`;
};

/* ============================================================
   Boot — runs on every page
   ============================================================ */
document.addEventListener('DOMContentLoaded', function () {
    KARDA.Theme.init();
    KARDA.CartCounter.update();
    KARDA.NavAuth.update();
    KARDA.LazyLoad.init();
});
