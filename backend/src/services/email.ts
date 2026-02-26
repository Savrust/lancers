// Stub: replace with real SMTP/SendGrid/etc.
export async function sendEmail(
  to: string,
  subject: string,
  body: string,
  attachments?: string[]
): Promise<void> {
  console.log("[Email]", to, subject, attachments?.length ? `(${attachments.length} files)` : "");
  if (process.env.NODE_ENV !== "production") {
    console.log("Body:", body.slice(0, 200));
  }
}
