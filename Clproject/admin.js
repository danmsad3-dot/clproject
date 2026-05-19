/**
 * admin.js — Admin dashboard: stats, product CRUD, order management
 */

const STATUS_MAP = {
    pending:   { label: 'قيد الانتظار', cls: 'status-pending'   },
    confirmed: { label: 'مؤكد',         cls: 'status-confirmed' },
    shipped:   { label: 'تم الشحن',     cls: 'status-shipped'   },
    done:      { label: 'مكتمل',        cls: 'status-done'      }
};

const PAYMENT_MAP = {
    cod:      'الدفع عند الاستلام',
    transfer: 'تحويل بنكي'
};

document.addEventListener('DOMContentLoaded', function () {
    // Auth guard — redirect to login if not logged in
    const session = KARDA.Storage.getSession();
    if (!session || !session.loggedIn) {
        window.location.href = '/login.html?redirect=/admin.html';
        return;
    }

    // Theme init (sidebar has its own toggle, not the shared navbar one)
    const savedTheme = localStorage.getItem(KARDA.KEYS.theme);
    if (savedTheme === 'dark') applyTheme(true);

    document.getElementById('adminThemeToggle').addEventListener('click', function (e) {
        e.preventDefault();
        const isDark = document.body.classList.toggle('dark');
        applyTheme(isDark);
        localStorage.setItem(KARDA.KEYS.theme, isDark ? 'dark' : 'light');
    });

    // Logout
    document.getElementById('adminLogout').addEventListener('click', function (e) {
        e.preventDefault();
        KARDA.Storage.clearSession();
        window.location.href = '/login.html';
    });

    // Sidebar navigation
    $(document).on('click', '.admin-sidebar .nav-link[data-section]', function (e) {
        e.preventDefault();
        const section = $(this).data('section');
        showSection(section);
        $('.admin-sidebar .nav-link').removeClass('active');
        $(this).addClass('active');
    });

    // Save product button
    $('#saveProductBtn').on('click', saveProduct);

    // Clear orders
    $('#clearOrdersBtn').on('click', function () {
        Swal.fire({
            title: 'مسح جميع الطلبات؟',
            text: 'لا يمكن التراجع عن هذا الإجراء',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'نعم، امسح',
            cancelButtonText: 'إلغاء',
            confirmButtonColor: '#dc3545',
            cancelButtonColor: '#6c757d',
            customClass: { container: 'swal-rtl' }
        }).then(result => {
            if (result.isConfirmed) {
                KARDA.Storage.saveOrders([]);
                renderOrders();
                renderStats();
                KARDA.showToast('تم مسح جميع الطلبات', 'info');
            }
        });
    });

    // Initial render
    renderStats();
    renderProducts();
    renderOrders();
    renderRecentOrders();
});

/* ============================================================
   Section switching
   ============================================================ */
function showSection(name) {
    document.querySelectorAll('.section-panel').forEach(el => el.classList.remove('active'));
    const target = document.getElementById('section-' + name);
    if (target) target.classList.add('active');
}

// Expose globally for mobile buttons
window.showSection = showSection;

/* ============================================================
   Theme helper (admin has no shared navbar)
   ============================================================ */
function applyTheme(isDark) {
    document.body.classList.toggle('dark', isDark);
    const icon  = document.getElementById('themeIcon');
    const label = document.getElementById('themeLabel');
    if (icon)  icon.className  = isDark ? 'fa-solid fa-sun'  : 'fa-solid fa-moon';
    if (label) label.textContent = isDark ? 'الوضع الفاتح' : 'الوضع الداكن';
}

/* ============================================================
   Stats
   ============================================================ */
function renderStats() {
    const products = KARDA.Storage.getProducts();
    const orders   = KARDA.Storage.getOrders();
    const revenue  = orders.reduce((s, o) => s + (o.total || 0), 0);
    const pending  = orders.filter(o => o.status === 'pending').length;

    document.getElementById('statProducts').textContent = products.length;
    document.getElementById('statOrders').textContent   = orders.length;
    document.getElementById('statRevenue').textContent  = revenue.toFixed(0);
    document.getElementById('statPending').textContent  = pending;
}

/* ============================================================
   Products Table
   ============================================================ */
function renderProducts() {
    const products = KARDA.Storage.getProducts();
    const tbody    = document.getElementById('productsTableBody');

    if (!products.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">لا توجد منتجات</td></tr>';
        return;
    }

    tbody.innerHTML = products.map(p => `
        <tr>
            <td>
                <img src="${p.image}" alt="${p.name}" class="product-thumb"
                     onerror="this.src='/5L.png'">
            </td>
            <td>
                <div class="fw-bold">${p.name}</div>
                <div class="text-muted small">${p.desc || ''}</div>
            </td>
            <td>
                <span class="fw-bold">${p.price} SR</span>
                ${p.oldPrice ? `<br><span class="text-muted small text-decoration-line-through">${p.oldPrice} SR</span>` : ''}
            </td>
            <td>
                <span class="${p.stock > 0 ? 'text-success' : 'text-danger'} fw-bold">
                    ${p.stock}
                </span>
            </td>
            <td>
                <span class="status-badge ${p.active ? 'status-done' : 'status-pending'}">
                    ${p.active ? 'نشط' : 'مخفي'}
                </span>
            </td>
            <td>
                <button class="btn btn-sm btn-outline-secondary me-1"
                        onclick="openEditProduct('${p.id}')" title="تعديل">
                    <i class="fa-solid fa-pen"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger"
                        onclick="deleteProduct('${p.id}')" title="حذف">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        </tr>`).join('');
}

