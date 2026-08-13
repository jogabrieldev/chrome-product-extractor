const captureButton =
  document.querySelector("#captureButton");

const saveButton =
  document.querySelector("#saveButton");

const exportButton =
  document.querySelector("#exportButton");

const clearButton =
  document.querySelector("#clearButton");

const preview =
  document.querySelector("#preview");

const message =
  document.querySelector("#message");

const asinInput =
  document.querySelector("#asin");

const titleInput =
  document.querySelector("#title");

const priceInput =
  document.querySelector("#price");

const originalPriceInput =
  document.querySelector("#originalPrice");

const affiliateUrlInput =
  document.querySelector("#affiliateUrl");

const categoryInput =
  document.querySelector("#category");

const productImage =
  document.querySelector("#productImage");

const queueCount =
  document.querySelector("#queueCount");

const queueList =
  document.querySelector("#queueList");

let capturedProduct = null;

document.addEventListener("DOMContentLoaded", () => {
  renderQueue();
});

captureButton.addEventListener(
  "click",
  captureProduct
);

saveButton.addEventListener(
  "click",
  saveProduct
);

exportButton.addEventListener(
  "click",
  exportJson
);

clearButton.addEventListener(
  "click",
  clearQueue
);

async function captureProduct() {
  showMessage("Capturando produto...", "");

  try {
    const tabs = await chrome.tabs.query({
      active: true,
      currentWindow: true
    });

    const currentTab = tabs[0];

    if (!currentTab?.id) {
      throw new Error("Não foi possível localizar a aba atual.");
    }

    if (!currentTab.url?.startsWith("https://www.amazon.com.br/")) {
      throw new Error("Abra uma página da Amazon Brasil.");
    }

    const executionResult = await chrome.scripting.executeScript({
        target: {
          tabId: currentTab.id
        },
        files: ["extractor.js"]
    });

    const product = executionResult?.[0]?.result;

    if (!product) {
      throw new Error("Nenhum produto foi encontrado.");
    }

    if (!product.asin) {
      throw new Error("Não foi possível identificar o ASIN.");
    }

    if (!product.title) {
      throw new Error("Não foi possível identificar o título.");
    }

    capturedProduct = product;

    fillProductForm(product);

    preview.style.display = "block";

    showMessage("Produto capturado. Revise os dados.", "success");
  } catch (error) {
    console.error(error);

    showMessage(error.message, "error");
  }
}

function fillProductForm(product) {
  asinInput.value = product.asin ?? "";
  titleInput.value = product.title ?? "";
  priceInput.value = product.price ?? "";
  originalPriceInput.value = product.originalPrice ?? "";
  affiliateUrlInput.value = "";
  categoryInput.value = "";

  if (product.imageUrl) {
    productImage.src = product.imageUrl;
    productImage.style.display = "block";
  } else {
    productImage.style.display = "none";
  }
}

async function saveProduct() {
  try {
    if (!capturedProduct) {
      throw new Error("Capture um produto primeiro.");
    }

    const affiliateUrl = affiliateUrlInput.value.trim();

    if (!affiliateUrl) {
      throw new Error("Cole o link gerado pelo SiteStripe.");
    }

    const price = parseNumber(priceInput.value);

    const originalPrice = parseNumber(originalPriceInput.value);

    const product = {
      asin: asinInput.value.trim().toUpperCase(),
      title: titleInput.value.trim(),
      price,
      originalPrice,
      discountPercentage:
        calculateDiscount(
          price,
          originalPrice
        ),
      affiliateUrl,
      productUrl:capturedProduct.productUrl,
      imageUrl:capturedProduct.imageUrl,
      category:categoryInput.value.trim() || null,
      currency: "BRL",
      availability:
        mapAvailability(
          capturedProduct.availabilityText
        ),

      seller:capturedProduct.seller,
      destination: null,
      evolutionInstance: null,
      source: "browser_extension",
      status: "pending",
      collectedAt:capturedProduct.collectedAt,
      createdAt:new Date().toISOString()
    };

    const result = await chrome.storage.local.get({
        promotionQueue: []
    });

    const queue = result.promotionQueue;

    const existingProductIndex = queue.findIndex(item => item.asin === product.asin);

    if (existingProductIndex >= 0) {
      queue[existingProductIndex] = product;
    } else {
      queue.push(product);
    }

    await chrome.storage.local.set({
      promotionQueue: queue
    });

    resetForm();
    await renderQueue();

    showMessage("Produto adicionado à fila.", "success");
  } catch (error) {
    showMessage(error.message, "error");
  }
}

