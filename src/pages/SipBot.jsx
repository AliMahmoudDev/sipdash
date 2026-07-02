import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Send, Mic, RotateCcw, Zap, ShoppingCart } from "lucide-react";
import { base44 } from "@/api/base44Client";

const QUICK_PROMPTS = [
  { text: "What's good for a party of 10?", emoji: "🎉" },
  { text: "Best red wine under $30?", emoji: "🍷" },
  { text: "Show me today's deals", emoji: "⚡" },
  { text: "What's trending right now?", emoji: "🔥" },
  { text: "I need a gift bottle", emoji: "🎁" },
  { text: "Recommend a strong whiskey", emoji: "🥃" },
];

const FALLBACK_RESPONSES = [
  { keywords: ["party", "guests", "people"], response: (msg) => {
    const n = msg.match(/\d+/)?.[0] || "10";
    return `🎉 **Party Pack for ${n} people:**\n\n• **Beer:** 2-3 cases (${Math.ceil(n*2.5)} cans)\n• **Wine:** ${Math.ceil(n/3)} bottles (red + white)\n• **Spirits:** 1-2 handles of vodka/whiskey\n• **Mixers:** Sodas, juice, tonic\n• **Ice:** 2-3 bags\n\nEstimated budget: $${Math.round(n * 12)}-$${Math.round(n * 18)}\n\n👉 Try our **Party Planner** for a full breakdown!`;
  }},
  { keywords: ["red wine", "wine under", "wine for"], response: () =>
    `🍷 **Top Red Wines on SipDash:**\n\n1. **Meiomi Pinot Noir** - $18.99 ⭐ 4.9\n2. **Apothic Red Blend** - $12.99 ⭐ 4.7\n3. **Caymus Cabernet** - $79.99 ⭐ 5.0\n4. **Josh Cellars Cab** - $14.99 ⭐ 4.8\n\nAll available for delivery in 30-45 min! 🚗`
  },
  { keywords: ["whiskey", "bourbon", "scotch"], response: () =>
    `🥃 **Top Whiskey Picks:**\n\n1. **Maker's Mark** - $28.99 - Smooth, sweet, perfect neat\n2. **Bulleit Bourbon** - $32.99 - Spicy rye finish\n3. **Glenfiddich 12yr** - $49.99 - Classic single malt\n4. **Jack Daniel's** - $24.99 - The crowd pleaser\n\nWant me to add one to your cart? 🛒`
  },
  { keywords: ["deal", "sale", "discount", "cheap"], response: () =>
    `⚡ **Today's Flash Deals:**\n\n🔴 **Corona 12-Pack** - Was $18 → **$13.99** (22% off)\n🔴 **Barefoot Pinot Grigio** - Was $9 → **$6.99** (22% off)\n🔴 **Tito's Vodka 1L** - Was $35 → **$27.99** (20% off)\n\nHurry — deals expire in a few hours! ⏰`
  },
  { keywords: ["gift", "present", "birthday"], response: () =>
    `🎁 **Gift Ideas on SipDash:**\n\n🥇 **Premium:** Moët & Chandon Champagne - $49.99\n🥈 **Mid-range:** Johnnie Walker Black - $38.99\n🥉 **Budget:** Veuve Clicquot Split - $24.99\n\nAll come in premium packaging — perfect for gifting! Want me to help find the right one? Tell me their taste preferences 🎯`
  },
  { keywords: ["trending", "popular", "best seller", "top"], response: () =>
    `🔥 **Trending Right Now:**\n\n1. 🍺 **Modelo Especial** - #1 ordered this week\n2. 🥃 **Tito's Vodka** - Most added to carts\n3. 🍷 **Whispering Angel Rosé** - Most reviewed\n4. 🍾 **Moët Champagne** - Most gifted\n5. 🍺 **White Claw Variety** - Fastest growing\n\n📈 Orders are up 40% this weekend!`
  },
];

function getBotResponse(msg) {
  const lower = msg.toLowerCase();
  for (const r of FALLBACK_RESPONSES) {
    if (r.keywords.some(k => lower.includes(k))) {
      return typeof r.response === "function" ? r.response(msg) : r.response;
    }
  }
  return `I'd love to help you find the perfect drink! 🥂\n\nTry asking me:\n• "Best wine for seafood?"\n• "What beer goes with pizza?"\n• "Show me deals under $20"\n• "Party drinks for 15 people"\n\nOr browse our stores to find exactly what you need! 🛒`;
}

