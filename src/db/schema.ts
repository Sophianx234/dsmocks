import { sql } from "drizzle-orm";
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

/**
 * Mirrors the exact structure of the D smocks Product Details Page (/shop/[id]):
 * - Upper Hero: 4-photo gallery, category, badge, title, auto-generated unique slug,
 *   price + strikethrough compare_at_price, short_description, color swatches,
 *   S–XXXL sizes, stock/in-stock status, SKU, and tags.
 * - Tab 1 (Description): editorial serif headline, rich HTML body, 4 craft highlights.
 * - Tab 2 (Additional Information): DETAILS bullets, SIZE & FIT bullets, CARE bullets,
 *   and BEYOND COMPARE pricing & policy matrix JSON.
 */
export const productsTable = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    sku: text("sku").notNull().unique(),
    title: text("title").notNull(),
    category: text("category").notNull(),
    badge: text("badge"), // "Hot" | "Sale" | null
    price: real("price").notNull(),
    compareAtPrice: real("compare_at_price"),
    shortDescription: text("short_description").notNull().default(""),
    primaryImageUrl: text("primary_image_url").notNull(),
    galleryJson: text("gallery_json").notNull().default("[]"), // 4 PDP gallery image URLs
    colorsJson: text("colors_json").notNull().default("[]"), // [{ name, hex, border? }]
    sizesJson: text("sizes_json")
      .notNull()
      .default('["S","M","L","XL","XXL","XXXL"]'),
    tagsJson: text("tags_json").notNull().default("[]"),
    stock: integer("stock").notNull().default(24),
    status: text("status").notNull().default("Active"), // "Active" | "Non Active"
    visibility: text("visibility").notNull().default("Published"), // "Published" | "Schedule" | "Hidden"
    publishDate: text("publish_date"),
    // Lower Tab 1: Description
    descriptionHeadline: text("description_headline")
      .notNull()
      .default("Woven strip by strip on traditional northern handlooms."),
    descriptionHtml: text("description_html").notNull().default(""),
    craftHighlightsJson: text("craft_highlights_json").notNull().default("[]"),
    // Lower Tab 2: Additional Information (DETAILS | SIZE & FIT | CARE + BEYOND COMPARE)
    detailsBulletsJson: text("details_bullets_json").notNull().default("[]"),
    sizeAndFitBulletsJson: text("size_and_fit_bullets_json")
      .notNull()
      .default("[]"),
    careBulletsJson: text("care_bullets_json").notNull().default("[]"),
    beyondCompareJson: text("beyond_compare_json").notNull().default("{}"),
    rating: real("rating").notNull().default(4.8),
    reviewCount: integer("review_count").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_products_slug").on(table.slug),
    index("idx_products_category").on(table.category),
    index("idx_products_status").on(table.status),
  ],
);

