import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export interface AdminOtpEmailTemplateProps {
  fullName: string;
  otpCode: string;
  expiresMinutes?: number;
}

export function AdminOtpEmailTemplate({
  fullName,
  otpCode,
  expiresMinutes = 10,
}: AdminOtpEmailTemplateProps) {
  const firstName = fullName.trim().split(/\s+/)[0] || "Admin";
  const formattedOtp = `${otpCode.slice(0, 3)} ${otpCode.slice(3, 6)}`;

  return (
    <Html lang="en">
      <Head />
      <Preview>
        Your D smocks admin sign-in verification code is {otpCode}.
      </Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={brandHeaderStyle}>
            <Text style={brandMarkStyle}>D smocks</Text>
            <Text style={brandTagStyle}>ADMIN SECURITY &middot; 2FA</Text>
          </Section>

          <Section style={cardStyle}>
            <Text style={eyebrowStyle}>TWO-FACTOR VERIFICATION</Text>
            <Heading as="h1" style={headingStyle}>
              Verify your admin sign-in, {firstName}.
            </Heading>

            <Text style={paragraphStyle}>
              A sign-in attempt was just made to your D smocks Admin Portal
              account. Enter the 6-digit one-time verification code below to
              complete your login.
            </Text>

            <Section style={otpBoxStyle}>
              <Text style={otpLabelStyle}>ONE-TIME VERIFICATION CODE</Text>
              <Text style={otpCodeStyle}>{formattedOtp}</Text>
            </Section>

            <Text style={mutedNoteStyle}>
              This code expires in <strong>{expiresMinutes} minutes</strong> and
              can only be used once. Do not share this code with anyone.
            </Text>

            <Hr style={dividerStyle} />

            <Text style={securityNoteStyle}>
              If you did not attempt to sign in to the D smocks Admin Portal,
              please change your password immediately to keep your store secure.
            </Text>
          </Section>

          <Section style={footerStyle}>
            <Text style={footerTextStyle}>
              D smocks Heritage Atelier &middot; 14 Fourth Circular Road,
              Cantonments, Accra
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
  fontSize: "26px",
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

const otpBoxStyle = {
  backgroundColor: "#f4f7fc",
  border: "1px solid #d5e2f5",
  borderRadius: "4px",
  margin: "0 0 22px",
  padding: "20px 16px",
  textAlign: "center" as const,
};

const otpLabelStyle = {
  color: "#0656BE",
  fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
  fontSize: "10px",
  fontWeight: "600",
  letterSpacing: "0.12em",
  margin: "0 0 8px",
};

const otpCodeStyle = {
  color: "#141820",
  fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
  fontSize: "34px",
  fontWeight: "700",
  letterSpacing: "0.18em",
  lineHeight: "1.1",
  margin: "0",
};

const mutedNoteStyle = {
  color: "#4a5260",
  fontSize: "13px",
  lineHeight: "1.55",
  margin: "0",
};

const dividerStyle = {
  borderColor: "#eceff4",
  margin: "24px 0 18px",
};

const securityNoteStyle = {
  color: "#7c8594",
  fontSize: "12px",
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

export default AdminOtpEmailTemplate;
