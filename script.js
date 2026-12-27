// Configurações principais: troque estes valores antes de publicar.
const CONFIG = {
  orderEmail: "apex3dart2026@gmail.com",
  // Cole aqui o link do Google Apps Script para receber o e-mail com visual personalizado.
  // Enquanto estiver vazio, o envio é feito pelo FormSubmit.
  emailScriptUrl: "https://script.google.com/macros/s/AKfycbwiM8NDjtNYm_ZDWc8RZIyACR1mpyTDyjFlUcLwYnWJltAWGQpUv4y9Xhi8cXQSeRUvKA/exec",
  whatsappNumber: "5591984136534"
};

// Edite esta lista para alterar produtos, preços, descrições e fotos do catálogo.
const products = [
  // Adicione cada produto neste formato (sem as barras //):
  // {
  //   id: "nome-unico-do-produto",
  //   name: "Nome do produto",
  //   category: "Geek", // Natal, Geek, Utensílios, Decoração, Kpop, Dummys, Acessórios ou Kit Dummy Soldado
  //   price: 25,
  //   description: "Descrição curta.",
  //   image: "Fotos/pasta/foto.jpg"
  // },
  {
    id: "natal-feliz-natal-floco",
    name: "Feliz Natal com floco de neve",
    category: "Natal",
    price: 12,
    description: "Letreiro decorativo de mesa, 14 cm. Impressão em cerca de 2 h. Escolha a cor ao pedir.",
    image: "Fotos/natal/feliz-natal-floco.webp",
    model: "modelos/feliz-natal-floco",
    colors: [{ name: "Amarelo", hex: "#ffde0a" }, { name: "Verde", hex: "#2b8c18" }, { name: "Vermelho", hex: "#cc2b2b" }, { name: "Azul", hex: "#142c85" }, { name: "Branco", hex: "#ffffff" }, { name: "Cinza", hex: "#8a8585" }, { name: "Bege", hex: "#bf9063" }, { name: "Preto", hex: "#000000" }, { name: "Rosa", hex: "#b52c82" }]
  },
  {
    id: "natal-porta-guardanapo-arvore",
    name: "Porta Guardanapo Árvore de Natal",
    category: "Natal",
    price: 14.5,
    description: "Porta guardanapo em formato de árvore, 16 cm. Impressão em cerca de 3 h. Escolha a cor ao pedir.",
    image: "Fotos/natal/porta-guardanapo-arvore.webp",
    model: "modelos/porta-guardanapo-arvore",
    colors: [{ name: "Vermelho", hex: "#cc2b2b" }, { name: "Cinza", hex: "#8a8585" }, { name: "Branco", hex: "#ffffff" }, { name: "Amarelo", hex: "#ffde0a" }, { name: "Preto", hex: "#000000" }, { name: "Verde", hex: "#2b8c18" }, { name: "Azul", hex: "#142c85" }, { name: "Rosa", hex: "#b52c82" }, { name: "Bege", hex: "#bf9063" }]
  },
  {
    id: "natal-decoracao-natal",
    name: "Decoração de Natal",
    category: "Natal",
    price: 18,
    description: "Decoração de Natal de 10 cm. Impressão em cerca de 5 h. Escolha a cor ao pedir.",
    image: "Fotos/natal/decoracao-de-natal.webp",
    model: "modelos/decoracao-de-natal",
    colors: [{ name: "Amarelo", hex: "#ffde0a" }, { name: "Verde", hex: "#2b8c18" }, { name: "Vermelho", hex: "#cc2b2b" }, { name: "Azul", hex: "#142c85" }, { name: "Branco", hex: "#ffffff" }, { name: "Cinza", hex: "#8a8585" }, { name: "Bege", hex: "#bf9063" }, { name: "Preto", hex: "#000000" }, { name: "Rosa", hex: "#b52c82" }]
  },
  {
    id: "natal-alce-tricotado",
    name: "Decoração de Alce de Natal Tricotado",
    category: "Natal",
    price: 8.5,
    description: "Alce de Natal em estilo tricô, 8 cm. Impressão em cerca de 3 h. Escolha a cor ao pedir.",
    image: "Fotos/natal/alce-natal-tricotado.webp",
    model: "modelos/alce-natal-tricotado",
    colors: [{ name: "Amarelo", hex: "#ffde0a" }, { name: "Verde", hex: "#2b8c18" }, { name: "Vermelho", hex: "#cc2b2b" }, { name: "Azul", hex: "#142c85" }, { name: "Branco", hex: "#ffffff" }, { name: "Cinza", hex: "#8a8585" }, { name: "Bege", hex: "#bf9063" }, { name: "Preto", hex: "#000000" }, { name: "Rosa", hex: "#b52c82" }]
  },
  {
    id: "natal-decoracoes-trio",
    name: "Decorações de Natal",
    category: "Natal",
    price: 15.5,
    description: "Conjunto de 3 decorações de Natal. Impressão em cerca de 7 h. Rena, gnomo e boneco de neve. Escolha a cor de cada peça ao pedir.",
    image: "Fotos/natal/decoracoes-de-natal.webp",
    model: "modelos/decoracoes-de-natal",
    grupos: ["Rena", "Gnomo", "Boneco de neve"],
    colors: [{ name: "Amarelo", hex: "#ffde0a" }, { name: "Verde", hex: "#2b8c18" }, { name: "Vermelho", hex: "#cc2b2b" }, { name: "Azul", hex: "#142c85" }, { name: "Branco", hex: "#ffffff" }, { name: "Cinza", hex: "#8a8585" }, { name: "Bege", hex: "#bf9063" }, { name: "Preto", hex: "#000000" }, { name: "Rosa", hex: "#b52c82" }]
  },
  {
    id: "natal-arvore-espiral",
    name: "Árvore de Natal em espiral com Estrela",
    category: "Natal",
    price: 14,
    description: "Trio de árvores de Natal em espiral com estrela, 7 cm. Impressão em cerca de 6 h. Escolha a cor de cada árvore ao pedir.",
    image: "Fotos/natal/arvore-espiral-estrela.webp",
    grupos: ["Árvore 1", "Árvore 2", "Árvore 3"],
    model: "modelos/arvore",
    colors: [{ name: "Amarelo", hex: "#ffde0a" }, { name: "Verde", hex: "#2b8c18" }, { name: "Vermelho", hex: "#cc2b2b" }, { name: "Azul", hex: "#142c85" }, { name: "Branco", hex: "#ffffff" }, { name: "Cinza", hex: "#8a8585" }, { name: "Bege", hex: "#bf9063" }, { name: "Preto", hex: "#000000" }, { name: "Rosa", hex: "#b52c82" }]
  },
  {
    id: "natal-rena-croche",
    name: "Rena de Natal de Crochê",
    category: "Natal",
    price: 16,
    description: "Rena de Natal em estilo crochê, 12,5 cm. Impressão em cerca de 6 h.",
    image: "Fotos/natal/rena-croche.webp",
    model: "modelos/rena-croche"
  },
  {
    id: "natal-papai-noel-trico",
    name: "Papai Noel de Tricô",
    category: "Natal",
    price: 8.5,
    description: "Papai Noel de Natal em estilo tricô.",
    image: "Fotos/natal/papai-noel-trico.webp"
  },
  {
    id: "natal-urso-polar-trico",
    name: "Urso Polar de Natal Tricô",
    category: "Natal",
    price: 9,
    description: "Urso polar de Natal em estilo tricô, com gorro. Impressão em 3 cores.",
    image: "Fotos/natal/urso-polar-trico.webp"
  },
  {
    id: "kpop-letreiro-bts-jhope",
    name: "Letreiro BTS j-hope",
    category: "Kpop",
    price: 85.5,
    description: "Letreiro do j-hope (BTS), cerca de 70 cm de largura. Escolha a cor das letras grandes e a cor do nome em cursiva.",
    image: "Fotos/kpop/bts-jhope.webp",
    model: "modelos/bts-jhope",
    grupos: ["Letras grandes", "Nome em cursiva"],
    colors: [{ name: "Amarelo", hex: "#ffde0a" }, { name: "Verde", hex: "#2b8c18" }, { name: "Vermelho", hex: "#cc2b2b" }, { name: "Azul", hex: "#142c85" }, { name: "Branco", hex: "#ffffff" }, { name: "Cinza", hex: "#8a8585" }, { name: "Bege", hex: "#bf9063" }, { name: "Preto", hex: "#000000" }, { name: "Rosa", hex: "#b52c82" }]
  },
  {
    id: "kpop-letreiro-bts-jungkook",
    name: "Letreiro BTS Jungkook",
    category: "Kpop",
    price: 57.5,
    description: "Letreiro do Jungkook (BTS), cerca de 28 cm de largura. Escolha a cor das letras grandes e a cor do nome em cursiva.",
    image: "Fotos/kpop/bts-jungkook.webp",
    model: "modelos/bts-jungkook",
    grupos: ["Letras grandes", "Nome em cursiva"],
    colors: [{ name: "Amarelo", hex: "#ffde0a" }, { name: "Verde", hex: "#2b8c18" }, { name: "Vermelho", hex: "#cc2b2b" }, { name: "Azul", hex: "#142c85" }, { name: "Branco", hex: "#ffffff" }, { name: "Cinza", hex: "#8a8585" }, { name: "Bege", hex: "#bf9063" }, { name: "Preto", hex: "#000000" }, { name: "Rosa", hex: "#b52c82" }]
  },
  {
    id: "kpop-letreiro-bts-jimin",
    name: "Letreiro BTS Jimin",
    category: "Kpop",
    price: 128,
    description: "Letreiro de Jimin (BTS), cerca de 39 cm de largura. Escolha a cor das letras grandes e a cor do nome em cursiva.",
    image: "Fotos/kpop/bts-jimin.webp",
    model: "modelos/bts-jimin",
    grupos: ["Letras grandes", "Nome em cursiva"],
    colors: [{ name: "Amarelo", hex: "#ffde0a" }, { name: "Verde", hex: "#2b8c18" }, { name: "Vermelho", hex: "#cc2b2b" }, { name: "Azul", hex: "#142c85" }, { name: "Branco", hex: "#ffffff" }, { name: "Cinza", hex: "#8a8585" }, { name: "Bege", hex: "#bf9063" }, { name: "Preto", hex: "#000000" }, { name: "Rosa", hex: "#b52c82" }]
  },
  {
    id: "kpop-letreiro-bts-jin",
    name: "Letreiro BTS Jin",
    category: "Kpop",
    price: 74,
    description: "Letreiro de Jin (BTS), cerca de 26 cm de largura. Escolha a cor das letras grandes e a cor do nome em cursiva.",
    image: "Fotos/kpop/bts-jin.webp",
    model: "modelos/bts-jin",
    grupos: ["Letras grandes", "Nome em cursiva"],
    colors: [{ name: "Amarelo", hex: "#ffde0a" }, { name: "Verde", hex: "#2b8c18" }, { name: "Vermelho", hex: "#cc2b2b" }, { name: "Azul", hex: "#142c85" }, { name: "Branco", hex: "#ffffff" }, { name: "Cinza", hex: "#8a8585" }, { name: "Bege", hex: "#bf9063" }, { name: "Preto", hex: "#000000" }, { name: "Rosa", hex: "#b52c82" }]
  },
  {
    id: "kpop-letreiro-bts-rm",
    name: "Letreiro BTS RM Namjoon",
    category: "Kpop",
    price: 105,
    description: "Letreiro de RM Namjoon (BTS), cerca de 27 cm de largura. Escolha a cor das letras grandes e a cor do nome em cursiva.",
    image: "Fotos/kpop/bts-rm.webp",
    model: "modelos/bts-rm",
    grupos: ["Letras grandes", "Nome em cursiva"],
    colors: [{ name: "Amarelo", hex: "#ffde0a" }, { name: "Verde", hex: "#2b8c18" }, { name: "Vermelho", hex: "#cc2b2b" }, { name: "Azul", hex: "#142c85" }, { name: "Branco", hex: "#ffffff" }, { name: "Cinza", hex: "#8a8585" }, { name: "Bege", hex: "#bf9063" }, { name: "Preto", hex: "#000000" }, { name: "Rosa", hex: "#b52c82" }]
  },
  {
    id: "kpop-letreiro-bts-suga",
    name: "Letreiro BTS Suga Yoongi",
    category: "Kpop",
    price: 114.5,
    description: "Letreiro de Suga Yoongi (BTS), cerca de 37 cm de largura. Escolha a cor das letras grandes e a cor do nome em cursiva.",
    image: "Fotos/kpop/bts-suga.webp",
    model: "modelos/bts-suga",
    grupos: ["Letras grandes", "Nome em cursiva"],
    colors: [{ name: "Amarelo", hex: "#ffde0a" }, { name: "Verde", hex: "#2b8c18" }, { name: "Vermelho", hex: "#cc2b2b" }, { name: "Azul", hex: "#142c85" }, { name: "Branco", hex: "#ffffff" }, { name: "Cinza", hex: "#8a8585" }, { name: "Bege", hex: "#bf9063" }, { name: "Preto", hex: "#000000" }, { name: "Rosa", hex: "#b52c82" }]
  },
  {
    id: "kpop-letreiro-bts-v",
    name: "Letreiro BTS V Taehyung",
    category: "Kpop",
    price: 43.5,
    description: "Letreiro de V Taehyung (BTS), cerca de 27 cm de largura. Escolha a cor das letras grandes e a cor do nome em cursiva.",
    image: "Fotos/kpop/bts-v.webp",
    model: "modelos/bts-v",
    grupos: ["Letras grandes", "Nome em cursiva"],
    colors: [{ name: "Amarelo", hex: "#ffde0a" }, { name: "Verde", hex: "#2b8c18" }, { name: "Vermelho", hex: "#cc2b2b" }, { name: "Azul", hex: "#142c85" }, { name: "Branco", hex: "#ffffff" }, { name: "Cinza", hex: "#8a8585" }, { name: "Bege", hex: "#bf9063" }, { name: "Preto", hex: "#000000" }, { name: "Rosa", hex: "#b52c82" }]
  },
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
const orderStatus = document.querySelector("[data-order-status]");
const customStatus = document.querySelector("[data-custom-status]");
const successMessage = document.querySelector("[data-success-message]");
const whatsappLink = document.querySelector("[data-whatsapp-link]");
const customWhatsappLink = document.querySelector("[data-whatsapp-link-custom]");
const floatingWhatsapp = document.querySelector("[data-floating-whatsapp]");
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
  if (product.colors) {
    return `
        <div class="product-palette" aria-label="Cores disponíveis para ${product.name}">
          ${product.colors.map((swatch) => `<span style="--swatch: ${swatch.hex}" title="${swatch.name}"></span>`).join("")}
        </div>`;
  }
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
    <article class="product-card" id="produto-${product.id}">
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
          ` : (product.colors || product.model ? `<button class="product-button" type="button" data-pick-color="${product.id}">${product.colors ? "Escolher cor" : "Ver em 3D"}</button>` : product.unavailable ? `<button class="product-button is-unavailable" type="button" disabled aria-disabled="true">Indisponível</button>` : `<button class="product-button" type="button" data-add-product="${product.id}">Adicionar</button>`)}
        </div>
      </div>
    </article>
  `;
}

