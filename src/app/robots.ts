import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/shop",
          "/shop/",
          "/about",
          "/delivery-returns",
          "/faqs",
          "/contact",
          "/privacy",
          "/refund-policy",
          "/terms",
        ],
        disallow: [
          "/admin",
          "/admin/",
          "/api/",
          "/checkout",
          "/checkout/",
          "/cart",
          "/account",
          "/orders",
          "/wishlist",
          "/login",
          "/signup",
          "/verify-email",
          "/forgot-password",
          "/accept-invite",
        ],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
