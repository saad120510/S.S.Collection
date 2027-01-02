
import { db } from "./firebase.js";

import {
    collection,
    getDocs,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// ===============================
// GLOBAL VARIABLES
// ===============================

let cart = [];
let allProducts = [];

// ===============================
// HELPER FUNCTION
// ===============================

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// ===============================
// ADD TO CART
// ===============================


function addToCart(name, price, image) {

    const existingItem = cart.find(item => item.name === name);

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            name,
            price: Number(price),
            image,
            quantity: 1
        });
    }

    showCart();

    // Automatically scroll to Shopping Cart
    document.getElementById("cart").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}

// ===============================
// SHOW CART
// ===============================

function showCart() {

    const cartItems = document.getElementById("cartItems");

    let html = "";
    let total = 0;

    if (cart.length === 0) {

        html = `
            <div style="text-align:center;padding:40px;color:#999;">
                🛒 Your cart is empty
            </div>
        `;

    } else {

        cart.forEach((item, index) => {

            total += item.price * item.quantity;

            html += `
                <div class="cart-item">

                    <img src="${escapeHTML(item.image)}"
                         alt="${escapeHTML(item.name)}">

                    <div class="cart-info">

                        <h3>${escapeHTML(item.name)}</h3>

                        <p>₹${item.price}</p>

                        <div class="quantity-box">

                            <button onclick="decreaseQuantity(${index})">−</button>

                            <span>${item.quantity}</span>

                            <button onclick="increaseQuantity(${index})">+</button>

                        </div>

                    </div>

                    <button class="remove-btn"
                        onclick="removeItem(${index})">
                        ✖
                    </button>

                </div>
            `;

        });

    }

    cartItems.innerHTML = html;

    document.getElementById("total").innerText =
        `Total ₹${total}`;

}

// ===============================
// REMOVE CART ITEM
// ===============================

function removeItem(index) {

    cart.splice(index, 1);

    showCart();

}

// ===============================
// INCREASE QUANTITY
// ===============================

function increaseQuantity(index) {

    cart[index].quantity++;

    showCart();

}

// ===============================
// DECREASE QUANTITY
// ===============================

function decreaseQuantity(index) {

    if (cart[index].quantity > 1) {
        cart[index].quantity--;
    } else {
        cart.splice(index, 1);
    }

    showCart();

}

// ===============================
// CHECKOUT
// ===============================

async function checkout() {

    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    const nameInput = document.getElementById("customerName");
    const phoneInput = document.getElementById("customerPhone");
    const addressInput = document.getElementById("customerAddress");

    if (!nameInput || !phoneInput || !addressInput) {
        alert("Customer details fields are missing from your HTML.");
        return;
    }

    const customerName = nameInput.value.trim();
    const customerPhone = phoneInput.value.trim();
    const customerAddress = addressInput.value.trim();

    if (!customerName || !customerPhone || !customerAddress) {
        alert("Please enter your name, phone number and address.");
        return;
    }

    if (!/^[0-9]{10}$/.test(customerPhone)) {
        alert("Please enter a valid 10-digit mobile number.");
        return;
    }

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    const orderItems = cart.map(item => ({ ...item }));

    let msg = `Hello S.S.COLLECTION!%0A%0A`;
    msg += `*NEW ORDER*%0A%0A`;

    msg += `Customer Name: ${encodeURIComponent(customerName)}%0A`;
    msg += `Phone: ${encodeURIComponent(customerPhone)}%0A`;
    msg += `Address: ${encodeURIComponent(customerAddress)}%0A%0A`;

    msg += `*ORDER DETAILS*%0A%0A`;

    orderItems.forEach(item => {

        msg += `Product: ${encodeURIComponent(item.name)}%0A`;
        msg += `Price: ₹${item.price}%0A`;
        msg += `Quantity: ${item.quantity}%0A`;
        msg += `Image: ${encodeURIComponent(item.image)}%0A%0A`;

    });

    msg += `Total: ₹${total}`;

    // Open WhatsApp before awaiting Firebase
    const whatsappWindow = window.open("about:blank", "_blank");

    try {

        await addDoc(collection(db, "orders"), {

            customerName,
            customerPhone,
            customerAddress,
            items: orderItems,
            total,
            status: "Pending",
            createdAt: serverTimestamp()

        });

        const whatsappURL =
            `https://wa.me/919662581023?text=${msg}`;

        if (whatsappWindow) {
            whatsappWindow.location.href = whatsappURL;
        } else {
            window.location.href = whatsappURL;
        }

        alert("Order saved successfully!");

        cart = [];
        showCart();

        nameInput.value = "";
        phoneInput.value = "";
        addressInput.value = "";

    } catch (error) {

        console.error("Checkout error:", error);

        if (whatsappWindow) {
            whatsappWindow.close();
        }

        alert("Order could not be saved. Please try again.");

    }

}

