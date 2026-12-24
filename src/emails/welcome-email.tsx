import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export interface WelcomeEmailTemplateProps {
  fullName: string;
  appUrl: string;
}

export function WelcomeEmailTemplate({
  fullName,
  appUrl,
}: WelcomeEmailTemplateProps) {
  const firstName = fullName.trim().split(/\s+/)[0] || "Friend";

  return (
    <Html lang="en">
      <Head />
      <Preview>
        Your D smocks email is verified. Welcome to the atelier.
      </Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={brandHeaderStyle}>
            <Text style={brandMarkStyle}>D smocks</Text>
            <Text style={brandTagStyle}>HANDLOOM ATELIER &middot; ACCRA</Text>
          </Section>

          <Section style={cardStyle}>
            <Text style={eyebrowStyle}>WELCOME TO D SMOCKS</Text>
            <Heading as="h1" style={headingStyle}>
              You&apos;re all set, {firstName}.
            </Heading>

            <Text style={paragraphStyle}>
              Your email address is now verified. Every piece at D smocks is
              woven strip by strip on traditional northern handlooms and
              tailored in small batches for enduring structure.
            </Text>

            <Section style={ctaWrapperStyle}>
              <Button href={`${appUrl}/shop`} style={buttonStyle}>
                Explore the Collection
              </Button>
            </Section>

            <Hr style={dividerStyle} />

            <Text style={perkTitleStyle}>What&apos;s unlocked on your account</Text>
            <Text style={perkItemStyle}>
              &bull; Faster Paystack checkout with saved delivery details
            </Text>
            <Text style={perkItemStyle}>
              &bull; Real-time order receipts and dispatch updates
            </Text>
            <Text style={perkItemStyle}>
              &bull; Early access to limited Tamale &amp; Bolgatanga loom drops
            </Text>
          </Section>

          <Section style={footerStyle}>
            <Text style={footerTextStyle}>
              D smocks Heritage Atelier &middot; 14 Fourth Circular Road,
              Cantonments, Accra
            </Text>
            <Text style={footerLinksStyle}>
              <Link href={`${appUrl}/shop`} style={footerLinkStyle}>
                Shop
              </Link>
              {"  ·  "}
              <Link href={`${appUrl}/cart`} style={footerLinkStyle}>
                Your Bag
              </Link>
              {"  ·  "}
              <Link href={`${appUrl}/login`} style={footerLinkStyle}>
                Sign In
              </Link>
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
  fontFamily:
    "'Plus Jakarta Sans', 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  fontSize: "26px",
  fontWeight: "600",
  letterSpacing: "-0.02em",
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
  color: "#15803d",
  fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
  fontSize: "11px",
  fontWeight: "600",
  letterSpacing: "0.1em",
  margin: "0 0 10px",
};

const headingStyle = {
  color: "#141820",
  fontFamily:
    "'Plus Jakarta Sans', 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  fontSize: "28px",
  fontWeight: "400",
  letterSpacing: "-0.02em",
  lineHeight: "1.2",
  margin: "0 0 16px",
};

const paragraphStyle = {
  color: "#4a5260",
  fontSize: "14px",
  lineHeight: "1.65",
  margin: "0 0 24px",
};

const ctaWrapperStyle = {
  margin: "0 0 24px",
};

const buttonStyle = {
  backgroundColor: "#0656BE",
  borderRadius: "3px",
  color: "#ffffff",
  display: "inline-block",
  fontSize: "13.5px",
  fontWeight: "600",
  padding: "13px 28px",
  textDecoration: "none",
};

const dividerStyle = {
  borderColor: "#eceff4",
  margin: "24px 0 18px",
};

const perkTitleStyle = {
  color: "#141820",
  fontSize: "13px",
  fontWeight: "600",
  margin: "0 0 10px",
};

const perkItemStyle = {
  color: "#4a5260",
  fontSize: "13px",
  lineHeight: "1.6",
  margin: "0 0 4px",
};

const footerStyle = {
  paddingTop: "20px",
  textAlign: "center" as const,
};

const footerTextStyle = {
  color: "#7c8594",
  fontSize: "11.5px",
  lineHeight: "1.5",
  margin: "0 0 6px",
};

const footerLinksStyle = {
  color: "#9aa3b2",
  fontSize: "11.5px",
  margin: "0",
};

const footerLinkStyle = {
  color: "#4a5260",
  textDecoration: "underline",
};

export default WelcomeEmailTemplate;