async function renderQueue() {
    const result = await chrome.storage.local.get({
      promotionQueue: []
    });

  const queue = result.promotionQueue;

  queueCount.textContent = queue.length.toString();
  queueList.innerHTML = "";
    if (queue.length === 0) {
     queueList.innerHTML = "<p>Nenhum produto na fila.</p>";
     return;
    }
    for (const product of queue) {
     const item = document.createElement("div");

     item.className = "queue-item";

     const title = document.createElement("p");

     title.className = "queue-title";
     title.textContent = product.title;
     const asin = document.createElement("p");

     asin.className = "queue-info";
     asin.textContent = `ASIN: ${product.asin}`;

     const price = document.createElement("p");

     price.className = "queue-info";
     price.textContent = `Preço: ${formatCurrency(product.price)}`;

     const removeButton = document.createElement("button");
      removeButton.className = "remove-button";
      removeButton.textContent = "Remover";
      removeButton.addEventListener("click",() => removeProduct(product.asin));
        item.append(
          title,
          asin,
          price,
          removeButton
        );
       queueList.appendChild(item);
    }
}

async function removeProduct(asin) {
    const result = await chrome.storage.local.get({
      promotionQueue: []
    });

    const updatedQueue = result.promotionQueue.filter(
      product => product.asin !== asin
    );

    await chrome.storage.local.set({
     promotionQueue: updatedQueue
    });

    await renderQueue();
    showMessage("Produto removido.", "success");
}

async function clearQueue() {
  const confirmed = window.confirm("Deseja apagar todos os produtos?");

    if (!confirmed) {
     return;
    }

    await chrome.storage.local.set({
      promotionQueue: []
    });

    await renderQueue();

    showMessage("Fila limpa.","success");
}

async function exportJson() {
  try {
    const result = await chrome.storage.local.get({
      promotionQueue: []
    });

    const queue = result.promotionQueue;

    if (queue.length === 0) {
      showMessage("A fila está vazia. Adicione pelo menos um produto.","error");

      return;
    }

    const products = queue.map(product => ({
      asin: product.asin,
      title: product.title,
      price: product.price,
      originalPrice: product.originalPrice,
      discountPercentage: product.discountPercentage,
      affiliateUrl: product.affiliateUrl,
      productUrl: product.productUrl,
      imageUrl: product.imageUrl,
      category: product.category,
      currency: product.currency || "BRL",
      availability: "IN_STOCK" || "UNKNOWN",
      seller: product.seller || null,
      destination: product.destination || "5562999028351",
      evolutionInstance: product.evolutionInstance || null,
      source: "manual",
      status: product.status || "pending",
      createdAt: product.createdAt || new Date().toISOString()
    }));

    const json = JSON.stringify(products, null, 2);

    const blob = new Blob(
      [json],
      {
        type: "application/json"
      }
    );

    const temporaryUrl = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = temporaryUrl;
    link.download = `amazon-promotions-${Date.now()}.json`;

    link.click();

    URL.revokeObjectURL(temporaryUrl);

    showMessage(`${products.length} produto(s) exportado(s) para JSON.`,"success");
  } catch (error) {
    console.error(error);

    showMessage(`Erro ao gerar JSON: ${error.message}`,"error");
  }
}

function parseNumber(value) {
  if (!value) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : null;
}

function calculateDiscount(price,originalPrice) {
  if (!price || !originalPrice || price >= originalPrice) {
    return 0;
  }

    return Number((
      ((originalPrice - price) /
        originalPrice) *
      100
    ).toFixed(2));
}

function mapAvailability(text) {
  if (!text) {
    return "UNKNOWN";
  }

  const normalized =
    text.toLowerCase();

  if (normalized.includes("em estoque") || normalized.includes("disponível")) {
    return "MANUALLY_VERIFIED";
  }

  if (normalized.includes("indisponível") || normalized.includes("não disponível")) {
    return "OUT_OF_STOCK";
  }

  return "UNKNOWN";
}

function formatCurrency(value) {
  if (value === null) {
    return "Não encontrado";
  }

  return new Intl.NumberFormat(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL"
    }
  ).format(value);
}

function resetForm() {
  capturedProduct = null;

  asinInput.value = "";
  titleInput.value = "";
  priceInput.value = "";
  originalPriceInput.value = "";
  affiliateUrlInput.value = "";
  categoryInput.value = "";

  preview.style.display = "none";
}

function showMessage(text, type) {
  message.textContent = text;
  message.className = type;
}