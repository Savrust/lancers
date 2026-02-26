// Stub: use googleapis with OAuth2 or service account in production
export async function addCalendarEvent(params: {
  title: string;
  start: string;
  end: string;
  description?: string;
}): Promise<string | null> {
  const calendarId = process.env.GOOGLE_CALENDAR_ID;
  if (!calendarId) {
    console.log("[Calendar] No GOOGLE_CALENDAR_ID, skip event:", params.title);
    return null;
  }
  // const { google } = await import("googleapis");
  // const auth = new google.auth.GoogleAuth({ keyFile: "..." });
  // const calendar = google.calendar({ version: "v3", auth });
  // const res = await calendar.events.insert({ calendarId, requestBody: { ... } });
  console.log("[Calendar] Would add:", params.title, params.start, params.end);
  return "stub-event-id";
}

export async function addTentativeInquiryEvent(params: {
  summary: string;
  start: string;
  end: string;
  description?: string;
}): Promise<string | null> {
  console.log("[Calendar] 仮問い合わせ:", params.summary);
  return addCalendarEvent({
    title: `仮問い合わせ: ${params.summary}`,
    start: params.start,
    end: params.end,
    description: params.description,
  });
}