const CATEGORY_ORDER = ["Natal", "Geek", "Utensílios", "Decoração", "Kpop", "Dummys", "Acessórios", "Kit Dummy Soldado"];

function renderCategoryTabs() {
  const tabs = document.querySelector("[data-category-tabs]");
  if (!tabs) return;
  const present = CATEGORY_ORDER.filter((name) => products.some((product) => product.category === name && !product.hiddenFromCatalog && !TEMPORARILY_HIDDEN_CATEGORIES.includes(name)));
  tabs.hidden = present.length < 1;
  tabs.innerHTML = ["Todos", ...present].map((name) => `<button class="category-tab" type="button" data-category-tab="${name}" aria-pressed="${name === selectedCategory}">${name}</button>`).join("");
}

function renderProducts(category = selectedCategory) {
  selectedCategory = category;
  document.querySelectorAll("[data-category-tab]").forEach((tab) => tab.setAttribute("aria-pressed", String(tab.dataset.categoryTab === category)));
  if (!products.length) {
    productGrid.classList.remove("is-grouped");
    productGrid.innerHTML = '<p class="empty-results">Estamos atualizando o catálogo. Enquanto isso, fale com a gente pelo WhatsApp ou peça uma peça personalizada.</p>';
    return;
  }
  const query = searchInput ? searchInput.value : "";
  const categoryOrder = CATEGORY_ORDER;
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
            ${groupProducts.map(productCardTemplate).join("")}
          </div>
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

  cartItems.innerHTML = items.map(({ product, quantity, key, color }) => {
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
          <h3>${product.name}${color ? ` <span class="cart-color">- ${color}</span>` : ""}</h3>
          <small>${getProductPriceLabel(product)} cada - Subtotal: ${subtotalLabel}</small>
          ${bonusNote}
          <div class="cart-controls">
            <div class="quantity-control" aria-label="Quantidade de ${product.name}">
              <button class="quantity-btn" type="button" data-decrease="${key}" aria-label="Diminuir quantidade">-</button>
              <span>${quantity}</span>
              <button class="quantity-btn" type="button" data-increase="${key}" aria-label="Aumentar quantidade">+</button>
            </div>
            <button class="remove-btn" type="button" data-remove="${key}">Remover</button>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function addToCart(productId, color = "") {
  const product = products.find((item) => item.id === productId);
  if (!product) return;

  const key = color ? `${productId}::${color}` : productId;
  const currentItem = cart.get(key);
  cart.set(key, {
    product,
    key,
    color,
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

// Envia pelo Google Apps Script (se configurado) ou pelo FormSubmit.
async function sendEmail(payload, formSubmitFields) {
  if (CONFIG.emailScriptUrl) {
    // Texto simples evita a verificação prévia (CORS) que o Apps Script não responde.
    const response = await fetch(CONFIG.emailScriptUrl, { method: "POST", body: JSON.stringify(payload) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) throw new Error(result.message || "O envio foi recusado.");
    return;
  }

  const body = new FormData();
  Object.entries({ ...formSubmitFields, _template: "box", _captcha: "false", _replyto: payload.cliente.email })
    .forEach(([key, value]) => body.append(key, value));

  const response = await fetch(`https://formsubmit.co/ajax/${CONFIG.orderEmail}`, {
    method: "POST",
    headers: { "Accept": "application/json" },
    body
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || String(result.success) === "false") {
    throw new Error(result.message || "O FormSubmit recusou o envio.");
  }
}

function getFriendlyFormSubmitError() {
  return "Não foi possível enviar agora. Tente novamente em alguns minutos ou chame a Apex 3D no WhatsApp.";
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

  const text = (name) => String(formData.get(name) || "").trim();
  const total = hasConsultationItems()
    ? `${formatMoney(getCartTotal())} + itens sob consulta`
    : formatMoney(getCartTotal());
  const payload = {
    tipo: "pedido",
    cliente: { nome: text("Nome"), telefone: text("Telefone"), email: text("Email"), cidade: text("Cidade/Bairro") },
    observacoes: text("Observações"),
    itens: items.map(({ product, quantity, color }) => ({
      nome: color ? `${product.name} - cor ${color}` : product.name,
      quantidade: quantity,
      unitario: getProductPriceLabel(product),
      subtotal: typeof product.price === "number" ? formatMoney(getProductPrice(product) * quantity) : "Sob consulta"
    })),
    total
  };

  orderStatus.classList.remove("is-error");
  orderStatus.textContent = "Enviando pedido...";
  submitButton.disabled = true;
  submitButton.textContent = "Enviando...";

  try {
    await sendEmail(payload, {
      _subject: `Novo pedido de ${payload.cliente.nome} - ${total}`,
      "Cliente": payload.cliente.nome,
      "WhatsApp": payload.cliente.telefone,
      "E-mail": payload.cliente.email,
      "Cidade/Bairro": payload.cliente.cidade,
      "Itens": payload.itens.map((item) => `${item.quantidade}x ${item.nome} (${item.subtotal})`).join("\n"),
      "Total": total,
      "Observações": payload.observacoes || "Sem observações"
    });

    showSuccess(customerName);
    checkoutForm.reset();
  } catch (error) {
    console.error(error);
    showOrderError(getFriendlyFormSubmitError());
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Confirmar pedido";
  }
});

customForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(customForm);
  const submitButton = customForm.querySelector(".submit-order");
  const text = (name) => String(formData.get(name) || "").trim();
  const payload = {
    tipo: "personalizado",
    cliente: { nome: text("Nome"), telefone: text("WhatsApp"), email: text("Email") },
    pedido: text("Pedido personalizado")
  };

  showStatus(customStatus, "Enviando solicitação...");
  submitButton.disabled = true;
  submitButton.textContent = "Enviando...";

  try {
    await sendEmail(payload, {
      _subject: `Peça personalizada - ${payload.cliente.nome}`,
      "Cliente": payload.cliente.nome,
      "WhatsApp": payload.cliente.telefone,
      "E-mail": payload.cliente.email,
      "O que quer personalizar": payload.pedido
    });

    showStatus(customStatus, "Solicitação enviada! A Apex 3D vai combinar os detalhes pelo WhatsApp.");
    customForm.reset();
  } catch (error) {
    console.error(error);
    showStatus(customStatus, getFriendlyFormSubmitError(), true);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Enviar solicitação";
  }
});

renderCategoryTabs();
renderProducts();

// Link direto de um produto (usado pelo catálogo do Facebook): /?produto=ID
(function abrirProdutoDoLink() {
  const id = new URLSearchParams(location.search).get("produto");
  if (!id) return;
  const card = document.getElementById("produto-" + id);
  if (!card) return;
  setTimeout(() => {
    card.scrollIntoView({ block: "center" });
    card.classList.add("product-destaque");
    setTimeout(() => card.classList.remove("product-destaque"), 4000);
  }, 300);
})();
document.querySelector("[data-category-tabs]")?.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-category-tab]");
  if (tab) renderProducts(tab.dataset.categoryTab);
});
renderCart();

const customWhatsappUrl = buildCustomWhatsAppUrl();
customWhatsappLink.href = customWhatsappUrl;
floatingWhatsapp.href = customWhatsappUrl;











































