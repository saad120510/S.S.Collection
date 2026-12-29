
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
    collection,
    addDoc,
    getDocs,
    deleteDoc,
    doc,
    orderBy,
    query,
    updateDoc
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// ===============================
// GLOBAL VARIABLES
// ===============================

let currentEditingImages = [];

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
// PROTECT ADMIN PAGE
// ===============================

onAuthStateChanged(auth, user => {
    if (!user) {
        window.location.href = "login.html";
    }
});

// ===============================
// CLOUDINARY SETTINGS
// ===============================

const CLOUD_NAME = "davgdulu";
const UPLOAD_PRESET = "sscollection";

// ===============================
// IMAGE PREVIEW
// ===============================

document.getElementById("image").addEventListener("change", function () {

    const preview = document.getElementById("imagePreview");
    const files = Array.from(this.files);

    preview.innerHTML = "";

    files.forEach(file => {

        if (!file.type.startsWith("image/")) {
            return;
        }

        const img = document.createElement("img");
        const objectURL = URL.createObjectURL(file);

        img.src = objectURL;

        img.onload = () => URL.revokeObjectURL(objectURL);

        preview.appendChild(img);

    });

});

// ===============================
// UPLOAD MULTIPLE IMAGES
// ===============================

async function uploadMultipleImages(files) {

    const imageURLs = [];

    for (const file of files) {

        if (!file.type.startsWith("image/")) {
            throw new Error("Please select only image files.");
        }

        const formData = new FormData();

        formData.append("file", file);
        formData.append("upload_preset", UPLOAD_PRESET);

        const response = await fetch(
            `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
            {
                method: "POST",
                body: formData
            }
        );

        const data = await response.json();

        if (!response.ok || !data.secure_url) {
            throw new Error(data.error?.message || "Image upload failed.");
        }

        imageURLs.push(data.secure_url);

    }

    return imageURLs;

}

// ===============================
// RESET PRODUCT FORM
// ===============================

function resetProductForm() {

    document.getElementById("productId").value = "";
    document.getElementById("image").value = "";
    document.getElementById("name").value = "";
    document.getElementById("price").value = "";
    document.getElementById("description").value = "";
    document.getElementById("category").selectedIndex = 0;

    document.getElementById("imagePreview").innerHTML = "";

    document.getElementById("saveBtn").innerText = "Add Product";

    currentEditingImages = [];

}

// ===============================
// SAVE PRODUCT - ADD / UPDATE
// ===============================

window.saveProduct = async function () {

    const productId = document.getElementById("productId").value;

    const files = Array.from(
        document.getElementById("image").files
    );

    const name = document.getElementById("name").value.trim();

    const price = Number(
        document.getElementById("price").value
    );

    const category = document.getElementById("category").value;

    const description =
        document.getElementById("description").value.trim();

    if (!name || !document.getElementById("price").value || price <= 0) {
        alert("Please enter a valid product name and price.");
        return;
    }

    if (!productId && files.length === 0) {
        alert("Please select at least one product image.");
        return;
    }

    if (files.length > 0 && files.some(file => !file.type.startsWith("image/"))) {
        alert("Please select only image files.");
        return;
    }

    const saveButton = document.getElementById("saveBtn");

    saveButton.disabled = true;
    saveButton.innerText = "Uploading... Please Wait";

    try {

        let imageURLs = [...currentEditingImages];

        // Upload new images if selected
        if (files.length > 0) {

            imageURLs = await uploadMultipleImages(files);

        }

        if (imageURLs.length === 0) {
            alert("Please select at least one product image.");
            return;
        }

        const productData = {

            name,
            price,
            category,
            description,

            // First image for compatibility
            image: imageURLs[0],

            // All product images
            images: imageURLs

        };

        if (productId) {

            await updateDoc(
                doc(db, "products", productId),
                productData
            );

            alert("Product Updated Successfully!");

        } else {

            productData.createdAt = new Date();

            await addDoc(
                collection(db, "products"),
                productData
            );

            alert("Product Added Successfully!");

        }

        resetProductForm();

        await loadProducts();

    } catch (error) {

        console.error("Product save error:", error);

        alert("Something went wrong: " + error.message);

    } finally {

        saveButton.disabled = false;

        if (document.getElementById("productId").value) {
            saveButton.innerText = "Update Product";
        } else {
            saveButton.innerText = "Add Product";
        }

    }

};

// Keep compatibility with old button/function references
window.uploadProduct = window.saveProduct;

// ===============================
// LOAD PRODUCTS
// ===============================

async function loadProducts() {

    const productsDiv = document.getElementById("products");

    productsDiv.innerHTML = "<p>Loading Products...</p>";

    try {

        const snapshot = await getDocs(
            collection(db, "products")
        );

        productsDiv.innerHTML = "";

        if (snapshot.empty) {
            productsDiv.innerHTML = "<p>No Products Available.</p>";
            return;
        }

        snapshot.forEach(productDoc => {

            const data = productDoc.data();

            // Support old products with one image
            const images = Array.isArray(data.images) && data.images.length
                ? data.images
                : (data.image ? [data.image] : []);

            const card = document.createElement("div");
            card.className = "product-card";

            const gallery = document.createElement("div");
            gallery.className = "admin-image-gallery";

            images.forEach(url => {

                const img = document.createElement("img");

                img.src = url;
                img.alt = data.name || "Product image";
                img.loading = "lazy";

                gallery.appendChild(img);

            });

            const title = document.createElement("h3");
            title.textContent = data.name || "Unnamed Product";

            const price = document.createElement("p");
            price.textContent = "₹" + data.price;

            const category = document.createElement("small");
            category.textContent = data.category || "";

            const buttons = document.createElement("div");
            buttons.style.cssText =
                "display:flex;gap:10px;margin-top:15px;flex-wrap:wrap;";

            const editButton = document.createElement("button");
            editButton.textContent = "✏️ Edit";

            editButton.addEventListener("click", () => {

                window.editProduct(
                    productDoc.id,
                    data,
                    images
                );

            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "🗑 Delete";
            deleteButton.style.background = "#ff3b30";

            deleteButton.addEventListener("click", () => {
                window.deleteProduct(productDoc.id);
            });

            buttons.append(editButton, deleteButton);

            card.append(
                gallery,
                title,
                price,
                category,
                buttons
            );

            productsDiv.appendChild(card);

        });

    } catch (error) {

        console.error("Load products error:", error);

        productsDiv.innerHTML = "<p>Unable to load products.</p>";

    }

}

// ===============================
// EDIT PRODUCT
// ===============================

window.editProduct = function (id, data, images) {

    document.getElementById("productId").value = id;

    document.getElementById("name").value = data.name || "";

    document.getElementById("price").value = data.price || "";

    document.getElementById("category").value = data.category || "Watch";

    document.getElementById("description").value =
        data.description || "";

    document.getElementById("image").value = "";

    currentEditingImages = [...images];

    // Show existing photos
    const preview = document.getElementById("imagePreview");

    preview.innerHTML = "";

    currentEditingImages.forEach(url => {

        const img = document.createElement("img");

        img.src = url;
        img.alt = "Existing product image";

        preview.appendChild(img);

    });

    document.getElementById("saveBtn").innerText = "Update Product";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};

// ===============================
// DELETE PRODUCT
// ===============================

window.deleteProduct = async function (id) {

    if (!confirm("Delete this product?")) return;

    try {

        await deleteDoc(doc(db, "products", id));

        alert("Product Deleted!");

        await loadProducts();

    } catch (error) {

        console.error(error);

        alert("Unable to delete product.");

    }

};

// ===============================
// LOAD ORDERS
// ===============================

async function loadOrders() {

    const ordersDiv = document.getElementById("orders");

    ordersDiv.innerHTML = "<p>Loading Orders...</p>";

    try {

        const q = query(
            collection(db, "orders"),
            orderBy("createdAt", "desc")
        );

        const snapshot = await getDocs(q);

        if (snapshot.empty) {

            ordersDiv.innerHTML = "<p>No Orders Yet</p>";
            return;

        }

        ordersDiv.innerHTML = "";

        snapshot.forEach(order => {

            const data = order.data();

            const card = document.createElement("div");
            card.className = "product-card";

            const customer = document.createElement("h3");
            customer.textContent = "👤 " + (data.customerName || "");

            const phone = document.createElement("p");
            phone.textContent = "📞 " + (data.customerPhone || "");

            const address = document.createElement("p");
            address.textContent = "📍 " + (data.customerAddress || "");

            card.append(customer, phone, address);

            (data.items || []).forEach(item => {

                const itemDiv = document.createElement("div");
                itemDiv.style.marginTop = "15px";

                const img = document.createElement("img");
                img.src = item.image || item.images?.[0] || "";
                img.alt = item.name || "Ordered product";
                img.style.cssText =
                    "width:80px;height:80px;object-fit:cover;border-radius:8px;";

                const itemName = document.createElement("p");
                itemName.textContent = item.name || "";

                const quantity = document.createElement("p");
                quantity.textContent = "Qty: " + item.quantity;

                const itemPrice = document.createElement("p");
                itemPrice.textContent = "₹" + item.price;

                itemDiv.append(img, itemName, quantity, itemPrice);

                card.appendChild(itemDiv);

            });

            const total = document.createElement("h3");
            total.textContent = "Total ₹" + data.total;
            total.style.color = "gold";

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "🗑 Delete Order";
            deleteButton.style.cssText =
                "background:#ff3b30;margin-top:15px;";

            deleteButton.addEventListener("click", () => {
                window.deleteOrder(order.id);
            });

            card.append(total, deleteButton);

            ordersDiv.appendChild(card);

        });

    } catch (error) {

        console.error("Load orders error:", error);

        ordersDiv.innerHTML = "<p>Unable to load orders.</p>";

    }

}

// ===============================
// DELETE ORDER
// ===============================

window.deleteOrder = async function (id) {

    if (!confirm("Delete this order?")) return;

    try {

        await deleteDoc(doc(db, "orders", id));

        alert("Order Deleted!");

        await loadOrders();

    } catch (error) {

        console.error(error);

        alert("Unable to delete order.");

    }

};

// ===============================
// LOGOUT
// ===============================

window.logout = async function () {

    await signOut(auth);

    alert("Logged Out!");

    window.location.href = "login.html";

};

// ===============================
// START
// ===============================

loadProducts();
loadOrders();
