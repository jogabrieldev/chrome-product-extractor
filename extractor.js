function getText(selectors) {
  for (const selector of selectors) {
    const element = document.querySelector(selector);

    if (element?.textContent?.trim()) {
      return element.textContent.trim();
    }
  }

  return null;
}

function normalizeText(value) {
  if (!value) {
    return null;
  }

  return value.replace(/\s+/g, " ").trim();
}

function parseBrazilianPrice(value) {
  if (!value) {
    return null;
  }

  const normalizedValue = value
    .replace(/[^\d,.]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");

  const number = Number.parseFloat(normalizedValue);

  return Number.isFinite(number) ? number : null;
}

function extractAsin() {
  const urlPatterns = [
    /\/dp\/([A-Z0-9]{10})/i,
    /\/gp\/product\/([A-Z0-9]{10})/i
  ];

  for (const pattern of urlPatterns) {
    const match = window.location.pathname.match(pattern);

    if (match) {
      return match[1].toUpperCase();
    }
  }

  const asinInput = document.querySelector(
    'input[name="ASIN"], input[name="asin"]'
  );

  return asinInput?.value?.toUpperCase() ?? null;
}

function extractImage() {
    const image = document.querySelector(
     "#landingImage, #imgBlkFront, #ebooksImgBlkFront"
    );

  if (!image) {
    return null;
  }

  const highResolutionImage =image.getAttribute("data-old-hires");

  if (highResolutionImage) {
    return highResolutionImage;
  }

  const dynamicImages = image.getAttribute("data-a-dynamic-image");

  if (dynamicImages) {
    try {
      const parsedImages = JSON.parse(dynamicImages);
      const imageUrls = Object.keys(parsedImages);

      if (imageUrls.length > 0) {
        return imageUrls[0];
      }
    } catch (error) {
      console.warn(
        "Não foi possível ler as imagens dinâmicas.",
        error
      );
    }
  }

  return image.src || null;
}

function extractProduct() {
  const asin = extractAsin();

  const title = normalizeText(
    getText([
      "#productTitle",
      "#title",
      "h1.a-size-large"
    ])
  );

  const priceText = getText([
    "#corePrice_feature_div .priceToPay .a-offscreen",
    "#corePrice_feature_div .a-price .a-offscreen",
    "#corePriceDisplay_desktop_feature_div .a-price .a-offscreen",
    ".apexPriceToPay .a-offscreen",
    "#priceblock_dealprice",
    "#priceblock_ourprice"
  ]);

  const originalPriceText = getText([
    "#corePrice_feature_div .a-price.a-text-price .a-offscreen",
    "#corePriceDisplay_desktop_feature_div .a-price.a-text-price .a-offscreen",
    ".basisPrice .a-offscreen",
    ".priceBlockStrikePriceString",
    "#listPrice"
  ]);

  const seller = normalizeText(
    getText([
      "#sellerProfileTriggerId",
      "#merchant-info a",
      "#merchant-info"
    ])
  );

  const availabilityText = normalizeText(
    getText([
      "#availability span",
      "#availability",
      "#outOfStock"
    ])
  );

  return {
    asin,
    title,
    price: parseBrazilianPrice(priceText),
    originalPrice: parseBrazilianPrice(originalPriceText),
    imageUrl: extractImage(),
    seller,
    availabilityText,
    productUrl: asin
      ? `https://www.amazon.com.br/dp/${asin}`
      : window.location.href,
    pageUrl: window.location.href,
    collectedAt: new Date().toISOString()
  };
}

extractProduct();