// ===============================
// PRODUCT POPUP
// ===============================

function openPopup(product) {

    document.getElementById("popupImage").src = product.image;

    document.getElementById("popupName").innerText = product.name;

    document.getElementById("popupPrice").innerText =
        "₹" + product.price;

    document.getElementById("popupCategory").innerText =
        "Category: " + product.category;

    document.getElementById("popupDescription").innerText =
        product.description || "Premium quality product from SS COLLECTION.";

    document.getElementById("popupCartBtn").onclick = function () {

        addToCart(
            product.name,
            product.price,
            product.image
        );

        closePopup();

    };

    document.getElementById("productPopup").style.display = "flex";

}

function closePopup() {

    document.getElementById("productPopup").style.display = "none";

}

function outsideClose(event) {

    if (event.target.id === "productPopup") {
        closePopup();
    }

}

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {
        closePopup();
        closeQuickView();
    }

});

// ===============================
// QUICK VIEW
// ===============================

function openQuickView(name, price, image) {

    document.getElementById("quickImage").src = image;

    document.getElementById("quickName").innerText = name;

    document.getElementById("quickPrice").innerText =
        "₹" + price;

    document.getElementById("quickCart").onclick = function () {

        addToCart(name, price, image);

        closeQuickView();

    };

    document.getElementById("quickView").style.display = "flex";

}

function closeQuickView() {

    document.getElementById("quickView").style.display = "none";

}

// ===============================
// WISHLIST
// ===============================

function toggleWishlist(button) {

    if (button.classList.contains("active")) {

        button.classList.remove("active");
        button.innerHTML = "♡";

    } else {

        button.classList.add("active");
        button.innerHTML = "♥";

    }

}

// ===============================
// FILTER PRODUCTS
// ===============================

function filterProducts(category, event) {

    const cards = document.querySelectorAll(".card");

    cards.forEach(card => {

        if (category === "all" ||
            card.classList.contains(category)) {

            card.style.display = "";

        } else {

            card.style.display = "none";

        }

    });

    document.querySelectorAll(".category-buttons button")
        .forEach(btn => btn.classList.remove("active"));

    if (event) {
        event.target.classList.add("active");
    }

}

// ===============================
// SEARCH PRODUCTS
// ===============================

function searchProducts() {

    const value = document.getElementById("searchInput")
        .value.toLowerCase();

    const cards = document.querySelectorAll(".card");

    cards.forEach(card => {

        const name = card.querySelector("h3")
            .innerText.toLowerCase();

        card.style.display =
            name.includes(value) ? "" : "none";
    });

}

// ===============================
// SHARE PRODUCT
// ===============================

async function shareProduct(productId, productName) {

    const productUrl =
        `${window.location.origin}${window.location.pathname}?product=${encodeURIComponent(productId)}`;

    try {

        if (navigator.share) {

            await navigator.share({
                title: productName,
                text: `Check out ${productName} at S.S.COLLECTION!`,
                url: productUrl
            });

        } else {

            const whatsappText =
                `Check out ${productName} at S.S.COLLECTION!\n${productUrl}`;

            window.open(
                `https://wa.me/?text=${encodeURIComponent(whatsappText)}`,
                "_blank"
            );

        }

    } catch (error) {

        if (error.name !== "AbortError") {
            console.error("Share error:", error);
        }

    }

}

// ===============================
// LOAD PRODUCTS
// ===============================

