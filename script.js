// Configurações principais: troque estes valores antes de publicar.
const CONFIG = {
  orderEmail: "apex3dfuture@gmail.com",
  whatsappNumber: "5591984136534"
};

// Edite esta lista para alterar produtos, preços, descrições e fotos do catálogo.
const products = [
  // Adicione cada produto neste formato (sem as barras //):
  // {
  //   id: "nome-unico-do-produto",
  //   name: "Nome do produto",
  //   category: "Geek", // Geek, Utensílios, Decoração, Kpop, Dummys, Acessórios ou Kit Dummy Soldado
  //   price: 25,
  //   description: "Descrição curta.",
  //   image: "Fotos/pasta/foto.jpg"
  // },
];

// Opcional: troca o nome exibido de um produto pelo id.
const productTextOverrides = {};

function normalizeSearchText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function getSearchWords(value) {
  return normalizeSearchText(value)
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((word) => word.length > 1);
}

function uniqueWords(words) {
  return Array.from(new Set(words));
}

function getProductTags(product) {
  const baseWords = getSearchWords([
    product.id,
    product.name,
    product.category,
    product.description,
    product.priceLabel || ""
  ].join(" "));

  const synonymTags = [];
  const text = normalizeSearchText(baseWords.join(" "));
  const addWhen = (pattern, tags) => {
    if (pattern.test(text)) synonymTags.push(...tags);
  };
  addWhen(/kpop|bts|tinytan|army|korean|lightstick|light stick|arirang/, ["kpop", "bts", "musica", "show", "fandom", "presente"]);
  addWhen(/dummy|armor|armadura|arma|gun|metralhadora|mascara|colete|bota|jetpack|shield|escudo/, ["dummy", "boneco", "figura", "acessorio", "customizacao"]);
  addWhen(/lobo|gato|cachorro|coelho|coruja|pantera|jesus|bonsai|flor|tulip|vaso|caveira/, ["decoracao", "mesa", "estante", "presente"]);
  addWhen(/balde|pipoca|porta|organizador|suporte|prateleira|headphone|pincel|cosmetico/, ["utensilio", "organizador", "casa", "setup"]);
  addWhen(/minecraft|pikachu|pac|f1|formula|cubone|lego|valorant/, ["geek", "gamer", "colecionavel", "presente"]);

  return uniqueWords([...baseWords, ...synonymTags]).slice(0, 18);
}

function productMatchesSearch(product, query) {
  const terms = getSearchWords(query);
  if (!terms.length) return true;
  return terms.every((term) => product.searchIndex.includes(term));
}
products.forEach((product) => {
  Object.assign(product, productTextOverrides[product.id] || {});

  product.searchTags = getProductTags(product);
  product.searchIndex = normalizeSearchText(product.searchTags.join(" "));
});

const TEMPORARILY_HIDDEN_CATEGORIES = [];

const cart = new Map();

const productGrid = document.querySelector("[data-product-grid]");
const cartPanel = document.querySelector("[data-cart-panel]");
const cartItems = document.querySelector("[data-cart-items]");
const cartCount = document.querySelector("[data-cart-count]");
const cartTotal = document.querySelector("[data-cart-total]");
const checkoutForm = document.querySelector("[data-checkout-form]");
const customForm = document.querySelector("[data-custom-form]");
const orderSummaryInput = document.querySelector("[data-order-summary]");
const orderStatus = document.querySelector("[data-order-status]");
const customStatus = document.querySelector("[data-custom-status]");
const successMessage = document.querySelector("[data-success-message]");
const whatsappLink = document.querySelector("[data-whatsapp-link]");
const customWhatsappLink = document.querySelector("[data-whatsapp-link-custom]");
const floatingWhatsapp = document.querySelector("[data-floating-whatsapp]");
const filterButtons = document.querySelectorAll("[data-filter]");
const searchInput = document.querySelector("[data-product-search]");
let selectedCategory = "Todos";

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

function formatMoney(value) {
  return money.format(value);
}

function getCartItems() {
  return Array.from(cart.values());
}

function isProductFreeInCart(product) {
  return product.freeWithProductId && cart.has(product.freeWithProductId);
}

function getProductPrice(product) {
  if (isProductFreeInCart(product)) return 0;
  return typeof product.price === "number" ? product.price : 0;
}

function getProductPriceLabel(product) {
  if (isProductFreeInCart(product)) return "R$ 0,00 com Dummy 13";
  if (product.priceLabel) return product.priceLabel;
  return typeof product.price === "number" ? formatMoney(product.price) : "Sob consulta";
}