/* ============================================================
   Product Modal — Add
   ============================================================ */
function openAddProduct() {
    document.getElementById('modalTitleText').textContent = 'إضافة منتج';
    document.getElementById('productForm').reset();
    document.getElementById('productForm').classList.remove('was-validated');
    document.getElementById('productId').value = '';
    document.getElementById('pActive').checked = true;
}

/* ============================================================
   Product Modal — Edit
   ============================================================ */
function openEditProduct(id) {
    const products = KARDA.Storage.getProducts();
    const p        = products.find(x => x.id === id);
    if (!p) return;

    document.getElementById('modalTitleText').textContent = 'تعديل المنتج';
    document.getElementById('productForm').classList.remove('was-validated');
    document.getElementById('productId').value   = p.id;
    document.getElementById('pName').value       = p.name;
    document.getElementById('pDesc').value       = p.desc || '';
    document.getElementById('pPrice').value      = p.price;
    document.getElementById('pOldPrice').value   = p.oldPrice || '';
    document.getElementById('pStock').value      = p.stock;
    document.getElementById('pDiscount').value   = p.discount || '';
    document.getElementById('pImage').value      = p.image;
    document.getElementById('pActive').checked   = p.active;

    new bootstrap.Modal(document.getElementById('productModal')).show();
}

// Expose for inline onclick
window.openAddProduct  = openAddProduct;
window.openEditProduct = openEditProduct;

/* ============================================================
   Save Product (add or update)
   ============================================================ */
function saveProduct() {
    const form = document.getElementById('productForm');
    form.classList.add('was-validated');
    if (!form.checkValidity()) return;

    const id       = document.getElementById('productId').value;
    const products = KARDA.Storage.getProducts();

    const data = {
        id:       id || 'prod_' + Date.now(),
        name:     document.getElementById('pName').value.trim(),
        desc:     document.getElementById('pDesc').value.trim(),
        price:    parseFloat(document.getElementById('pPrice').value),
        oldPrice: parseFloat(document.getElementById('pOldPrice').value) || null,
        stock:    parseInt(document.getElementById('pStock').value, 10),
        discount: document.getElementById('pDiscount').value.trim() || null,
        image:    document.getElementById('pImage').value.trim(),
        active:   document.getElementById('pActive').checked
    };

    if (id) {
        const idx = products.findIndex(p => p.id === id);
        if (idx !== -1) products[idx] = data;
    } else {
        products.push(data);
    }

    KARDA.Storage.saveProducts(products);
    bootstrap.Modal.getInstance(document.getElementById('productModal')).hide();
    renderProducts();
    renderStats();
    KARDA.showToast(id ? 'تم تحديث المنتج' : 'تمت إضافة المنتج', 'success');
}

/* ============================================================
   Delete Product
   ============================================================ */
function deleteProduct(id) {
    const products = KARDA.Storage.getProducts();
    const p        = products.find(x => x.id === id);
    if (!p) return;

    Swal.fire({
        title: `حذف "${p.name}"؟`,
        text: 'لا يمكن التراجع عن هذا الإجراء',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'نعم، احذف',
        cancelButtonText: 'إلغاء',
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d',
        customClass: { container: 'swal-rtl' }
    }).then(result => {
        if (result.isConfirmed) {
            KARDA.Storage.saveProducts(products.filter(x => x.id !== id));
            renderProducts();
            renderStats();
            KARDA.showToast(`تم حذف "${p.name}"`, 'info');
        }
    });
}

window.deleteProduct = deleteProduct;

/* ============================================================
   Orders Table
   ============================================================ */