async function loadProducts() {

    const productsContainer =
        document.getElementById("productsContainer");

    productsContainer.innerHTML = "<h2>Loading Products...</h2>";

    try {

        const snapshot = await getDocs(
            collection(db, "products")
        );

        allProducts = [];

        const newestFirst = [...snapshot.docs].sort((a, b) =>
        (b.data().createdAt?.toMillis?.() || 0) -
        (a.data().createdAt?.toMillis?.() || 0)
        );

        newestFirst.forEach(productDoc => {
            allProducts.push({
                id: productDoc.id,
                ...productDoc.data()
            });

        });

        // Newest products first
        allProducts.sort((a, b) =>
            (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)
        );

        productsContainer.innerHTML = "";

        if (allProducts.length === 0) {

            productsContainer.innerHTML =
                "<h2>No Products Available</h2>";

            return;

        }

        allProducts.forEach(product => {

            const card = document.createElement("div");

            const category =
                String(product.category || "").trim().toLowerCase();

            card.className = `card ${category}`;

            const imageBox = document.createElement("div");
            imageBox.className = "image-box";

                const badge = document.createElement("span");
                badge.className = "badge";
                badge.innerText = "NEW";

                // Show NEW only for today and the 2 days before
                const addedDate = product.createdAt?.toDate?.();
                let isNew = false;

                if (addedDate) {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    addedDate.setHours(0, 0, 0, 0);
                    isNew = Math.round((today - addedDate) / 86400000) <= 2;
                }

            const wishlist = document.createElement("button");
            wishlist.className = "wishlist-btn";
            wishlist.innerHTML = "♡";
            wishlist.addEventListener("click", event => {
                event.stopPropagation();
                toggleWishlist(wishlist);
            });

            const image = document.createElement("img");
            image.src = product.image;
            image.alt = product.name;
            image.loading = "lazy";

            image.addEventListener("click", event => {
                event.stopPropagation();
                openQuickView(
                    product.name,
                    product.price,
                    product.image
                );
            });

            imageBox.append(wishlist, image);

            if (isNew) {
                imageBox.prepend(badge);
            }

            const content = document.createElement("div");
            content.className = "card-content";

            const name = document.createElement("h3");
            name.innerText = product.name;

            const price = document.createElement("p");
            price.className = "price";
            price.innerText = "₹" + product.price;

            const cartButton = document.createElement("button");
            cartButton.innerText = "🛒 Add To Cart";

            cartButton.addEventListener("click", event => {
                event.stopPropagation();

                addToCart(
                    product.name,
                    product.price,
                    product.image
                );
            });

            const shareButton = document.createElement("button");
            shareButton.className = "share-product-btn";
            shareButton.innerHTML = "<span>↗</span> Share Product";

            shareButton.addEventListener("click", event => {
                event.stopPropagation();

                shareProduct(product.id, product.name);
            });

            content.append(
                name,
                price,
                cartButton,
                shareButton
            );

            card.append(imageBox, content);

            card.addEventListener("click", () => {
                openPopup(product);
            });

            productsContainer.appendChild(card);

        });

        // Open product directly from shared link

        const sharedProductId =
            new URLSearchParams(window.location.search)
                .get("product");

        if (sharedProductId) {

            const selectedProduct = allProducts.find(
                product => product.id === sharedProductId
            );

            if (selectedProduct) {

                openPopup(selectedProduct);

            } else {

                alert("Sorry! This product is no longer available.");

            }

        }

    } catch (error) {

        console.error("Product loading error:", error);

        productsContainer.innerHTML =
            "<h2>Unable to load products. Please refresh.</h2>";

    }

}

// ===============================
// BACK TO TOP
// ===============================

window.onscroll = function () {

    const btn = document.getElementById("topBtn");

    if (!btn) return;

    btn.style.display =
        document.documentElement.scrollTop > 300
            ? "block"
            : "none";

};

function topFunction() {

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}

// ===============================
// MAKE FUNCTIONS GLOBAL
// ===============================

window.addToCart = addToCart;
window.checkout = checkout;

window.filterProducts = filterProducts;
window.removeItem = removeItem;
window.increaseQuantity = increaseQuantity;
window.decreaseQuantity = decreaseQuantity;

window.searchProducts = searchProducts;
window.toggleWishlist = toggleWishlist;

window.openPopup = openPopup;
window.closePopup = closePopup;
window.outsideClose = outsideClose;

window.openQuickView = openQuickView;
window.closeQuickView = closeQuickView;

window.shareProduct = shareProduct;
window.topFunction = topFunction;

// ===============================
// START WEBSITE
// ===============================

showCart();
loadProducts();
