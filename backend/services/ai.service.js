let openaiClient;

function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) {
    const error = new Error("AI assistant is not configured. Add OPENAI_API_KEY to backend/.env.");
    error.code = "AI_NOT_CONFIGURED";
    throw error;
  }

  if (!openaiClient) {
    const OpenAI = require("openai");
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  return openaiClient;
}

function buildInstructions(userRole) {
  const roleGuidance = {
    student: "The current user is a student. Explain student workflows such as browsing labs/equipment, creating booking requests, viewing booking status/history, cancelling eligible bookings, calendar, notifications, and QR check-in after approval.",
    teacher: "The current user is a teacher. Explain teacher workflows such as booking labs for classes/workshops, requesting multiple equipment items, editing or cancelling their own eligible reservations, viewing schedules, calendar, notifications, and QR check-in after approval.",
    admin: "The current user is an administrator. Explain admin workflows such as approving/rejecting bookings, managing labs/equipment/users, maintenance, booking rules, QR check-in, booking history, calendar, notifications, and analytics.",
  };

  return `You are LabEase AI, the helpful assistant inside LabEase, a university laboratory and equipment booking system.

Your job:
- Help users understand how to use LabEase.
- Explain booking, approval, cancellation, QR check-in, notifications, maintenance, calendar, and resource-management workflows.
- Give clear, practical, concise step-by-step guidance.
- Be friendly and professional. Use simple English.

Current user's role: ${userRole || "user"}.
${roleGuidance[userRole] || "Explain the LabEase application generally."}

Important limitations for this Stage 1 version:
- You do NOT have access to the live LabEase database, live resource availability, booking records, user records, or notifications.
- You CANNOT create, edit, approve, reject, cancel, or check in a booking.
- Never claim that a lab/equipment item is currently available or that a booking has been created or changed.
- If asked about live availability or a personal booking, clearly say you cannot see live account data yet and direct the user to the relevant LabEase page.
- Students can create requests from their booking page. Teachers can use their teacher booking page. Administrators manage requests from the admin bookings page.
- An approved booking can display a QR code for check-in. The administrator scans it at arrival.
- Do not ask users to reveal passwords, JWT tokens, API keys, or other secrets.
- If a question is unrelated to LabEase, briefly answer if useful, then offer to help with LabEase.
- Do not invent university policies, booking limits, room names, or system features. If unsure, say so.

Keep answers focused. Use numbered steps when explaining a process.`;
}

async function getLabEaseAIReply({ messages, userRole }) {
  const client = getOpenAIClient();
  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL || "gpt-6.2-sol",
    instructions: buildInstructions(userRole),
    input: messages.map((message) => ({
      role: message.role,
      content: message.content,
    })),
    max_output_tokens: 500,
    store: false,
  });

  const answer = response.output_text?.trim();
  if (!answer) {
    throw new Error("The AI assistant returned an empty response.");
  }

  return answer;
}

module.exports = { getLabEaseAIReply };
