// Resetowanie przestarzałych danych localStorage
(function() {
    const version = 'v5-krysztal';
    if (localStorage.getItem('site_version') !== version) {
        localStorage.clear();
        localStorage.setItem('site_version', version);
    }
})();

// Definicja głównego produktu
const DEFAULT_PRODUCT = {
    id: "sol-klodawska-jodowana",
    name: "Sól kłodawska | kamienna spożywcza – jodowana jodkiem potasu, bez antyzbrylacza",
    price: 24.99,
    unit: "torebka 1kg",
    image: "assets/salt.jpg",
    description: "Kłodawska sól kamienna jodowana jodkiem potasu bez antyzbrylacza to polski produkt, wydobywany w sercu Kopalni Soli „Kłodawa” S.A. Bogata w naturalne minerały i wolna od współczesnych zanieczyszczeń środowiskowych, w tym mikroplastików. To sól najwyższej jakości, idealna dla osób dbających o zdrowie i naturalny smak potraw.",
    category: "DO KUCHNI"
};

let MAIN_PRODUCT = JSON.parse(localStorage.getItem('klodawa_product_info')) || DEFAULT_PRODUCT;
let cart = JSON.parse(localStorage.getItem('klodawa_cart')) || [];

document.addEventListener('DOMContentLoaded', () => {
    updateHomepageProductDetails();
    initCartUI();
    updateCartCount();
    renderCartDrawer();
});

// Ceny za paczki
function getPriceForPack(packValue, basePrice) {
    if (packValue === "3kg") return Math.round(((basePrice * 3) - 5.00) * 100) / 100;
    if (packValue === "5kg") return Math.round(((basePrice * 5) - 15.00) * 100) / 100;
    return basePrice;
}

function getPackLabel(packValue) {
    if (packValue === "3kg") return "3kg";
    if (packValue === "5kg") return "5kg";
    return "1kg";
}

// Aktualizacja danych na stronie głównej
function updateHomepageProductDetails() {
    const titleEl = document.getElementById('productTitle');
    const priceEl = document.getElementById('productPrice');
    const descEl = document.getElementById('productDescription');
    const packSelect = document.getElementById('productPack');

    if (titleEl) titleEl.textContent = MAIN_PRODUCT.name;
    if (descEl) descEl.textContent = MAIN_PRODUCT.description;
    
    if (priceEl) {
        const selectedPack = packSelect ? packSelect.value : '1kg';
        const currentPrice = getPriceForPack(selectedPack, MAIN_PRODUCT.price);
        priceEl.textContent = `${currentPrice.toFixed(2)} zł`;
    }

    if (packSelect && priceEl) {
        packSelect.addEventListener('change', () => {
            const currentPrice = getPriceForPack(packSelect.value, MAIN_PRODUCT.price);
            priceEl.textContent = `${currentPrice.toFixed(2)} zł`;
        });
    }
}

// Inicjalizacja UI koszyka
function initCartUI() {
    const cartToggleBtns = document.querySelectorAll('.nav-cart-btn, .open-cart-trigger');
    const cartDrawer = document.getElementById('cartDrawer');
    const cartOverlay = document.getElementById('cartOverlay');
    const cartCloseBtn = document.getElementById('cartCloseBtn');

    if (cartToggleBtns && cartDrawer && cartOverlay) {
        cartToggleBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                cartDrawer.classList.add('open');
                cartOverlay.classList.add('open');
                renderCartDrawer();
            });
        });
    }

    if (cartCloseBtn && cartDrawer && cartOverlay) {
        [cartCloseBtn, cartOverlay].forEach(el => {
            el.addEventListener('click', () => {
                cartDrawer.classList.remove('open');
                cartOverlay.classList.remove('open');
            });
        });
    }
    
    const qtyMinus = document.querySelector('.qty-btn.minus');
    const qtyPlus = document.querySelector('.qty-btn.plus');
    const qtyInput = document.querySelector('.qty-input');

    if (qtyMinus && qtyPlus && qtyInput) {
        qtyMinus.addEventListener('click', () => {
            let val = parseInt(qtyInput.value) || 1;
            if (val > 1) qtyInput.value = val - 1;
        });
        qtyPlus.addEventListener('click', () => {
            let val = parseInt(qtyInput.value) || 1;
            qtyInput.value = val + 1;
        });
    }
}

// Dodaj do koszyka z wybraną paczką
function addToCartWithOptions(productId, quantity = 1, pack = '1kg') {
    const qty = parseInt(quantity) || 1;
    const cartItemId = `${productId}-${pack}`;
    const existingItem = cart.find(item => item.cartItemId === cartItemId);
    
    if (existingItem) {
        existingItem.quantity += qty;
    } else {
        const itemPrice = getPriceForPack(pack, MAIN_PRODUCT.price);
        cart.push({
            cartItemId: cartItemId,
            id: productId,
            name: MAIN_PRODUCT.name,
            price: itemPrice,
            unit: getPackLabel(pack),
            pack: pack,
            image: MAIN_PRODUCT.image,
            quantity: qty
        });
    }
    
    saveCart();
    updateCartCount();
    renderCartDrawer();
    showToast(`Dodano do koszyka!`);
    
    setTimeout(() => {
        const cartDrawer = document.getElementById('cartDrawer');
        const cartOverlay = document.getElementById('cartOverlay');
        if (cartDrawer && cartOverlay) {
            cartDrawer.classList.add('open');
            cartOverlay.classList.add('open');
        }
    }, 300);
}