export const mediaAssetsTable = sqliteTable("media_assets", {
  r2Key: text("r2_key").primaryKey(),
  filename: text("filename").notNull(),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  publicUrl: text("public_url").notNull(),
  productId: text("product_id"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const customersTable = sqliteTable(
  "customers",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    phone: text("phone").notNull().default(""),
    location: text("location").notNull(),
    region: text("region").notNull().default("Others"),
    ordersCount: integer("orders_count").notNull().default(0),
    totalSpent: real("total_spent").notNull().default(0),
    avatarUrl: text("avatar_url").notNull().default("/imgs/products/p-2.jpg"),
    isNew: integer("is_new", { mode: "boolean" }).notNull().default(true),
    joinedDate: text("joined_date")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [index("idx_customers_region").on(table.region)],
);

export const ordersTable = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull(),
    customerPhone: text("customer_phone").notNull().default(""),
    collectionSummary: text("collection_summary").notNull(),
    itemsJson: text("items_json").notNull(),
    subtotal: real("subtotal").notNull(),
    shippingFee: real("shipping_fee").notNull().default(0),
    total: real("total").notNull(),
    paymentMethod: text("payment_method").notNull(),
    paystackReference: text("paystack_reference"),
    paymentStatus: text("payment_status").notNull().default("Pending"),
    paidAt: text("paid_at"),
    status: text("status").notNull().default("Processing"),
    deliveryAddress: text("delivery_address").notNull(),
    deliveryCity: text("delivery_city").notNull(),
    deliveryRegion: text("delivery_region").notNull().default(""),
    deliveryCountry: text("delivery_country").notNull().default("Ghana"),
    deliveryPostalCode: text("delivery_postal_code").notNull().default(""),
    deliveryLat: real("delivery_lat").notNull(),
    deliveryLng: real("delivery_lng").notNull(),
    landmarkNote: text("landmark_note").notNull().default(""),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_orders_status").on(table.status),
    index("idx_orders_paystack_ref").on(table.paystackReference),
  ],
);

export const paymentsTable = sqliteTable(
  "payments",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id").notNull(),
    orderNumber: text("order_number").notNull(),
    reference: text("reference").notNull().unique(),
    amount: real("amount").notNull(),
    amountSubunits: integer("amount_subunits").notNull(),
    currency: text("currency").notNull().default("GHS"),
    channel: text("channel").notNull().default("card"),
    paymentMethodLabel: text("payment_method_label").notNull(),
    gatewayResponse: text("gateway_response").notNull().default("Approved"),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull(),
    status: text("status").notNull().default("Paid"),
    paidAt: text("paid_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_payments_reference").on(table.reference),
    index("idx_payments_order_id").on(table.orderId),
  ],
);

export const deliveryZonesTable = sqliteTable("delivery_zones", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  scope: text("scope").notNull(),
  areasJson: text("areas_json").notNull(),
  feeGhs: real("fee_ghs").notNull(),
  estimatedWindow: text("estimated_window").notNull(),
  freeDeliveryEligible: integer("free_delivery_eligible", { mode: "boolean" })
    .notNull()
    .default(true),
  courierName: text("courier_name").notNull().default(""),
  courierPhone: text("courier_phone").notNull().default(""),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const courierContactsTable = sqliteTable("courier_contacts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phoneWhatsapp: text("phone_whatsapp").notNull(),
  coverageArea: text("coverage_area").notNull(),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const storeSettingsTable = sqliteTable("store_settings", {
  key: text("key").primaryKey(),
  valueJson: text("value_json").notNull(),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const usersTable = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    fullName: text("full_name").notNull(),
    email: text("email").notNull().unique(),
    phone: text("phone").notNull().default(""),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("customer"), // "customer" | "admin"
    emailVerified: integer("email_verified", { mode: "boolean" })
      .notNull()
      .default(false),
    emailVerifiedAt: text("email_verified_at"),
    verificationToken: text("verification_token"),
    verificationTokenExpiresAt: text("verification_token_expires_at"),
    resetToken: text("reset_token"),
    resetTokenExpiresAt: text("reset_token_expires_at"),
    avatarUrl: text("avatar_url").notNull().default("/imgs/products/p-2.jpg"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_users_email").on(table.email),
    index("idx_users_verification_token").on(table.verificationToken),
    index("idx_users_reset_token").on(table.resetToken),
  ],
);

export const sessionsTable = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    token: text("token").notNull().unique(),
    expiresAt: text("expires_at").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_sessions_token").on(table.token),
    index("idx_sessions_user_id").on(table.userId),
  ],
);

export const otpChallengesTable = sqliteTable(
  "otp_challenges",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    email: text("email").notNull(),
    purpose: text("purpose").notNull(), // "admin_login" | "password_reset"
    codeHash: text("code_hash").notNull(),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(5),
    expiresAt: text("expires_at").notNull(),
    consumedAt: text("consumed_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_otp_challenges_email_purpose").on(table.email, table.purpose),
    index("idx_otp_challenges_user_id").on(table.userId),
  ],
);

export const userCartsTable = sqliteTable("user_carts", {
  userId: text("user_id").primaryKey(),
  itemsJson: text("items_json").notNull().default("[]"),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});