function hasConsultationItems() {
  return getCartItems().some((item) => typeof item.product.price !== "number");
}

const PRODUCT_COLOR_SWATCHES = [
  { name: "Branco", color: "#ffffff" },
  { name: "Preto", color: "#080808" },
  { name: "Azul", color: "#2f7df6" },
  { name: "Rosa", color: "#ff8fc7" },
  { name: "Verde", color: "#2fbe63" },
  { name: "Amarelo", color: "#ffd318" },
  { name: "Lavanda", color: "#8b5cf6" },
  { name: "Vermelho", color: "#ef3030" }
];

function shouldShowProductColorSwatches(product) {
  if (product.hideColorSwatches) return false;

  const alwaysCustomizableCategories = ["Utensílios", "Acessórios", "Dummys", "Kit Dummy Soldado"];
  if (alwaysCustomizableCategories.includes(product.category)) return true;

  const searchableText = normalizeSearchText(`${product.name} ${product.description}`);
  if (product.category === "Geek") {
    return /balde|bucket|porta|holder|stand|suporte|knife|faca|batarang|blaster|custom|name|nome/.test(searchableText);
  }

  if (product.category === "Decoração") {
    return /vaso|vase|flor|flower|bonsai|cubo|bowl|porta|holder|organizer|box|caixa/.test(searchableText);
  }

  return false;
}

function productColorSwatchesTemplate(product) {
  if (!shouldShowProductColorSwatches(product)) return "";

  return `
        <div class="product-palette" aria-label="Cores disponíveis para ${product.name}">
          ${PRODUCT_COLOR_SWATCHES.map((swatch) => `<span style="--swatch: ${swatch.color}" title="${swatch.name}"></span>`).join("")}
        </div>`;
}

function getCartTotal() {
  return getCartItems().reduce((total, item) => total + getProductPrice(item.product) * item.quantity, 0);
}

function productCardTemplate(product) {
  return `
    <article class="product-card">
      <div class="product-image">
        <img src="${product.image}" alt="${product.name}" loading="lazy">
      </div>
      <div class="product-info">
        <span class="product-category">${product.category}</span>
        <h3>${product.name}</h3>
        <p>${product.description}</p>
        ${productColorSwatchesTemplate(product)}
        ${product.calculation ? `
          <div class="kit-calculation">
            <strong>Preço do kit: ${formatMoney(product.calculation.kitPrice)}</strong>
            <span>Itens avulsos separados: ${formatMoney(product.calculation.individualTotal)}</span>
            <span>Desconto no kit: ${formatMoney(product.calculation.discount)}</span>
            <small>${product.calculation.note}</small>
          </div>
        ` : ""}
        ${product.kitImages ? `
          <div class="kit-gallery" data-kit-gallery data-kit-index="0" aria-label="Itens visuais inclusos no kit">
            <button class="kit-gallery-arrow kit-gallery-prev" type="button" data-kit-prev aria-label="Imagem anterior do kit">‹</button>
            <div class="kit-gallery-frame">
              ${[product.image, ...product.kitImages].map((image, index) => `
                <img class="${index === 0 ? "is-active" : ""}" src="${image}" alt="Item ${index + 1} do ${product.name}" loading="lazy">
              `).join("")}
            </div>
            <button class="kit-gallery-arrow kit-gallery-next" type="button" data-kit-next aria-label="Próxima imagem do kit">›</button>
            <span class="kit-gallery-count" data-kit-count>1 / ${product.kitImages.length + 1}</span>
          </div>
        ` : ""}
        <div class="product-footer${product.variantOptions ? " product-footer-variants" : ""}">
          <span class="price">${getProductPriceLabel(product)}</span>
          ${product.variantOptions ? `
            <div class="variant-actions">
              ${product.variantOptions.map((variant) => `
                <button class="product-button variant-button" type="button" data-add-product="${variant.productId}">
                  <span>${variant.label}</span>
                  <strong>${variant.priceLabel}</strong>
                </button>
              `).join("")}
            </div>
          ` : (product.unavailable ? `<button class="product-button is-unavailable" type="button" disabled aria-disabled="true">Indisponível</button>` : `<button class="product-button" type="button" data-add-product="${product.id}">Adicionar</button>`)}
        </div>
      </div>
    </article>
  `;
}

const PREVIEW_PER_CATEGORY = 8;

