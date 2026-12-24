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

export interface VerifyEmailTemplateProps {
  fullName: string;
  verifyUrl: string;
  appUrl: string;
}

export function VerifyEmailTemplate({
  fullName,
  verifyUrl,
  appUrl,
}: VerifyEmailTemplateProps) {
  const firstName = fullName.trim().split(/\s+/)[0] || "there";

  return (
    <Html lang="en">
      <Head />
      <Preview>
        Verify your email to activate your D smocks account.
      </Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          {/* Top Brand Bar */}
          <Section style={brandHeaderStyle}>
            <Text style={brandMarkStyle}>D smocks</Text>
            <Text style={brandTagStyle}>HANDLOOM ATELIER &middot; ACCRA</Text>
          </Section>

          {/* Main Card */}
          <Section style={cardStyle}>
            <Text style={eyebrowStyle}>EMAIL VERIFICATION</Text>
            <Heading as="h1" style={headingStyle}>
              Confirm your email, {firstName}.
            </Heading>

            <Text style={paragraphStyle}>
              Thank you for creating an account with D smocks. Please verify
              your email address below to activate seamless checkout, order
              tracking, and dispatch updates for our hand-loomed garments.
            </Text>

            <Section style={ctaWrapperStyle}>
              <Button href={verifyUrl} style={buttonStyle}>
                Verify Email Address
              </Button>
            </Section>

            <Text style={mutedNoteStyle}>
              This verification link expires in 24 hours. If you did not create
              a D smocks account, you can safely ignore this email.
            </Text>

            <Hr style={dividerStyle} />

            <Text style={fallbackLabelStyle}>
              Or copy and paste this link into your browser:
            </Text>
            <Link href={verifyUrl} style={fallbackLinkStyle}>
              {verifyUrl}
            </Link>
          </Section>

          {/* Footer */}
          <Section style={footerStyle}>
            <Text style={footerTextStyle}>
              D smocks Heritage Atelier &middot; 14 Fourth Circular Road,
              Cantonments, Accra
            </Text>
            <Text style={footerLinksStyle}>
              <Link href={`${appUrl}/shop`} style={footerLinkStyle}>
                Shop Collection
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
  color: "#0656BE",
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

const mutedNoteStyle = {
  color: "#6d7685",
  fontSize: "12.5px",
  lineHeight: "1.55",
  margin: "0",
};

const dividerStyle = {
  borderColor: "#eceff4",
  margin: "24px 0 18px",
};

const fallbackLabelStyle = {
  color: "#6d7685",
  fontSize: "11.5px",
  margin: "0 0 6px",
};

const fallbackLinkStyle = {
  color: "#0656BE",
  fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
  fontSize: "11.5px",
  lineHeight: "1.5",
  wordBreak: "break-all" as const,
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

export default VerifyEmailTemplate;
