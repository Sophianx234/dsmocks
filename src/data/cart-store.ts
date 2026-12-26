import {
  getProductHrefSlug,
  STANDARD_SIZES,
  type ProductColorName,
  type ProductItem,
  type StandardSize,
} from "@/data/products";

export interface CartLineItem {
  id: string;
  productId: string;
  tag: string;
  title: string;
  image: string;
  color: ProductColorName;
  size: StandardSize;
  unitPrice: number;
  quantity: number;
  selected: boolean;
  saved: boolean;
  /** False when the item is only saved in the wishlist and not in the active cart. Defaults to true for legacy items. */
  inCart?: boolean;
}

export function isItemInCart(item: Pick<CartLineItem, "inCart">): boolean {
  return item.inCart !== false;
}

export const INITIAL_CART_ITEMS: readonly CartLineItem[] = [];

const CART_STORAGE_KEY = "dsmocks_cart_items_v1";
const CART_DIRTY_KEY = "dsmocks_cart_dirty_v1";
const CART_SYNC_DEBOUNCE_MS = 300;

let cachedCartRaw: string | null = null;
let cachedCartItems: readonly CartLineItem[] = INITIAL_CART_ITEMS;
const cartListeners = new Set<() => void>();

let activeSyncUserId: string | null = null;
let syncPromise: Promise<void> | null = null;
let syncDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let storageListenerAttached = false;

function notifyCartListeners() {
  cartListeners.forEach((fn) => fn());
}

function attachStorageListener() {
  if (typeof window === "undefined" || storageListenerAttached) return;
  storageListenerAttached = true;
  window.addEventListener("storage", (event) => {
    if (event.key !== CART_STORAGE_KEY) return;
    cachedCartRaw = null;
    notifyCartListeners();
  });
}

function isCartDirty(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(CART_DIRTY_KEY) === "1";
  } catch {
    return false;
  }
}

function setCartDirty(dirty: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (dirty) {
      window.localStorage.setItem(CART_DIRTY_KEY, "1");
    } else {
      window.localStorage.removeItem(CART_DIRTY_KEY);
    }
  } catch {
    // Ignore storage errors cleanly
  }
}

function writeCartToStorage(nextItems: readonly CartLineItem[]): void {
  if (typeof window === "undefined") return;
  try {
    const nextRaw = JSON.stringify(nextItems);
    window.localStorage.setItem(CART_STORAGE_KEY, nextRaw);
    cachedCartRaw = nextRaw;
    cachedCartItems = nextItems;
    notifyCartListeners();
  } catch {
    // Ignore storage errors cleanly
  }
}

function scheduleServerCartPush(items: readonly CartLineItem[]): void {
  if (typeof window === "undefined" || !activeSyncUserId) return;
  if (syncDebounceTimer) {
    clearTimeout(syncDebounceTimer);
  }
  const userIdSnapshot = activeSyncUserId;
  syncDebounceTimer = setTimeout(() => {
    syncDebounceTimer = null;
    if (activeSyncUserId !== userIdSnapshot) return;
    void fetch("/api/cart", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    })
      .then((res) => {
        if (res.ok && activeSyncUserId === userIdSnapshot) {
          setCartDirty(false);
        }
      })
      .catch(() => {
        // Keep dirty flag true so the next sync retries
      });
  }, CART_SYNC_DEBOUNCE_MS);
}

export function setCartSyncUser(userId: string | null): void {
  if (userId === activeSyncUserId) return;
  if (syncDebounceTimer) {
    clearTimeout(syncDebounceTimer);
    syncDebounceTimer = null;
  }
  activeSyncUserId = userId;
  if (!userId) {
    syncPromise = null;
    setCartDirty(false);
  }
}

