"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export const LANGUAGES = ["English", "Français", "Twi"] as const;
export type Language = (typeof LANGUAGES)[number];

export const LANGUAGE_CODES: Record<Language, string> = {
  English: "en",
  Français: "fr",
  Twi: "tw",
};

const STORAGE_KEY = "dsmocks_language_v1";
const LANGUAGE_EVENT = "dsmocks-language-change";

export interface HeroSlideCopy {
  headlineLead: string;
  headlineAccent: string;
  description: string;
  ctaLabel: string;
}

export interface TranslationDictionary {
  nav: {
    woman: string;
    men: string;
    children: string;
    account: string;
    bag: string;
    orders: string;
    cart: string;
    wishlist: string;
    adminPortal: string;
    verifyEmail: string;
    verifiedEmail: string;
    verificationPending: string;
    signOut: string;
    signingOut: string;
  };
  search: {
    placeholder: string;
    searching: string;
    lookingUp: string;
    result: string;
    results: string;
    noProducts: string;
    trySearching: string;
    add: string;
    added: string;
    browseAll: string;
  };
  footer: {
    helpHeading: string;
    trackOrder: string;
    deliveryReturns: string;
    premierDelivery: string;
    faqs: string;
    aboutHeading: string;
    aboutUs: string;
    careers: string;
    corporate: string;
    investors: string;
    shopHeading: string;
    smocks: string;
    dresses: string;
    bags: string;
    kufiCaps: string;
    language: string;
    currency: string;
    allRightsReserved: string;
    privacyPolicy: string;
    termsOfUse: string;
    scrollToTop: string;
  };
  hero: Record<"h-1" | "h-2" | "h-3" | "h-4" | "h-5" | "h-6" | "h-7", HeroSlideCopy>;
  services: {
    freeShippingTitle: string;
    freeShippingDesc: string;
    supportTitle: string;
    supportDesc: string;
    returnTitle: string;
    returnDesc: string;
  };
  showcase: {
    bestSeller: string;
    newArrivals: string;
    mostPopular: string;
    discoverMore: string;
  };
  product: {
    addToBag: string;
    added: string;
    hot: string;
    sale: string;
    inStock: string;
    outOfStock: string;
  };
  shop: {
    title: string;
    allProducts: string;
    categories: string;
    price: string;
    size: string;
    color: string;
    sortBy: string;
    clearFilters: string;
    noMatches: string;
    showing: string;
    of: string;
    products: string;
  };
  cart: {
    title: string;
    emptyTitle: string;
    emptyDesc: string;
    continueShopping: string;
    selectAll: string;
    orderSummary: string;
    subtotal: string;
    delivery: string;
    taxes: string;
    discount: string;
    total: string;
    proceedToCheckout: string;
    memberCheckout: string;
    remove: string;
    saveForLater: string;
    promoPlaceholder: string;
    apply: string;
  };
  wishlist: {
    title: string;
    product: string;
    price: string;
    dateAdded: string;
    stockStatus: string;
    addToCart: string;
    addAllToCart: string;
    clearWishlist: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  orders: {
    title: string;
    noOrders: string;
    orderPlaced: string;
    picked: string;
    packed: string;
    shipped: string;
    delivered: string;
    orderItems: string;
    subtotal: string;
    shippingCharge: string;
    taxFee: string;
    total: string;
    printInvoice: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  English: {
    nav: {
      woman: "Woman",
      men: "Men",
      children: "Children",
      account: "Account",
      bag: "Bag",
      orders: "Orders",
      cart: "Cart",
      wishlist: "Wishlist",
      adminPortal: "Admin Portal",
      verifyEmail: "Verify email address",
      verifiedEmail: "Verified Email",
      verificationPending: "Verification Pending",
      signOut: "Sign out",
      signingOut: "Signing out...",
    },
    search: {
      placeholder: "Search ...",
      searching: "Searching...",
      lookingUp: "Looking up products...",
      result: "result",
      results: "results",
      noProducts: "No products found",
      trySearching: 'Try searching for "batakari", "indigo", "kufi", or "blouse".',
      add: "Add",
      added: "Added",
      browseAll: "Browse full collection",
    },
    footer: {
      helpHeading: "HELP & INFORMATION",
      trackOrder: "Track Order",
      deliveryReturns: "Delivery & Returns",
      premierDelivery: "Premier Delivery",
      faqs: "FAQs",
      aboutHeading: "ABOUT D SMOCKS",
      aboutUs: "About Us",
      careers: "Careers",
      corporate: "Corporate",
      investors: "Investors",
      shopHeading: "ONLINE SHOP",
      smocks: "Smocks",
      dresses: "Dresses",
      bags: "Bags",
      kufiCaps: "Kufi Caps",
      language: "LANGUAGE",
      currency: "CURRENCY",
      allRightsReserved: "All rights reserved.",
      privacyPolicy: "Privacy Policy",
      termsOfUse: "Terms of Use",
      scrollToTop: "Scroll to top",
    },
    hero: {
      "h-1": {
        headlineLead: "Hand-loomed heritage,",
        headlineAccent: "tailored for presence.",
        description:
          "Heavy strip-woven northern cotton in deep indigo and warm ochre, finished with hand-stitched neckline embroidery.",
        ctaLabel: "Shop Men's Edit",
      },
      "h-2": {
        headlineLead: "Ceremonial stripes in",
        headlineAccent: "vibrant cobalt blue.",
        description:
          "Statement flared fugu paired with a matching hand-loomed kufi cap crafted for celebrations and cultural gatherings.",
        ctaLabel: "Explore Royal Weave",
      },
      "h-3": {
        headlineLead: "Complete ensembles,",
        headlineAccent: "gifted with intention.",
        description:
          "Coordinated indigo-stripe tunic, structured kufi cap, and handcrafted beadwork folded and ready out of the box.",
        ctaLabel: "Shop Capsule Sets",
      },
      "h-4": {
        headlineLead: "Coordinated weaves for",
        headlineAccent: "every generation.",
        description:
          "Matching handwoven smocks and tailored silhouettes thoughtfully proportioned for women, men, and children.",
        ctaLabel: "Shop Family Edit",
      },
      "h-5": {
        headlineLead: "Shared loom patterns,",
        headlineAccent: "distinct silhouettes.",
        description:
          "Complementary strip-woven dresses and classic fugu tunics cut side-by-side from the very same artisan loom batch.",
        ctaLabel: "Explore Duo Edit",
      },
      "h-6": {
        headlineLead: "Every geometric stitch",
        headlineAccent: "worked by hand.",
        description:
          "Heavy raw cotton strips joined seam-by-seam and crowned with traditional northern diamond chest embroidery.",
        ctaLabel: "Discover The Craft",
      },
      "h-7": {
        headlineLead: "Sculpted waistlines meet",
        headlineAccent: "authentic strip weave.",
        description:
          "Contemporary cap-sleeve tailoring crafted in breathable hand-spun indigo and natural ecru cotton.",
        ctaLabel: "Shop Women's Edit",
      },
    },
    services: {
      freeShippingTitle: "Free Shipping",
      freeShippingDesc: "Complimentary delivery on all handwoven smocks and sets",
      supportTitle: "Support 24/7",
      supportDesc: "Dedicated sizing and order assistance around the clock",
      returnTitle: "Money Return",
      returnDesc: "Hassle-free 30-day returns with a full refund guarantee",
    },
    showcase: {
      bestSeller: "Best Seller",
      newArrivals: "New Arrivals",
      mostPopular: "Most Popular",
      discoverMore: "DISCOVER MORE",
    },
    product: {
      addToBag: "Add to Bag",
      added: "Added",
      hot: "Hot",
      sale: "Sale",
      inStock: "In stock",
      outOfStock: "Out of stock",
    },
    shop: {
      title: "Shop Collection",
      allProducts: "All Products",
      categories: "Categories",
      price: "Price",
      size: "Size",
      color: "Color",
      sortBy: "Sort by",
      clearFilters: "Clear Filters",
      noMatches: "No products match your filters.",
      showing: "Showing",
      of: "of",
      products: "products",
    },
    cart: {
      title: "Shopping Bag",
      emptyTitle: "Your bag is empty",
      emptyDesc: "Add handwoven smocks, dresses, or accessories to get started.",
      continueShopping: "Continue Shopping",
      selectAll: "Select all",
      orderSummary: "Order Summary",
      subtotal: "Subtotal",
      delivery: "Delivery",
      taxes: "Taxes",
      discount: "Discount",
      total: "Total",
      proceedToCheckout: "Proceed to Checkout",
      memberCheckout: "Member Checkout",
      remove: "Remove",
      saveForLater: "Save for later",
      promoPlaceholder: "Promo code",
      apply: "Apply",
    },
    wishlist: {
      title: "Wishlist",
      product: "Product",
      price: "Price",
      dateAdded: "Date Added",
      stockStatus: "Stock Status",
      addToCart: "Add to Cart",
      addAllToCart: "Add All to Cart",
      clearWishlist: "Clear Wishlist",
      emptyTitle: "Your wishlist is empty",
      emptyDesc: "Save your favorite pieces here to revisit them anytime.",
    },
    orders: {
      title: "Your Orders",
      noOrders: "You have no orders yet.",
      orderPlaced: "Order Placed",
      picked: "Picked",
      packed: "Packed",
      shipped: "Shipped",
      delivered: "Delivered",
      orderItems: "Order Items",
      subtotal: "Subtotal",
      shippingCharge: "Shipping Charge",
      taxFee: "Tax Fee",
      total: "Total",
      printInvoice: "Print Invoice",
    },
  },
  Français: {
    nav: {
      woman: "Femme",
      men: "Homme",
      children: "Enfants",
      account: "Compte",
      bag: "Panier",
      orders: "Commandes",
      cart: "Panier",
      wishlist: "Favoris",
      adminPortal: "Portail Admin",
      verifyEmail: "Vérifier l'e-mail",
      verifiedEmail: "E-mail vérifié",
      verificationPending: "Vérification en attente",
      signOut: "Déconnexion",
      signingOut: "Déconnexion...",
    },
    search: {
      placeholder: "Rechercher ...",
      searching: "Recherche...",
      lookingUp: "Recherche de produits...",
      result: "résultat",
      results: "résultats",
      noProducts: "Aucun produit trouvé",
      trySearching: 'Essayez « batakari », « indigo », « kufi » ou « blouse ».',
      add: "Ajouter",
      added: "Ajouté",
      browseAll: "Voir toute la collection",
    },
    footer: {
      helpHeading: "AIDE & INFORMATIONS",
      trackOrder: "Suivre la commande",
      deliveryReturns: "Livraison & Retours",
      premierDelivery: "Livraison Express",
      faqs: "Questions fréquentes",
      aboutHeading: "À PROPOS DE D SMOCKS",
      aboutUs: "Notre histoire",
      careers: "Carrières",
      corporate: "Entreprises",
      investors: "Investisseurs",
      shopHeading: "BOUTIQUE EN LIGNE",
      smocks: "Tuniques",
      dresses: "Robes",
      bags: "Sacs",
      kufiCaps: "Bonnets Kufi",
      language: "LANGUE",
      currency: "DEVISE",
      allRightsReserved: "Tous droits réservés.",
      privacyPolicy: "Confidentialité",
      termsOfUse: "Conditions d'utilisation",
      scrollToTop: "Haut de page",
    },
    hero: {
      "h-1": {
        headlineLead: "Héritage tissé à la main,",
        headlineAccent: "taillé pour l'allure.",
        description:
          "Coton épais du nord tissé en bandes indigo profond et ocre chaud, rehaussé de broderies cousues à la main.",
        ctaLabel: "Collection Homme",
      },
      "h-2": {
        headlineLead: "Rayures de cérémonie en",
        headlineAccent: "bleu cobalt éclatant.",
        description:
          "Fugu évasé assorti d'un bonnet kufi tissé à la main pour les célébrations et grandes occasions.",
        ctaLabel: "Découvrir Royal Weave",
      },
      "h-3": {
        headlineLead: "Ensembles complets,",
        headlineAccent: "offerts avec soin.",
        description:
          "Tunique à rayures indigo, bonnet kufi structuré et perles artisanales prêts à offrir.",
        ctaLabel: "Voir les coffrets",
      },
      "h-4": {
        headlineLead: "Des tissages coordonnés pour",
        headlineAccent: "chaque génération.",
        description:
          "Tuniques tissées main et coupes ajustées pensées pour femmes, hommes et enfants.",
        ctaLabel: "Collection Famille",
      },
      "h-5": {
        headlineLead: "Mêmes motifs de métier,",
        headlineAccent: "silhouettes distinctes.",
        description:
          "Robes en bandes tissées et tuniques fugu classiques coupées dans le même lot artisanal.",
        ctaLabel: "Découvrir le Duo",
      },
      "h-6": {
        headlineLead: "Chaque point géométrique",
        headlineAccent: "est brodé à la main.",
        description:
          "Bandes de coton brut assemblées une par une et ornées de broderies traditionnelles en losange.",
        ctaLabel: "Découvrir le savoir-faire",
      },
      "h-7": {
        headlineLead: "Tailles sculptées et",
        headlineAccent: "tissage authentique.",
        description:
          "Coupe contemporaine confectionnée en coton indigo filé à la main et écru naturel.",
        ctaLabel: "Collection Femme",
      },
    },
    services: {
      freeShippingTitle: "Livraison gratuite",
      freeShippingDesc: "Livraison offerte sur toutes nos tuniques et ensembles",
      supportTitle: "Support 24h/24",
      supportDesc: "Assistance taille et commandes disponible à tout moment",
      returnTitle: "Remboursement",
      returnDesc: "Retours faciles sous 30 jours avec remboursement intégral",
    },
    showcase: {
      bestSeller: "Meilleures ventes",
      newArrivals: "Nouveautés",
      mostPopular: "Populaires",
      discoverMore: "DÉCOUVRIR PLUS",
    },
    product: {
      addToBag: "Ajouter au panier",
      added: "Ajouté",
      hot: "Populaire",
      sale: "Promo",
      inStock: "En stock",
      outOfStock: "Rupture de stock",
    },
    shop: {
      title: "Boutique",
      allProducts: "Tous les produits",
      categories: "Catégories",
      price: "Prix",
      size: "Taille",
      color: "Couleur",
      sortBy: "Trier par",
      clearFilters: "Réinitialiser",
      noMatches: "Aucun produit ne correspond à vos filtres.",
      showing: "Affichage de",
      of: "sur",
      products: "produits",
    },
    cart: {
      title: "Panier",
      emptyTitle: "Votre panier est vide",
      emptyDesc: "Ajoutez des tuniques, robes ou accessoires tissés à la main.",
      continueShopping: "Continuer vos achats",
      selectAll: "Tout sélectionner",
      orderSummary: "Résumé de la commande",
      subtotal: "Sous-total",
      delivery: "Livraison",
      taxes: "Taxes",
      discount: "Remise",
      total: "Total",
      proceedToCheckout: "Passer à la caisse",
      memberCheckout: "Paiement membre",
      remove: "Supprimer",
      saveForLater: "Mettre de côté",
      promoPlaceholder: "Code promo",
      apply: "Appliquer",
    },
    wishlist: {
      title: "Favoris",
      product: "Produit",
      price: "Prix",
      dateAdded: "Date d'ajout",
      stockStatus: "Disponibilité",
      addToCart: "Ajouter au panier",
      addAllToCart: "Tout ajouter",
      clearWishlist: "Vider les favoris",
      emptyTitle: "Votre liste de favoris est vide",
      emptyDesc: "Enregistrez vos pièces préférées pour les retrouver plus tard.",
    },
    orders: {
      title: "Vos commandes",
      noOrders: "Vous n'avez aucune commande pour le moment.",
      orderPlaced: "Commande passée",
      picked: "Préparée",
      packed: "Emballée",
      shipped: "Expédiée",
      delivered: "Livrée",
      orderItems: "Articles commandés",
      subtotal: "Sous-total",
      shippingCharge: "Frais de livraison",
      taxFee: "Taxes",
      total: "Total",
      printInvoice: "Imprimer la facture",
    },
  },
  Twi: {
    nav: {
      woman: "Mmaa",
      men: "Mmarima",
      children: "Mmofra",
      account: "Akauntu",
      bag: "Bɔtɔ",
      orders: "Nkrataa",
      cart: "Bɔtɔ",
      wishlist: "Deɛ Mepɛ",
      adminPortal: "Admin Portal",
      verifyEmail: "Gye email to mu",
      verifiedEmail: "Email a wɔagye atom",
      verificationPending: "Twɛn nnyetom",
      signOut: "Pue",
      signingOut: "Repue...",
    },
    search: {
      placeholder: "Hwehwɛ ...",
      searching: "Rehwehwɛ...",
      lookingUp: "Rehwehwɛ nneɛma...",
      result: "adeɛ",
      results: "nneɛma",
      noProducts: "Yɛanhu adeɛ biara",
      trySearching: 'Hwehwɛ "batakari", "indigo", "kufi", anaasɛ "blouse".',
      add: "Fa ka ho",
      added: "De aka ho",
      browseAll: "Hwɛ nneɛma nyinaa",
    },
    footer: {
      helpHeading: "MMOA & NSƐM",
      trackOrder: "Di wo kra akyi",
      deliveryReturns: "Nkrataa & Nsanba",
      premierDelivery: "Ntem Nkrataa",
      faqs: "Nsɛmmisa",
      aboutHeading: "D SMOCKS HO ASƐM",
      aboutUs: "Yɛn ho asɛm",
      careers: "Adwuma",
      corporate: "Adwumakuw",
      investors: "Sika Ahyɛfoɔ",
      shopHeading: "INTANƐT DWA",
      smocks: "Batakari",
      dresses: "Ataadeɛ",
      bags: "Nkotokuo",
      kufiCaps: "Kufi Kyɛw",
      language: "KASA",
      currency: "SIKA",
      allRightsReserved: "Hokwan nyinaa wɔ yɛn.",
      privacyPolicy: "Kokoamsɛm Mmara",
      termsOfUse: "Dwumadie Mmara",
      scrollToTop: "San kɔ soro",
    },
    hero: {
      "h-1": {
        headlineLead: "Nsa-nwene agyapadeɛ,",
        headlineAccent: "wɔapam ama anuonyam.",
        description:
          "Atifi fam asaawa fugu a wɔde nsa anwene, wɔde indigo ne ochre ayɛ no fɛfɛɛfɛ.",
        ctaLabel: "Tɔ Mmarima Deɛ",
      },
      "h-2": {
        headlineLead: "Afahyɛ nsensanee wɔ",
        headlineAccent: "bruu kɛseɛ mu.",
        description:
          "Fugu fɛfɛ a ɛne kufi kyɛw kɔ, wɔayɛ ama afahyɛ ne nhyiamu akɛseɛ.",
        ctaLabel: "Hwɛ Royal Weave",
      },
      "h-3": {
        headlineLead: "Nneɛma a ɛkɔ bɔkɔɔ,",
        headlineAccent: "wɔasiesie ama akyɛdeɛ.",
        description:
          "Batakari, kufi kyɛw, ne nhene a wɔde nsa ayɛ, siesie dedaw wɔ adaka mu.",
        ctaLabel: "Tɔ Nhyehyɛeɛ",
      },
      "h-4": {
        headlineLead: "Nwene a ɛkɔ ma",
        headlineAccent: "awoɔ ntoatoasoɔ nyinaa.",
        description:
          "Batakari a ɛsɛ so ma mmaa, mmarima, ne mmofra nyinaa.",
        ctaLabel: "Tɔ Abusua Deɛ",
      },
      "h-5": {
        headlineLead: "Nwene koro,",
        headlineAccent: "nanso sɛbe soronko.",
        description:
          "Mmaa ataadeɛ ne batakari a wɔtwaa no fii nwene koro mu.",
        ctaLabel: "Hwɛ Duo Edit",
      },
      "h-6": {
        headlineLead: "Pam biara a ɛda so",
        headlineAccent: "wɔde nsa na ɛyɛɛeɛ.",
        description:
          "Asaawa nwene a wɔakɔbɔ mu ne atifi fam agyiraehyɛdeɛ.",
        ctaLabel: "Hwɛ Nnwuma No",
      },
      "h-7": {
        headlineLead: "Ataadeɛ fɛfɛ ne",
        headlineAccent: "fugu nwene pa.",
        description:
          "Nnɛyi ataadeɛ a wɔde indigo ne asaawa fitaa anwene.",
        ctaLabel: "Tɔ Mmaa Deɛ",
      },
    },
    services: {
      freeShippingTitle: "Nkrataa a Yɛntua Ka",
      freeShippingDesc: "Yɛde batakari ne nneɛma nyinaa brɛ wo kwa",
      supportTitle: "Mmoa 24/7",
      supportDesc: "Mmoa a ɛfa sɛbe ne nkrataa ho dabiara",
      returnTitle: "Sika Nsanba",
      returnDesc: "Nna 30 nsanba a ɔhaw biara nni mu",
    },
    showcase: {
      bestSeller: "Deɛ Ɛkɔ Yie",
      newArrivals: "Nneɛma Foforɔ",
      mostPopular: "Deɛ Nnipa Pɛ",
      discoverMore: "HWƐ PII",
    },
    product: {
      addToBag: "Fa ka bɔtɔ ho",
      added: "De aka ho",
      hot: "Fɛfɛ",
      sale: "Ntotoeɛ",
      inStock: "Ɛwɔ hɔ",
      outOfStock: "Asa",
    },
    shop: {
      title: "Dwa",
      allProducts: "Nneɛma Nyinaa",
      categories: "Nkyekyɛmu",
      price: "Boɔ",
      size: "Sɛbe",
      color: "Ahosuo",
      sortBy: "Hyehyɛ",
      clearFilters: "Popa",
      noMatches: "Yɛanhu adeɛ a ɛne wo nhyehyɛeɛ kɔ.",
      showing: "Reyi",
      of: "wɔ",
      products: "nneɛma",
    },
    cart: {
      title: "Wo Bɔtɔ",
      emptyTitle: "Wo bɔtɔ mu da hɔ",
      emptyDesc: "Fa batakari, ataadeɛ, anaasɛ nneɛma ka wo bɔtɔ ho.",
      continueShopping: "Kɔ so tɔ adeɛ",
      selectAll: "Yi nyinaa",
      orderSummary: "Nkrataa Nhyehyɛeɛ",
      subtotal: "Ka a ɛdi kan",
      delivery: "Nkrataa ka",
      taxes: "Toɔ",
      discount: "Teɛso",
      total: "Ne nyinaa",
      proceedToCheckout: "Kɔtua ka",
      memberCheckout: "Onyinpayini tua ka",
      remove: "Yi firi hɔ",
      saveForLater: "Sie ma akyire",
      promoPlaceholder: "Promo koodu",
      apply: "Di dwuma",
    },
    wishlist: {
      title: "Deɛ Mepɛ",
      product: "Adeɛ",
      price: "Boɔ",
      dateAdded: "Da a wɔde kaa ho",
      stockStatus: "Ɛwɔ hɔ anaa",
      addToCart: "Fa ka bɔtɔ ho",
      addAllToCart: "Fa nyinaa ka ho",
      clearWishlist: "Popa nyinaa",
      emptyTitle: "Hwee nni deɛ wopɛ mu",
      emptyDesc: "Sie nneɛma a wopɛ wɔ ha.",
    },
    orders: {
      title: "Wo Nkrataa",
      noOrders: "Wonni nkrataa biara seesei.",
      orderPlaced: "Nkrataa Si So",
      picked: "Wɔapaw",
      packed: "Wɔakyekyere",
      shipped: "Wɔamane",
      delivered: "Aduru",
      orderItems: "Nneɛma a Wokraeɛ",
      subtotal: "Ka a ɛdi kan",
      shippingCharge: "Nkrataa ka",
      taxFee: "Toɔ",
      total: "Ne nyinaa",
      printInvoice: "Printi Receipt",
    },
  },
};

function isValidLanguage(value: string | null): value is Language {
  return value === "English" || value === "Français" || value === "Twi";
}

function readStoredLanguage(): Language {
  if (typeof window === "undefined") return "English";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return isValidLanguage(raw) ? raw : "English";
  } catch {
    return "English";
  }
}

function getServerSnapshot(): Language {
  return "English";
}

function subscribeLanguage(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleChange = () => onStoreChange();
  window.addEventListener(LANGUAGE_EVENT, handleChange);
  window.addEventListener("storage", handleChange);
  return () => {
    window.removeEventListener(LANGUAGE_EVENT, handleChange);
    window.removeEventListener("storage", handleChange);
  };
}

interface LanguageContextValue {
  language: Language;
  setLanguage: (next: Language) => void;
  t: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: "English",
  setLanguage: () => {},
  t: TRANSLATIONS.English,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const language = useSyncExternalStore(
    subscribeLanguage,
    readStoredLanguage,
    getServerSnapshot,
  );

  useEffect(() => {
    document.documentElement.lang = LANGUAGE_CODES[language];
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    window.dispatchEvent(new Event(LANGUAGE_EVENT));
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: TRANSLATIONS[language],
    }),
    [language, setLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
