import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export interface ReceiptLineItem {
  title: string;
  size?: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderReceiptEmailProps {
  customerName: string;
  orderNumber: string;
  currency?: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  deliveryAddress: string;
  items: ReceiptLineItem[];
  trackUrl: string;
}

function formatGhs(amount: number, currency = "GHS"): string {
  const prefix = currency === "GHS" ? "GH₵" : `${currency} `;
  return `${prefix}${Number(amount || 0).toFixed(2)}`;
}

export function OrderReceiptEmailTemplate({
  customerName,
  orderNumber,
  currency = "GHS",
  subtotal,
  shippingFee,
  total,
  deliveryAddress,
  items,
  trackUrl,
}: OrderReceiptEmailProps) {
  const firstName = customerName.trim().split(/\s+/)[0] || "there";

  return (
    <Html lang="en">
      <Head />
      <Preview>
        Order {orderNumber} confirmed — thank you for shopping with D smocks.
      </Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={brandHeaderStyle}>
            <Text style={brandMarkStyle}>D smocks</Text>
            <Text style={brandTagStyle}>ORDER CONFIRMATION</Text>
          </Section>

          <Section style={cardStyle}>
            <Text style={eyebrowStyle}>PAYMENT RECEIVED</Text>
            <Heading as="h1" style={headingStyle}>
              Thank you, {firstName}.
            </Heading>

            <Text style={paragraphStyle}>
              Your order <strong>{orderNumber}</strong> has been confirmed and
              is now being prepared for dispatch. You can track its live status
              anytime using the button below—no password needed.
            </Text>

            <Section style={ctaWrapStyle}>
              <Button href={trackUrl} style={ctaButtonStyle}>
                Track Your Order
              </Button>
            </Section>

            <Hr style={dividerStyle} />

            <Text style={sectionLabelStyle}>ITEMS ORDERED</Text>
            {items.map((item, idx) => (
              <Section key={`${item.title}-${idx}`} style={itemRowStyle}>
                <Text style={itemTitleStyle}>
                  {item.quantity}&times; {item.title}
                  {item.size ? ` (${item.size})` : ""}
                </Text>
                <Text style={itemPriceStyle}>
                  {formatGhs(item.unitPrice * item.quantity, currency)}
                </Text>
              </Section>
            ))}

            <Hr style={dividerStyle} />

            <Section style={summaryRowStyle}>
              <Text style={summaryLabelStyle}>Subtotal</Text>
              <Text style={summaryValueStyle}>
                {formatGhs(subtotal, currency)}
              </Text>
            </Section>
            <Section style={summaryRowStyle}>
              <Text style={summaryLabelStyle}>Delivery</Text>
              <Text style={summaryValueStyle}>
                {formatGhs(shippingFee, currency)}
              </Text>
            </Section>
            <Section style={summaryRowStyle}>
              <Text style={totalLabelStyle}>Total Paid</Text>
              <Text style={totalValueStyle}>{formatGhs(total, currency)}</Text>
            </Section>

            <Hr style={dividerStyle} />

            <Text style={sectionLabelStyle}>DELIVERY ADDRESS</Text>
            <Text style={mutedNoteStyle}>{deliveryAddress}</Text>
          </Section>

          <Section style={footerStyle}>
            <Text style={footerTextStyle}>
              D smocks Heritage Atelier &middot; Accra, Ghana
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const bodyStyle = {
  backgroundColor: "#f4f6f9",
  fontFamily:
    "'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  margin: "0",
  padding: "32px 16px",
};

const containerStyle = {
  margin: "0 auto",
  maxWidth: "560px",
  width: "100%",
};

const brandHeaderStyle = {
  paddingBottom: "20px",
  textAlign: "center" as const,
};

const brandMarkStyle = {
  color: "#141820",
  fontSize: "24px",
  fontWeight: "700",
  letterSpacing: "-0.03em",
  lineHeight: "1.1",
  margin: "0",
};

const brandTagStyle = {
  color: "#6d7685",
  fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
  fontSize: "10px",
  fontWeight: "600",
  letterSpacing: "0.14em",
  margin: "6px 0 0",
};

const cardStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid #e5e9f0",
  borderRadius: "4px",
  padding: "36px 32px",
};

const eyebrowStyle = {
  color: "#0656BE",
  fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
  fontSize: "11px",
  fontWeight: "600",
  letterSpacing: "0.1em",
  margin: "0 0 10px",
};

const headingStyle = {
  color: "#141820",
  fontSize: "24px",
  fontWeight: "600",
  letterSpacing: "-0.025em",
  lineHeight: "1.2",
  margin: "0 0 14px",
};

const paragraphStyle = {
  color: "#4a5260",
  fontSize: "14px",
  lineHeight: "1.65",
  margin: "0 0 22px",
};

const ctaWrapStyle = {
  margin: "0 0 8px",
  textAlign: "center" as const,
};

const ctaButtonStyle = {
  backgroundColor: "#0656BE",
  borderRadius: "3px",
  color: "#ffffff",
  display: "inline-block",
  fontSize: "13.5px",
  fontWeight: "600",
  padding: "12px 28px",
  textDecoration: "none",
};

const dividerStyle = {
  borderColor: "#eceff4",
  margin: "22px 0",
};

const sectionLabelStyle = {
  color: "#6d7685",
  fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
  fontSize: "10.5px",
  fontWeight: "600",
  letterSpacing: "0.1em",
  margin: "0 0 10px",
};

const itemRowStyle = {
  marginBottom: "8px",
};

const itemTitleStyle = {
  color: "#141820",
  fontSize: "13.5px",
  fontWeight: "500",
  margin: "0",
};

const itemPriceStyle = {
  color: "#4a5260",
  fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
  fontSize: "12.5px",
  margin: "2px 0 0",
};

const summaryRowStyle = {
  marginBottom: "6px",
};

const summaryLabelStyle = {
  color: "#6d7685",
  fontSize: "13px",
  margin: "0",
};

const summaryValueStyle = {
  color: "#141820",
  fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
  fontSize: "13px",
  fontWeight: "600",
  margin: "2px 0 0",
};

const totalLabelStyle = {
  color: "#141820",
  fontSize: "14px",
  fontWeight: "700",
  margin: "6px 0 0",
};

const totalValueStyle = {
  color: "#0656BE",
  fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
  fontSize: "16px",
  fontWeight: "700",
  margin: "2px 0 0",
};

const mutedNoteStyle = {
  color: "#4a5260",
  fontSize: "13px",
  lineHeight: "1.55",
  margin: "0",
};

const footerStyle = {
  paddingTop: "20px",
  textAlign: "center" as const,
};

const footerTextStyle = {
  color: "#7c8594",
  fontSize: "11.5px",
  lineHeight: "1.5",
  margin: "0",
};

export default OrderReceiptEmailTemplate;