export async function syncCartWithSession(
  userId: string | null,
): Promise<void> {
  if (typeof window === "undefined") return;
  if (!userId) {
    setCartSyncUser(null);
    return;
  }

  if (activeSyncUserId === userId && syncPromise) {
    return syncPromise;
  }

  activeSyncUserId = userId;

  syncPromise = (async () => {
    try {
      const localItems = loadCartItems();
      const dirty = isCartDirty();

      if (dirty) {
        // User modified local cart before signing in (or while offline) -> merge with server
        const mergeRes = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: localItems }),
        });
        if (!mergeRes.ok || activeSyncUserId !== userId) return;
        const mergePayload = (await mergeRes.json()) as {
          items?: CartLineItem[];
        };
        if (Array.isArray(mergePayload.items)) {
          writeCartToStorage(mergePayload.items);
          setCartDirty(false);
        }
        return;
      }

      // Fresh device or clean local state -> pull authoritative server cart
      const getRes = await fetch("/api/cart", { cache: "no-store" });
      if (!getRes.ok || activeSyncUserId !== userId) return;
      const getPayload = (await getRes.json()) as {
        items?: CartLineItem[] | null;
      };

      if (Array.isArray(getPayload.items)) {
        writeCartToStorage(getPayload.items);
        setCartDirty(false);
      } else {
        // First time this user has synced a cart -> seed server with current items
        const putRes = await fetch("/api/cart", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: localItems }),
        });
        if (putRes.ok && activeSyncUserId === userId) {
          setCartDirty(false);
        }
      }
    } catch {
      // Fail gracefully and stay on localStorage cache
    }
  })();

  return syncPromise;
}

export function subscribeCartStore(onStoreChange: () => void) {
  attachStorageListener();
  cartListeners.add(onStoreChange);
  return () => {
    cartListeners.delete(onStoreChange);
  };
}

export function getCartServerSnapshot(): readonly CartLineItem[] {
  return INITIAL_CART_ITEMS;
}

export function loadCartItems(): readonly CartLineItem[] {
  if (typeof window === "undefined") return INITIAL_CART_ITEMS;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedCartRaw) return cachedCartItems;
    cachedCartRaw = raw;
    if (raw === null) {
      cachedCartItems = INITIAL_CART_ITEMS;
      return cachedCartItems;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedCartItems = Array.isArray(parsed)
      ? (parsed as CartLineItem[])
      : INITIAL_CART_ITEMS;
    return cachedCartItems;
  } catch {
    return INITIAL_CART_ITEMS;
  }
}

export function saveCartItems(nextItems: readonly CartLineItem[]): void {
  if (typeof window === "undefined") return;
  writeCartToStorage(nextItems);
  setCartDirty(true);
  scheduleServerCartPush(nextItems);
}

export function updateCartItems(
  updater: (prev: CartLineItem[]) => CartLineItem[],
): void {
  const current = [...loadCartItems()];
  saveCartItems(updater(current));
}

export function addItemToCart(options: {
  product: ProductItem;
  size?: string;
  color?: string;
  quantity?: number;
  selectExclusively?: boolean;
}): void {
  const {
    product,
    size,
    color,
    quantity = 1,
    selectExclusively = false,
  } = options;
  const slug = getProductHrefSlug(product);
  const resolvedSize: StandardSize = STANDARD_SIZES.includes(
    size as StandardSize,
  )
    ? (size as StandardSize)
    : product.sizes[0] || "L";
  const resolvedColor: ProductColorName =
    (color as ProductColorName) || product.colors[0] || "Indigo";

  updateCartItems((prev) => {
    const base = selectExclusively
      ? prev.map((item) => ({ ...item, selected: false }))
      : [...prev];

    const matchIdx = base.findIndex(
      (item) =>
        (item.productId === slug || item.productId === product.id) &&
        item.size === resolvedSize &&
        item.color === resolvedColor,
    );

    if (matchIdx >= 0) {
      const existing = base[matchIdx];
      base[matchIdx] = {
        ...existing,
        quantity: selectExclusively
          ? quantity
          : isItemInCart(existing)
            ? existing.quantity + Math.max(1, quantity)
            : Math.max(1, quantity),
        inCart: true,
        selected: true,
      };
      return base;
    }

    return [
      {
        id: `cart-${Date.now()}-${slug}`,
        productId: slug,
        tag: product.category.split(" ")[0].toUpperCase(),
        title: product.title,
        image: product.image,
        color: resolvedColor,
        size: resolvedSize,
        unitPrice: product.numericPrice,
        quantity: Math.max(1, quantity),
        selected: true,
        saved: false,
        inCart: true,
      },
      ...base,
    ];
  });
}