function renderProducts(category = selectedCategory) {
  selectedCategory = category;
  if (!products.length) {
    productGrid.classList.remove("is-grouped");
    productGrid.innerHTML = '<p class="empty-results">Estamos atualizando o catálogo. Enquanto isso, fale com a gente pelo WhatsApp ou peça uma peça personalizada.</p>';
    return;
  }
  const query = searchInput ? searchInput.value : "";
  const categoryOrder = ["Geek", "Utensílios", "Decoração", "Kpop", "Dummys", "Acessórios", "Kit Dummy Soldado"];
  const catalogProducts = products.filter((product) => !product.hiddenFromCatalog && !TEMPORARILY_HIDDEN_CATEGORIES.includes(product.category) && productMatchesSearch(product, query));

  if (category === "Todos") {
    productGrid.classList.add("is-grouped");
    const groupedMarkup = categoryOrder.map((groupName) => {
      const groupProducts = catalogProducts.filter((product) => product.category === groupName);
      if (!groupProducts.length) return "";

      return `
        <section class="category-section" aria-label="${groupName}">
          <div class="category-heading">
            <h3>${groupName}</h3>
            <span>${groupProducts.length} produtos</span>
          </div>
          <div class="category-products">
            ${(query ? groupProducts : groupProducts.slice(0, PREVIEW_PER_CATEGORY)).map(productCardTemplate).join("")}
          </div>
          ${!query && groupProducts.length > PREVIEW_PER_CATEGORY ? `<button class="see-all" type="button" data-see-all="${groupName}">Ver todos os ${groupProducts.length} produtos de ${groupName}</button>` : ""}
        </section>
      `;
    }).join("");

    productGrid.innerHTML = groupedMarkup || `<p class="empty-results">Nenhum produto encontrado para "${query}".</p>`;
    return;
  }

  const visibleProducts = catalogProducts.filter((product) => product.category === category);
  productGrid.classList.remove("is-grouped");
  productGrid.innerHTML = visibleProducts.length
    ? visibleProducts.map(productCardTemplate).join("")
    : `<p class="empty-results">Nenhum produto encontrado para "${query}" nesta categoria.</p>`;
}

