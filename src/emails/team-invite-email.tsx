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

interface TeamInviteEmailTemplateProps {
  inviteeName: string;
  inviterName: string;
  role: string;
  acceptUrl: string;
}

export function TeamInviteEmailTemplate({
  inviteeName,
  inviterName,
  role,
  acceptUrl,
}: TeamInviteEmailTemplateProps) {
  return (
    <Html>
      <Head />
      <Preview>
        You&apos;ve been invited to join D smocks Admin as {role}
      </Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Text style={brandStyle}>D SMOCKS</Text>
          <Heading style={headingStyle}>
            You&apos;re invited to the D smocks team
          </Heading>
          <Text style={textStyle}>Hi {inviteeName || "there"},</Text>
          <Text style={textStyle}>
            <strong>{inviterName}</strong> has invited you to join the D smocks
            admin workspace with the role of <strong>{role}</strong>.
          </Text>

          <Section style={buttonContainerStyle}>
            <Button href={acceptUrl} style={buttonStyle}>
              Accept Invitation
            </Button>
          </Section>

          <Text style={mutedStyle}>
            Or copy and paste this link into your browser: {acceptUrl}
          </Text>

          <Hr style={hrStyle} />
          <Text style={footerStyle}>
            If you weren&apos;t expecting this invitation, you can safely ignore
            this email.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const bodyStyle = {
  backgroundColor: "#f7f8fb",
  fontFamily: "'DM Sans', Arial, sans-serif",
  padding: "32px 16px",
};

const containerStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid #e6eaf0",
  borderRadius: "4px",
  margin: "0 auto",
  maxWidth: "520px",
  padding: "32px",
};

const brandStyle = {
  color: "#0656BE",
  fontSize: "12px",
  fontWeight: "700",
  letterSpacing: "0.14em",
  margin: "0 0 12px 0",
};

const headingStyle = {
  color: "#141820",
  fontSize: "22px",
  fontWeight: "600",
  lineHeight: "1.3",
  margin: "0 0 16px 0",
};

const textStyle = {
  color: "#3d4750",
  fontSize: "14px",
  lineHeight: "1.6",
  margin: "0 0 12px 0",
};

const buttonContainerStyle = {
  margin: "24px 0",
};

const buttonStyle = {
  backgroundColor: "#0656BE",
  borderRadius: "3px",
  color: "#ffffff",
  display: "inline-block",
  fontSize: "13px",
  fontWeight: "600",
  padding: "12px 24px",
  textDecoration: "none",
};

const mutedStyle = {
  color: "#6d7685",
  fontSize: "12px",
  lineHeight: "1.5",
  wordBreak: "break-all" as const,
};

const hrStyle = {
  borderColor: "#eceff4",
  margin: "24px 0 16px 0",
};

const footerStyle = {
  color: "#8c95a4",
  fontSize: "12px",
  margin: "0",
};