// Zmiana ilości
function updateQuantity(cartItemId, newQty) {
    const qty = parseInt(newQty);
    if (qty <= 0) { removeFromCart(cartItemId); return; }
    const item = cart.find(item => item.cartItemId === cartItemId);
    if (item) {
        item.quantity = qty;
        saveCart();
        updateCartCount();
        renderCartDrawer();
        if (typeof renderCheckoutSummary === 'function') renderCheckoutSummary();
    }
}

// Usuwanie
function removeFromCart(cartItemId) {
    cart = cart.filter(item => item.cartItemId !== cartItemId);
    saveCart();
    updateCartCount();
    renderCartDrawer();
    if (typeof renderCheckoutSummary === 'function') renderCheckoutSummary();
    showToast("Usunięto z koszyka.");
}

function saveCart() { localStorage.setItem('klodawa_cart', JSON.stringify(cart)); }

function updateCartCount() {
    const cartCounts = document.querySelectorAll('.cart-count');
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCounts.forEach(el => {
        el.textContent = totalCount;
        el.style.display = totalCount === 0 ? 'none' : 'flex';
    });
}

// Renderowanie koszyka
function renderCartDrawer() {
    const cartBody = document.getElementById('cartBody');
    const cartTotalsVal = document.getElementById('cartTotalsVal');
    const checkoutBtn = document.getElementById('cartCheckoutBtn');
    if (!cartBody) return;
    
    if (cart.length === 0) {
        cartBody.innerHTML = `<div class="cart-empty-message">
            <span style="display: block; font-size: 2.5rem; margin-bottom: 1rem; color: #EDE8E0;">
                <svg viewBox="0 0 24 24" style="width: 48px; height: 48px; fill: #EDE8E0;"><path d="M17.21 9l-4.38-6.56c-.18-.27-.51-.44-.83-.44-.32 0-.65.17-.83.44L6.79 9H2c-1.1 0-2 .9-2 2v9c0 1.1.9 2 2 2h20c1.1 0 2-.9 2-2v-9c0-1.1-.9-2-2-2h-4.79zM9 9l3-4.5L15 9H9zm13 11H2v-9h20v9z"/></svg>
            </span>
            <p>Twój koszyk jest pusty</p>
            <p style="font-size: 0.85rem; margin-top: 5px; color: var(--text-secondary);">Dodaj naszą naturalną sól kłodawską.</p>
        </div>`;
        if (cartTotalsVal) cartTotalsVal.textContent = '0,00 zł';
        if (checkoutBtn) checkoutBtn.style.display = 'none';
        return;
    }
    
    if (checkoutBtn) checkoutBtn.style.display = 'block';
    let html = '';
    let total = 0;
    
    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        html += `<div class="cart-item">
            <img src="${item.image}" alt="Sól Kłodawska" class="cart-item-img">
            <div class="cart-item-info">
                <h4 style="font-size: 0.9rem; line-height: 1.3;">Sól Kłodawska</h4>
                <div class="cart-item-options">${item.unit}</div>
                <div class="cart-item-price">${item.price.toFixed(2)} zł</div>
                <div class="cart-item-qty">
                    <button class="cart-item-qty-btn" onclick="updateQuantity('${item.cartItemId}', ${item.quantity - 1})">-</button>
                    <span class="cart-item-qty-val">${item.quantity}</span>
                    <button class="cart-item-qty-btn" onclick="updateQuantity('${item.cartItemId}', ${item.quantity + 1})">+</button>
                </div>
            </div>
            <div style="text-align: right; display: flex; flex-direction: column; justify-content: space-between; height: 100%;">
                <div style="font-family: 'Playfair Display', serif; font-weight: 600;">${itemTotal.toFixed(2)} zł</div>
                <button class="cart-item-remove" onclick="removeFromCart('${item.cartItemId}')">Usuń</button>
            </div>
        </div>`;
    });
    
    cartBody.innerHTML = html;
    if (cartTotalsVal) cartTotalsVal.textContent = `${total.toFixed(2)} zł`;
}

// Toast
function showToast(message) {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-icon" style="color: #4CAF50;">✓</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s reverse forwards';
        setTimeout(() => toast.remove(), 300);
    }, 2700);
}

// Szybki zakup
function quickPurchaseWithOptions(productId, quantity = 1, pack = '1kg') {
    addToCartWithOptions(productId, quantity, pack);
    setTimeout(() => { window.location.href = 'checkout.html'; }, 400);
}