function renderOrders() {
    const orders = KARDA.Storage.getOrders();
    const tbody  = document.getElementById('ordersTableBody');

    if (!orders.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-3">لا توجد طلبات بعد</td></tr>';
        return;
    }

    tbody.innerHTML = orders.map(o => {
        const st      = STATUS_MAP[o.status] || STATUS_MAP.pending;
        const dateStr = new Date(o.date).toLocaleDateString('ar-SA', { year:'numeric', month:'short', day:'numeric' });

        const statusOptions = Object.entries(STATUS_MAP).map(([val, info]) =>
            `<option value="${val}" ${o.status === val ? 'selected' : ''}>${info.label}</option>`
        ).join('');

        return `
        <tr>
            <td><span class="fw-bold small">${o.id}</span></td>
            <td><span class="small">${dateStr}</span></td>
            <td>
                <div class="fw-bold small">${o.customer?.name || '—'}</div>
                <div class="text-muted small">${o.customer?.phone || ''}</div>
            </td>
            <td><span class="fw-bold">${(o.total || 0).toFixed(2)} SR</span></td>
            <td><span class="small">${PAYMENT_MAP[o.payment] || o.payment || '—'}</span></td>
            <td>
                <select class="form-select form-select-sm status-select"
                        data-order-id="${o.id}"
                        style="min-width:130px;font-family:'Tajawal',sans-serif">
                    ${statusOptions}
                </select>
            </td>
            <td>
                <button class="btn btn-sm btn-outline-secondary"
                        onclick="viewOrder('${o.id}')" title="عرض التفاصيل">
                    <i class="fa-solid fa-eye"></i>
                </button>
            </td>
        </tr>`;
    }).join('');

    // Status change handler
    $(document).off('change', '.status-select').on('change', '.status-select', function () {
        const orderId   = $(this).data('order-id');
        const newStatus = $(this).val();
        updateOrderStatus(orderId, newStatus);
    });
}

/* ============================================================
   Recent Orders (dashboard panel)
   ============================================================ */
function renderRecentOrders() {
    const orders = KARDA.Storage.getOrders().slice(0, 5);
    const tbody  = document.getElementById('recentOrdersBody');

    if (!orders.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-3">لا توجد طلبات بعد</td></tr>';
        return;
    }

    tbody.innerHTML = orders.map(o => {
        const st = STATUS_MAP[o.status] || STATUS_MAP.pending;
        return `
        <tr>
            <td class="small fw-bold">${o.id}</td>
            <td class="small">${o.customer?.name || '—'}</td>
            <td class="small fw-bold">${(o.total || 0).toFixed(2)} SR</td>
            <td><span class="status-badge ${st.cls}">${st.label}</span></td>
        </tr>`;
    }).join('');
}

/* ============================================================
   Update Order Status
   ============================================================ */
function updateOrderStatus(orderId, newStatus) {
    const orders = KARDA.Storage.getOrders();
    const order  = orders.find(o => o.id === orderId);
    if (!order) return;
    order.status = newStatus;
    KARDA.Storage.saveOrders(orders);
    renderStats();
    renderRecentOrders();
    KARDA.showToast('تم تحديث حالة الطلب', 'success');
}

/* ============================================================
   View Order Detail
   ============================================================ */
function viewOrder(orderId) {
    const orders = KARDA.Storage.getOrders();
    const o      = orders.find(x => x.id === orderId);
    if (!o) return;

    const st      = STATUS_MAP[o.status] || STATUS_MAP.pending;
    const dateStr = new Date(o.date).toLocaleString('ar-SA');
    const itemRows = (o.items || []).map(i =>
        `<tr>
            <td>${i.name}</td>
            <td class="text-center">${i.qty}</td>
            <td class="text-center">${i.price} SR</td>
            <td class="text-center fw-bold">${(i.price * i.qty).toFixed(2)} SR</td>
        </tr>`
    ).join('');

    document.getElementById('orderModalBody').innerHTML = `
        <div class="mb-3">
            <span class="fw-bold">رقم الطلب:</span> ${o.id}<br>
            <span class="fw-bold">التاريخ:</span> ${dateStr}<br>
            <span class="fw-bold">الحالة:</span>
            <span class="status-badge ${st.cls}">${st.label}</span>
        </div>
        <hr>
        <h6 class="fw-bold mb-2">بيانات العميل</h6>
        <p class="mb-1"><i class="fa-solid fa-user ms-1"></i> ${o.customer?.name || '—'}</p>
        <p class="mb-1"><i class="fa-solid fa-phone ms-1"></i> ${o.customer?.phone || '—'}</p>
        <p class="mb-1"><i class="fa-solid fa-location-dot ms-1"></i> ${o.customer?.city || ''} — ${o.customer?.address || '—'}</p>
        ${o.customer?.notes ? `<p class="mb-1 text-muted small"><i class="fa-solid fa-note-sticky ms-1"></i> ${o.customer.notes}</p>` : ''}
        <hr>
        <h6 class="fw-bold mb-2">المنتجات</h6>
        <table class="table table-sm">
            <thead><tr><th>المنتج</th><th class="text-center">الكمية</th><th class="text-center">السعر</th><th class="text-center">الإجمالي</th></tr></thead>
            <tbody>${itemRows}</tbody>
        </table>
        <div class="text-end fw-bold fs-5" style="color:var(--karda-maroon)">
            الإجمالي: ${(o.total || 0).toFixed(2)} SR
        </div>
        <div class="text-muted small mt-1">
            طريقة الدفع: ${PAYMENT_MAP[o.payment] || o.payment || '—'}
        </div>`;

    new bootstrap.Modal(document.getElementById('orderModal')).show();
}

window.viewOrder = viewOrder;
