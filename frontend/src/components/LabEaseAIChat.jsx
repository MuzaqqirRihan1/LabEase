import { useEffect, useRef, useState } from "react";
import useAuth from "../hooks/useAuth";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const QUICK_PROMPTS = [
  "How do I book a laboratory?",
  "When will I receive a QR code?",
  "How does booking approval work?",
  "How can I find equipment?",
];

function getWelcomeMessage(role) {
  const roleName = role === "admin" ? "administrator" : role;
  return `Hello! I'm LabEase AI. I can help you use LabEase as a ${roleName}. Ask me about bookings, laboratories, equipment, QR check-in, notifications, or other system features.\n\nNote: I cannot view live availability or change bookings yet.`;
}

export default function LabEaseAIChat() {
  const { user, token, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");
  const messageListRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setIsOpen(false);
      setMessages([]);
      return;
    }

    setMessages((current) =>
      current.length
        ? current
        : [{ role: "assistant", content: getWelcomeMessage(user.role), isWelcome: true }],
    );
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (isOpen) {
      messageListRef.current?.scrollTo({
        top: messageListRef.current.scrollHeight,
        behavior: "smooth",
      });
      inputRef.current?.focus();
    }
  }, [messages, isOpen, isSending]);

  if (!isAuthenticated || !token || !user) return null;

  async function sendMessage(rawText) {
    const text = (rawText ?? input).trim();
    if (!text || isSending) return;

    const userMessage = { role: "user", content: text };
    const conversation = [
      ...messages.filter((message) => !message.isWelcome),
      userMessage,
    ].slice(-12);

    setMessages((current) => [...current, userMessage]);
    setInput("");
    setError("");
    setIsSending(true);

    try {
      const response = await fetch(`${API_BASE}/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messages: conversation.map(({ role, content }) => ({ role, content })),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "The AI assistant could not respond.");
      }

      setMessages((current) => [
        ...current,
        { role: "assistant", content: data.reply || "I couldn't prepare a response." },
      ]);
    } catch (requestError) {
      setError(requestError.message || "Unable to contact LabEase AI.");
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage();
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  }

  function startNewChat() {
    setError("");
    setMessages([{ role: "assistant", content: getWelcomeMessage(user.role), isWelcome: true }]);
  }

  return (
    <>
      {isOpen && (
        <section
          aria-label="LabEase AI chat"
          className="fixed bottom-24 right-4 z-[100] flex h-[min(680px,calc(100vh-8rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[#dce5e2] bg-white shadow-2xl sm:right-6"
        >
          <header className="flex items-center justify-between bg-[#0b766e] px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-xl" aria-hidden="true">
                🤖
              </div>
              <div>
                <h2 className="font-semibold">LabEase AI</h2>
                <p className="text-xs text-white/80">Your university lab assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={startNewChat}
                className="rounded-lg px-2 py-2 text-xs text-white/90 hover:bg-white/15"
                title="Start a new chat"
              >
                New chat
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg px-3 py-2 text-lg leading-none hover:bg-white/15"
                aria-label="Close AI assistant"
              >
                ×
              </button>
            </div>
          </header>

          <div ref={messageListRef} className="flex-1 space-y-4 overflow-y-auto bg-[#f7faf8] px-3 py-4 sm:px-4">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-3 text-sm leading-6 ${
                    message.role === "user"
                      ? "rounded-br-md bg-[#0b766e] text-white"
                      : "rounded-bl-md border border-[#e2eae6] bg-white text-[#263b39] shadow-sm"
                  }`}
                >
                  {message.content}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-md border border-[#e2eae6] bg-white px-4 py-3 text-sm text-[#647876] shadow-sm">
                  LabEase AI is thinking…
                </div>
              </div>
            )}

            {messages.length === 1 && !isSending && (
              <div className="space-y-2 pt-1">
                <p className="px-1 text-xs font-semibold uppercase tracking-wide text-[#78908b]">Try asking</p>
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="block w-full rounded-xl border border-[#dce8e2] bg-white px-3 py-2.5 text-left text-sm text-[#31524d] transition hover:border-[#0b766e] hover:bg-[#f0f8f4]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div role="alert" className="border-t border-red-100 bg-red-50 px-4 py-2 text-xs leading-5 text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="border-t border-[#e4ece8] bg-white p-3">
            <div className="flex items-end gap-2 rounded-2xl border border-[#dce5e2] bg-[#fbfdfc] p-2 focus-within:border-[#0b766e]">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                maxLength={1200}
                placeholder="Ask LabEase AI…"
                aria-label="Message LabEase AI"
                className="max-h-28 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-[#263b39] outline-none placeholder:text-[#91a29d]"
              />
              <button
                type="submit"
                disabled={!input.trim() || isSending}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0b766e] text-white transition hover:bg-[#095e58] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Send message"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m22 2-7 20-4-9-9-4Z" />
                  <path d="M22 2 11 13" />
                </svg>
              </button>
            </div>
            <p className="mt-2 text-center text-[10px] leading-4 text-[#879791]">
              AI can make mistakes. Live booking data and booking actions are not connected yet.
            </p>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="fixed bottom-5 right-4 z-[100] flex h-14 items-center gap-2 rounded-full bg-[#0b766e] px-5 text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-[#095e58] focus:outline-none focus:ring-4 focus:ring-[#0b766e]/25 sm:right-6"
        aria-label={isOpen ? "Close LabEase AI" : "Open LabEase AI"}
        aria-expanded={isOpen}
      >
        <span className="text-xl" aria-hidden="true">🤖</span>
        <span className="text-sm font-semibold">Ask LabEase AI</span>
      </button>
    </>
  );
}