export function clearSelectedCartItems(): void {
  updateCartItems((prev) =>
    prev.flatMap((item) => {
      if (!isItemInCart(item) || !item.selected) {
        return [item];
      }
      if (item.saved) {
        return [{ ...item, inCart: false, selected: false }];
      }
      return [];
    }),
  );
}

export function clearCartAfterPayment(): void {
  if (typeof window === "undefined") return;
  const current = [...loadCartItems()];
  const remaining = current.flatMap((item) => {
    if (!isItemInCart(item)) return [item];
    if (item.saved) return [{ ...item, inCart: false, selected: false }];
    return [];
  });

  if (syncDebounceTimer) {
    clearTimeout(syncDebounceTimer);
    syncDebounceTimer = null;
  }

  writeCartToStorage(remaining);
  setCartDirty(true);

  // Push cleared cart immediately to server so DB stays in sync across devices
  void fetch("/api/cart", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: remaining }),
  })
    .then((res) => {
      if (res.ok) {
        setCartDirty(false);
      }
    })
    .catch(() => {
      // Keep dirty flag true so the next session sync retries cleanly
    });
}

export function isProductWishlisted(
  items: readonly CartLineItem[],
  product: Pick<ProductItem, "id" | "title" | "slug">,
): boolean {
  const slug = getProductHrefSlug(product);
  return items.some(
    (item) =>
      item.saved &&
      (item.productId === slug || item.productId === product.id),
  );
}

export function toggleProductWishlist(options: {
  product: ProductItem;
  size?: string;
  color?: string;
}): boolean {
  const { product, size, color } = options;
  const slug = getProductHrefSlug(product);
  const resolvedSize: StandardSize = STANDARD_SIZES.includes(
    size as StandardSize,
  )
    ? (size as StandardSize)
    : product.sizes[0] || "L";
  const resolvedColor: ProductColorName =
    (color as ProductColorName) || product.colors[0] || "Indigo";

  let nextSaved = false;

  updateCartItems((prev) => {
    const existingIdx = prev.findIndex(
      (item) => item.productId === slug || item.productId === product.id,
    );

    if (existingIdx >= 0) {
      const currentlySaved = prev.some(
        (item) =>
          item.saved &&
          (item.productId === slug || item.productId === product.id),
      );
      nextSaved = !currentlySaved;
      return prev.flatMap((item) => {
        if (item.productId !== slug && item.productId !== product.id) {
          return [item];
        }
        // If removing from wishlist and item isn't in the cart, remove it completely
        if (!nextSaved && !isItemInCart(item)) {
          return [];
        }
        return [
          {
            ...item,
            saved: nextSaved,
            size: nextSaved && !item.saved ? resolvedSize : item.size,
            color: nextSaved && !item.saved ? resolvedColor : item.color,
          },
        ];
      });
    }

    nextSaved = true;
    return [
      {
        id: `wish-${Date.now()}-${slug}`,
        productId: slug,
        tag: product.category.split(" ")[0].toUpperCase(),
        title: product.title,
        image: product.image,
        color: resolvedColor,
        size: resolvedSize,
        unitPrice: product.numericPrice,
        quantity: 1,
        selected: false,
        saved: true,
        inCart: false,
      },
      ...prev,
    ];
  });

  return nextSaved;
}