function renderCart() {
  const items = getCartItems();
  const totalQuantity = items.reduce((total, item) => total + item.quantity, 0);
  const consultationText = hasConsultationItems() ? " + itens sob consulta" : "";

  cartCount.textContent = totalQuantity;
  cartTotal.textContent = `${formatMoney(getCartTotal())}${consultationText}`;

  if (!items.length) {
    cartItems.innerHTML = '<p class="empty-cart">Seu carrinho está vazio. Escolha um produto no catálogo para começar o pedido.</p>';
    return;
  }

  cartItems.innerHTML = items.map(({ product, quantity }) => {
    const subtotal = getProductPrice(product) * quantity;
    const subtotalLabel = typeof product.price === "number" ? formatMoney(subtotal) : "Sob consulta";
    const bonusNote = product.freeWithProductId
      ? (isProductFreeInCart(product)
        ? "<em>Brinde ativo porque o Dummy 13 está no carrinho.</em>"
        : "<em>Sem o Dummy 13 no carrinho, este pack custa R$ 3,00.</em>")
      : "";

    return `
      <article class="cart-item">
        <img src="${product.image}" alt="${product.name}">
        <div>
          <h3>${product.name}</h3>
          <small>${getProductPriceLabel(product)} cada - Subtotal: ${subtotalLabel}</small>
          ${bonusNote}
          <div class="cart-controls">
            <div class="quantity-control" aria-label="Quantidade de ${product.name}">
              <button class="quantity-btn" type="button" data-decrease="${product.id}" aria-label="Diminuir quantidade">-</button>
              <span>${quantity}</span>
              <button class="quantity-btn" type="button" data-increase="${product.id}" aria-label="Aumentar quantidade">+</button>
            </div>
            <button class="remove-btn" type="button" data-remove="${product.id}">Remover</button>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function addToCart(productId) {
  const product = products.find((item) => item.id === productId);
  if (!product) return;

  const currentItem = cart.get(productId);
  cart.set(productId, {
    product,
    quantity: currentItem ? currentItem.quantity + 1 : 1
  });

  if (productId === "dummy-13-version-1" && !cart.has("dummy-weapons-pack-v2")) {
    const weaponsPack = products.find((item) => item.id === "dummy-weapons-pack-v2");
    if (weaponsPack) {
      cart.set("dummy-weapons-pack-v2", {
        product: weaponsPack,
        quantity: 1
      });
    }
  }

  renderCart();
  openCart();
}

function changeQuantity(productId, amount) {
  const currentItem = cart.get(productId);
  if (!currentItem) return;

  const nextQuantity = currentItem.quantity + amount;
  if (nextQuantity <= 0) {
    cart.delete(productId);
  } else {
    cart.set(productId, { ...currentItem, quantity: nextQuantity });
  }

  renderCart();
}

function moveKitGallery(button, direction) {
  const gallery = button.closest("[data-kit-gallery]");
  if (!gallery) return;

  const images = Array.from(gallery.querySelectorAll(".kit-gallery-frame img"));
  if (!images.length) return;

  const currentIndex = Number(gallery.dataset.kitIndex || 0);
  const nextIndex = (currentIndex + direction + images.length) % images.length;

  images[currentIndex].classList.remove("is-active");
  images[nextIndex].classList.add("is-active");
  gallery.dataset.kitIndex = String(nextIndex);

  const counter = gallery.querySelector("[data-kit-count]");
  if (counter) counter.textContent = `${nextIndex + 1} / ${images.length}`;
}

function openCart() {
  cartPanel.classList.add("is-open");
  cartPanel.setAttribute("aria-hidden", "false");
  document.body.classList.add("is-cart-open");
}

function closeCart() {
  cartPanel.classList.remove("is-open");
  cartPanel.setAttribute("aria-hidden", "true");
  document.body.classList.remove("is-cart-open");
}

function buildOrderSummary(formData) {
  const items = getCartItems();
  const lines = items.map(({ product, quantity }) => {
    const subtotal = getProductPrice(product) * quantity;
    const priceLabel = getProductPriceLabel(product);
    const subtotalLabel = typeof product.price === "number" ? formatMoney(subtotal) : "Sob consulta";
    return `${quantity}x ${product.name} - ${priceLabel} cada - subtotal ${subtotalLabel}`;
  });
  const totalLabel = hasConsultationItems()
    ? `${formatMoney(getCartTotal())} + itens sob consulta`
    : formatMoney(getCartTotal());

  return [
    "Pedido Apex 3D",
    "",
    ...lines,
    "",
    `Total geral: ${totalLabel}`,
    "",
    "Dados do cliente:",
    `Nome: ${formData.get("Nome")}`,
    `Telefone: ${formData.get("Telefone")}`,
    `E-mail: ${formData.get("Email")}`,
    `Cidade/Bairro: ${formData.get("Cidade/Bairro")}`,
    `Observações: ${formData.get("Observações") || "Sem observações"}`,
    "",
    "Produção: produto sob encomenda.",
    "Processo do pedido: para saber prazo, produção e próximos passos, contate a Apex 3D no WhatsApp.",
    "Pagamento: será combinado depois pelo WhatsApp via Pix."
  ].join("\n");
}

function buildWhatsAppUrl(customerName) {
  const message = `Olá, Apex 3D! Acabei de fazer um pedido no site em nome de ${customerName}. Quero saber o processo do pedido sob encomenda e finalizar pelo WhatsApp.`;
  return `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

function buildCustomWhatsAppUrl() {
  const message = "Olá, Apex 3D! Quero solicitar uma impressão 3D personalizada.";
  return `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

function showSuccess(customerName) {
  whatsappLink.href = buildWhatsAppUrl(customerName);
  successMessage.hidden = false;
  orderStatus.textContent = "";
  successMessage.scrollIntoView({ behavior: "smooth", block: "center" });
}

function showOrderError(message) {
  orderStatus.textContent = message;
  orderStatus.classList.add("is-error");
}

function showStatus(statusElement, message, isError = false) {
  statusElement.textContent = message;
  statusElement.classList.toggle("is-error", isError);
}

function getFriendlyFormSubmitError(errorMessage) {
  if (errorMessage.includes("HTML files")) {
    return "O FormSubmit não envia pedidos quando o site é aberto direto pelo arquivo index.html. Publique no GitHub Pages ou rode o site por um servidor local e teste novamente.";
  }

  return `Não foi possível enviar pelo FormSubmit. Detalhe: ${errorMessage}. Se for o primeiro teste, confirme o e-mail de ativação enviado pelo FormSubmit para apex3dfuture@gmail.com e tente novamente.`;
}

document.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add-product]");
  const increaseButton = event.target.closest("[data-increase]");
  const decreaseButton = event.target.closest("[data-decrease]");
  const removeButton = event.target.closest("[data-remove]");
  const kitPrevButton = event.target.closest("[data-kit-prev]");
  const kitNextButton = event.target.closest("[data-kit-next]");

  if (addButton) addToCart(addButton.dataset.addProduct);
  if (increaseButton) changeQuantity(increaseButton.dataset.increase, 1);
  if (decreaseButton) changeQuantity(decreaseButton.dataset.decrease, -1);
  if (kitPrevButton) moveKitGallery(kitPrevButton, -1);
  if (kitNextButton) moveKitGallery(kitNextButton, 1);
  if (removeButton) {
    cart.delete(removeButton.dataset.remove);
    renderCart();
  }
});

document.querySelectorAll("[data-open-cart]").forEach((button) => {
  button.addEventListener("click", openCart);
});

document.querySelectorAll("[data-close-cart]").forEach((button) => {
  button.addEventListener("click", closeCart);
});

function selectCategory(category) {
  filterButtons.forEach((item) => {
    const isActive = item.dataset.filter === category;
    item.classList.toggle("is-active", isActive);
    item.setAttribute("aria-pressed", String(isActive));
    if (isActive) {
      const tabs = item.parentElement;
      tabs.scrollTo({ left: item.offsetLeft - tabs.offsetLeft - 16, behavior: "smooth" });
    }
  });
  renderProducts(category);
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectCategory(button.dataset.filter);
    productGrid.scrollIntoView({ block: "start" });
  });
});

productGrid.addEventListener("click", (event) => {
  const seeAll = event.target.closest("[data-see-all]");
  if (!seeAll) return;
  selectCategory(seeAll.dataset.seeAll);
  productGrid.scrollIntoView({ block: "start" });
});

if (searchInput) {
  searchInput.addEventListener("input", () => renderProducts(selectedCategory));
}

checkoutForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const items = getCartItems();
  const formData = new FormData(checkoutForm);
  const customerName = formData.get("Nome") || "cliente";
  const submitButton = checkoutForm.querySelector(".submit-order");

  if (!items.length) {
    alert("Adicione pelo menos um produto ao carrinho antes de confirmar o pedido.");
    return;
  }

  const orderSummary = buildOrderSummary(formData);
  orderSummaryInput.value = orderSummary;
  formData.set("Resumo do pedido", orderSummary);
  formData.set("_replyto", formData.get("Email"));
  formData.set("_url", window.location.href);

  // Enquanto o e-mail estiver como exemplo, o site permite testar o fluxo sem enviar pedido real.
  if (CONFIG.orderEmail === "seu-email@exemplo.com") {
    console.info(orderSummary);
    showSuccess(customerName);
    return;
  }

  orderStatus.classList.remove("is-error");
  orderStatus.textContent = "Enviando pedido...";
  submitButton.disabled = true;
  submitButton.textContent = "Enviando...";

  try {
    const response = await fetch(`https://formsubmit.co/ajax/${CONFIG.orderEmail}`, {
      method: "POST",
      headers: {
        "Accept": "application/json"
      },
      body: formData
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.message || "O FormSubmit recusou o envio.");
    }

    showSuccess(customerName);
    checkoutForm.reset();
  } catch (error) {
    showOrderError(getFriendlyFormSubmitError(error.message));
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Confirmar pedido";
  }
});

customForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(customForm);
  const submitButton = customForm.querySelector(".submit-order");
  formData.set("_replyto", formData.get("Email"));
  formData.set("_url", window.location.href);

  if (CONFIG.orderEmail === "seu-email@exemplo.com") {
    console.info(Object.fromEntries(formData.entries()));
    showStatus(customStatus, "Solicitação registrada para teste. Configure o e-mail real para enviar.");
    return;
  }

  showStatus(customStatus, "Enviando solicitação...");
  submitButton.disabled = true;
  submitButton.textContent = "Enviando...";

  try {
    const response = await fetch(`https://formsubmit.co/ajax/${CONFIG.orderEmail}`, {
      method: "POST",
      headers: {
        "Accept": "application/json"
      },
      body: formData
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.message || "O FormSubmit recusou o envio.");
    }

    showStatus(customStatus, "Solicitação enviada! A Apex 3D vai combinar os detalhes pelo WhatsApp.");
    customForm.reset();
  } catch (error) {
    showStatus(customStatus, getFriendlyFormSubmitError(error.message), true);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Enviar solicitação";
  }
});

renderProducts();
renderCart();

const customWhatsappUrl = buildCustomWhatsAppUrl();
customWhatsappLink.href = customWhatsappUrl;
floatingWhatsapp.href = customWhatsappUrl;











































