/**
 * checkout.js — Checkout form, order build, WhatsApp redirect
 */

// REPLACE with your actual WhatsApp business number (Saudi format, no +)
const WHATSAPP_NUMBER = '966500000000';

document.addEventListener('DOMContentLoaded', function () {
    KARDA.injectNavbar('');
    KARDA.Theme.init();
    KARDA.CartCounter.update();
    KARDA.NavAuth.update();

    const cart = KARDA.Storage.getCart();
    if (!cart.length) {
        window.location.href = '/cart.html';
        return;
    }

    renderSummary(cart);
    prefillFromSession();

    // Payment option toggle
    $(document).on('click', '.payment-option', function () {
        $('.payment-option').removeClass('selected');
        $(this).addClass('selected');
        $(this).find('input[type="radio"]').prop('checked', true);
    });

    // Checkout form submit
    $('#checkoutForm').on('submit', function (e) {
        e.preventDefault();
        const form = this;
        form.classList.add('was-validated');
        if (!form.checkValidity()) return;

        const order = buildOrder(cart);
        saveOrder(order);
        KARDA.Storage.saveCart([]);
        KARDA.CartCounter.update();

        const waText = buildWhatsAppMessage(order);
        const waUrl  = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`;

        Swal.fire({
            title: 'تم تأكيد طلبك!',
            html: `
                <p>رقم الطلب: <strong>${order.id}</strong></p>
                <p>سيتم التواصل معك قريباً لتأكيد التوصيل</p>`,
            icon: 'success',
            confirmButtonText: 'إرسال عبر واتساب',
            confirmButtonColor: '#25d366',
            customClass: { container: 'swal-rtl' }
        }).then(() => {
            window.open(waUrl, '_blank');
            window.location.href = '/index.html';
        });
    });
});

function renderSummary(cart) {
    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);

    document.getElementById('checkoutItems').innerHTML = cart.map(item => `
        <div class="d-flex align-items-center gap-2 mb-3">
            <img src="${item.image}" alt="${item.name}"
                 style="width:50px;height:50px;object-fit:cover;border-radius:6px;border:1px solid var(--karda-border)"
                 onerror="this.src='/5L.png'">
            <div class="flex-grow-1">
                <div class="fw-bold small" style="color:var(--karda-maroon)">${item.name}</div>
                <div class="text-muted small">× ${item.qty}</div>
            </div>
            <div class="fw-bold small">${(item.price * item.qty).toFixed(2)} SR</div>
        </div>`).join('');

    document.getElementById('coSubtotal').textContent = subtotal.toFixed(2) + ' SR';
    document.getElementById('coTotal').textContent    = subtotal.toFixed(2) + ' SR';
}

function prefillFromSession() {
    const session = KARDA.Storage.getSession();
    if (!session) return;
    if (session.name)  $('#custName').val(session.name);
    if (session.phone) $('#custPhone').val(session.phone);
    if (session.email) $('#custEmail').val(session.email);
}

function buildOrder(cart) {
    const paymentVal = $('input[name="payment"]:checked').val() || 'cod';
    const paymentMap = { cod: 'الدفع عند الاستلام', transfer: 'تحويل بنكي' };
    const total      = cart.reduce((s, i) => s + i.price * i.qty, 0);

    return {
        id:      'ORD-' + Date.now(),
        date:    new Date().toISOString(),
        customer: {
            name:    $('#custName').val().trim(),
            phone:   $('#custPhone').val().trim(),
            email:   $('#custEmail').val().trim(),
            city:    $('#custCity').val(),
            address: $('#custAddress').val().trim(),
            notes:   $('#custNotes').val().trim()
        },
        items:   cart.map(i => ({ id: i.id, name: i.name, price: i.price, qty: i.qty })),
        total:   total,
        payment: paymentVal,
        paymentLabel: paymentMap[paymentVal] || paymentVal,
        status:  'pending'
    };
}

function saveOrder(order) {
    const orders = KARDA.Storage.getOrders();
    orders.unshift(order);
    KARDA.Storage.saveOrders(orders);
}

function buildWhatsAppMessage(order) {
    const itemLines = order.items
        .map(i => `• ${i.name} × ${i.qty} = ${(i.price * i.qty).toFixed(2)} SR`)
        .join('\n');

    return `🛒 طلب جديد من KARDA
━━━━━━━━━━━━━━━━━━
👤 الاسم: ${order.customer.name}
📱 الجوال: ${order.customer.phone}
🏙️ المدينة: ${order.customer.city}
📍 العنوان: ${order.customer.address}
${order.customer.notes ? `📝 ملاحظات: ${order.customer.notes}` : ''}
━━━━━━━━━━━━━━━━━━
🧾 المنتجات:
${itemLines}
━━━━━━━━━━━━━━━━━━
💰 الإجمالي: ${order.total.toFixed(2)} SR
💳 طريقة الدفع: ${order.paymentLabel}
🔖 رقم الطلب: ${order.id}`;
}
