/**
 * cart.js — Cart page logic
 */

document.addEventListener('DOMContentLoaded', function () {
    KARDA.injectNavbar('cart');
    KARDA.Theme.init();
    KARDA.CartCounter.update();
    KARDA.NavAuth.update();

    renderCart();

    // Clear cart button
    $('#clearCartBtn').on('click', function () {
        Swal.fire({
            title: 'مسح السلة؟',
            text: 'سيتم حذف جميع المنتجات من السلة',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'نعم، امسح',
            cancelButtonText: 'إلغاء',
            confirmButtonColor: 'rgb(31,1,6)',
            cancelButtonColor: '#6c757d',
            customClass: { container: 'swal-rtl' }
        }).then(result => {
            if (result.isConfirmed) {
                KARDA.Storage.saveCart([]);
                KARDA.CartCounter.update();
                renderCart();
                KARDA.showToast('تم مسح السلة', 'info');
            }
        });
    });

    // Qty and remove — event delegation
    $(document).on('click', '.qty-minus', function () {
        const id  = $(this).closest('.cart-item').data('id');
        updateQty(id, -1);
    });

    $(document).on('click', '.qty-plus', function () {
        const id  = $(this).closest('.cart-item').data('id');
        updateQty(id, 1);
    });

    $(document).on('change', '.qty-input', function () {
        const id  = $(this).closest('.cart-item').data('id');
        const val = parseInt($(this).val(), 10);
        if (!isNaN(val) && val >= 1) setQty(id, val);
        else $(this).val(1);
    });

    $(document).on('click', '.remove-item', function () {
        const id   = $(this).closest('.cart-item').data('id');
        const name = $(this).closest('.cart-item').find('.item-name').text();
        Swal.fire({
            title: 'حذف المنتج؟',
            text: `هل تريد حذف "${name}" من السلة؟`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'نعم، احذف',
            cancelButtonText: 'إلغاء',
            confirmButtonColor: '#dc3545',
            cancelButtonColor: '#6c757d',
            customClass: { container: 'swal-rtl' }
        }).then(result => {
            if (result.isConfirmed) {
                removeItem(id);
                KARDA.showToast(`تم حذف "${name}" من السلة`, 'info');
            }
        });
    });
});

function renderCart() {
    const cart      = KARDA.Storage.getCart();
    const itemsEl   = document.getElementById('cartItems');
    const summaryEl = document.getElementById('cartSummary');
    const clearBtn  = document.getElementById('clearCartBtn');

    if (!cart.length) {
        itemsEl.innerHTML = `
            <div class="empty-cart animate-fade">
                <i class="fa-solid fa-cart-shopping"></i>
                <h4 class="mt-3">السلة فارغة</h4>
                <p class="text-muted">لم تضف أي منتجات بعد</p>
                <a href="/index.html" class="btn btn-karda mt-2">
                    <i class="fa-solid fa-store ms-2"></i>
                    تصفح المنتجات
                </a>
            </div>`;
        summaryEl.style.display = 'none';
        clearBtn.classList.add('d-none');
        return;
    }

    summaryEl.style.display = 'block';
    clearBtn.classList.remove('d-none');

    itemsEl.innerHTML = cart.map(item => `
        <div class="cart-item d-flex align-items-center gap-3 animate-in" data-id="${item.id}">
            <img src="${item.image}" alt="${item.name}" onerror="this.src='/5L.png'">
            <div class="flex-grow-1">
                <div class="item-name">${item.name}</div>
                <div class="item-price">${item.price} SR</div>
                <div class="text-muted small">الإجمالي: ${(item.price * item.qty).toFixed(2)} SR</div>
            </div>
            <div class="qty-control">
                <button class="btn btn-sm btn-outline-secondary qty-minus" aria-label="تقليل">
                    <i class="fa-solid fa-minus"></i>
                </button>
                <input type="number" class="qty-input" value="${item.qty}" min="1" max="99" aria-label="الكمية">
                <button class="btn btn-sm btn-outline-secondary qty-plus" aria-label="زيادة">
                    <i class="fa-solid fa-plus"></i>
                </button>
            </div>
            <button class="btn btn-sm btn-outline-danger remove-item" aria-label="حذف">
                <i class="fa-solid fa-trash"></i>
            </button>
        </div>`).join('');

    updateSummary(cart);
}

function updateSummary(cart) {
    const count    = cart.reduce((s, i) => s + i.qty, 0);
    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);

    document.getElementById('summaryCount').textContent    = count;
    document.getElementById('summarySubtotal').textContent = subtotal.toFixed(2) + ' SR';
    document.getElementById('summaryTotal').textContent    = subtotal.toFixed(2) + ' SR';
}

function updateQty(id, delta) {
    const cart = KARDA.Storage.getCart();
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty = Math.max(1, Math.min(99, item.qty + delta));
    KARDA.Storage.saveCart(cart);
    KARDA.CartCounter.update();
    renderCart();
}

function setQty(id, qty) {
    const cart = KARDA.Storage.getCart();
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty = Math.max(1, Math.min(99, qty));
    KARDA.Storage.saveCart(cart);
    KARDA.CartCounter.update();
    renderCart();
}

function removeItem(id) {
    const cart = KARDA.Storage.getCart().filter(i => i.id !== id);
    KARDA.Storage.saveCart(cart);
    KARDA.CartCounter.update();
    renderCart();
}