function MarkdownText({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**")
          ? <strong key={i}>{part.slice(2, -2)}</strong>
          : part.split("\n").map((line, j) => (
            <span key={`${i}-${j}`}>{j > 0 && <br />}{line}</span>
          ))
      )}
    </span>
  );
}

export default function SipBot() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hey! I'm **SipBot** 🤖 — your personal AI drinks assistant.\n\nI can help you find the perfect drink, score deals, plan parties, and navigate SipDash like a pro.\n\nWhat are you in the mood for? 🥂",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text) => {
    const userMsg = text || input.trim();
    if (!userMsg) return;
    setInput("");
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const updatedMessages = [...messages, { role: "user", content: userMsg, time }];
    setMessages(updatedMessages);
    setLoading(true);

    // Build conversation history for the API (user/assistant turns only)
    const history = updatedMessages
      .filter(m => m.role === "user" || m.role === "assistant")
      .map(m => ({ role: m.role, content: m.content }));

    try {
      const response = await base44.functions.fetch("/sipAgent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history, mode: "chat" }),
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      if (!response.body) throw new Error("No response body");

      const replyTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

      // Add empty assistant placeholder, then stream content into it
      setMessages(prev => [...prev, { role: "assistant", content: "", time: replyTime }]);
      setLoading(false);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let content = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        content += decoder.decode(value, { stream: true });
        setMessages(prev => {
          const msgs = [...prev];
          msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content };
          return msgs;
        });
      }
    } catch (err) {
      console.error("SipBot API error:", err);
      // Fallback to rule-based responses if API is unavailable
      const reply = getBotResponse(userMsg);
      setMessages(prev => [...prev, {
        role: "assistant",
        content: reply,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      }]);
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([{
      role: "assistant",
      content: "Chat cleared! 🗑️ What can I help you find?",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }]);
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-4 pt-10 pb-4 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-white/70 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-xl">🤖</div>
        <div className="flex-1">
          <p className="font-bold text-lg">SipBot</p>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
            <span className="text-xs text-indigo-200">AI Drinks Assistant · Always online</span>
          </div>
        </div>
        <button onClick={clearChat} className="text-white/60 hover:text-white">
          <RotateCcw className="w-4 h-4" />
        </button>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} gap-2`}>
            {msg.role === "assistant" && (
              <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-sm flex-shrink-0 mt-1">🤖</div>
            )}
            <div className={`max-w-[80%] ${msg.role === "user" ? "bg-amber-600 text-white rounded-2xl rounded-tr-sm" : "bg-white text-gray-900 rounded-2xl rounded-tl-sm shadow-sm border border-gray-100"} px-4 py-3`}>
              <p className="text-sm leading-relaxed">
                <MarkdownText text={msg.content} />
              </p>
              <p className={`text-xs mt-1 ${msg.role === "user" ? "text-amber-200" : "text-gray-400"}`}>{msg.time}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-sm">🤖</div>
            <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm border border-gray-100">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Prompts */}
      {messages.length <= 2 && (
        <div className="px-4 pb-2">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {QUICK_PROMPTS.map(p => (
              <button key={p.text} onClick={() => sendMessage(p.text)}
                className="flex-shrink-0 flex items-center gap-1.5 bg-white border border-gray-200 rounded-full px-3 py-2 text-xs font-medium text-gray-700 hover:border-indigo-300 hover:bg-indigo-50 transition-colors"
              >
                <span>{p.emoji}</span> {p.text}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="bg-white border-t border-gray-100 px-4 py-3 safe-area-bottom">
        <div className="flex gap-2 items-end">
          <div className="flex-1 bg-gray-50 rounded-2xl border border-gray-200 px-4 py-3 flex items-center gap-2">
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendMessage())}
              placeholder="Ask SipBot anything..."
              className="flex-1 bg-transparent outline-none text-sm text-gray-900 placeholder-gray-400"
            />
          </div>
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="w-11 h-11 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center text-white disabled:opacity-40 shadow-md hover:scale-105 transition-transform"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-gray-400 text-center mt-2">SipBot uses AI · Drink recommendations are not medical advice</p>
      </div>
    </div>
  );
}
