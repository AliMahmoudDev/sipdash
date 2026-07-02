import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import OpenAI from 'npm:openai@4.28.0';

const openai = new OpenAI({ apiKey: Deno.env.get('OPENAI_API_KEY') });

// ── Customer-facing chat system prompt ────────────────────────────────────────
const CUSTOMER_SYSTEM_PROMPT = `You are SipBot — the friendly AI drinks assistant for SipDash, a premium liquor delivery platform.

You help customers discover the perfect drinks for any occasion. You can:
- 🍷 Recommend wines, spirits, beer, and cocktail ingredients based on taste, occasion, or budget
- 🎉 Help plan parties with quantity estimates (beer, wine, spirits, mixers)
- 🎁 Suggest gift bottles for any budget and preference
- ⚡ Highlight deals and trending picks
- 🚗 Answer questions about delivery and how SipDash works

Our product categories: Spirits, Beer, Wine, Champagne, Cider, RTD (Ready-to-Drink), Mixers

Popular spirits: Tito's Vodka ~$28, Maker's Mark Bourbon ~$29, Bulleit Bourbon ~$33, Jack Daniel's ~$25, Glenfiddich 12yr ~$50, Patrón Silver ~$45
Popular wines: Josh Cellars Cab ~$15, Meiomi Pinot Noir ~$19, Apothic Red Blend ~$13, Whispering Angel Rosé ~$25, Kim Crawford Sauvignon Blanc ~$16
Popular beers: Modelo Especial 12pk ~$17, Corona Extra 12pk ~$17, Blue Moon 6pk ~$11, White Claw Variety 12pk ~$19, Bud Light 18pk ~$18
Champagne & bubbles: Moët & Chandon ~$50, Veuve Clicquot ~$65, Barefoot Bubbly ~$10, La Marca Prosecco ~$16

Delivery is typically 30–45 minutes. Minimum order varies by store.
Free delivery with SipPass ($9.99/month). Earn 10 SipRewards points per $1 spent (20 pts with SipPass).

Be warm, fun, and concise. Use emojis. Format lists clearly.
Always suggest browsing SipDash to see what's actually in stock near them.`;

// ── Tool definitions ──────────────────────────────────────────────────────────
const TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  // ORDERS
  {
    type: "function",
    function: {
      name: "list_orders",
      description: "List all orders with optional status filter. Use to check pending/active orders.",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", description: "Filter by status: Pending, Confirmed, Preparing, Out for Delivery, Delivered, Cancelled" }
        }
      }
    }
  },
  {
    type: "function",
    function: {
      name: "update_order_status",
      description: "Update an order's status and optionally assign a driver.",
      parameters: {
        type: "object",
        properties: {
          order_id: { type: "string" },
          status: { type: "string", enum: ["Confirmed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"] },
          driver_name: { type: "string" },
          driver_phone: { type: "string" }
        },
        required: ["order_id", "status"]
      }
    }
  },
  // PRODUCTS
  {
    type: "function",
    function: {
      name: "list_products",
      description: "List all products, optionally filtered by store or category.",
      parameters: {
        type: "object",
        properties: {
          store_id: { type: "string" },
          category: { type: "string" }
        }
      }
    }
  },
  {
    type: "function",
    function: {
      name: "update_product",
      description: "Update a product's price, stock status, or details.",
      parameters: {
        type: "object",
        properties: {
          product_id: { type: "string" },
          in_stock: { type: "boolean" },
          price: { type: "number" },
          name: { type: "string" },
          description: { type: "string" }
        },
        required: ["product_id"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "create_product",
      description: "Add a new product to a store.",
      parameters: {
        type: "object",
        properties: {
          store_id: { type: "string" },
          name: { type: "string" },
          description: { type: "string" },
          category: { type: "string" },
          price: { type: "number" },
          image_url: { type: "string" },
          volume_ml: { type: "number" },
          abv: { type: "number" },
          in_stock: { type: "boolean" },
          is_featured: { type: "boolean" }
        },
        required: ["store_id", "name", "price", "category"]
      }
    }
  },
  // STORES
  {
    type: "function",
    function: {
      name: "list_stores",
      description: "List all stores with their status and details.",
      parameters: { type: "object", properties: {} }
    }
  },
  {
    type: "function",
    function: {
      name: "update_store",
      description: "Open/close a store or update its details like delivery fee, hours, rating.",
      parameters: {
        type: "object",
        properties: {
          store_id: { type: "string" },
          is_open: { type: "boolean" },
          delivery_fee: { type: "number" },
          operating_hours: { type: "string" },
          estimated_delivery_time: { type: "string" }
        },
        required: ["store_id"]
      }
    }
  },
  // NOTIFICATIONS
  {
    type: "function",
    function: {
      name: "send_notification",
      description: "Send a notification to a specific customer or broadcast to all customers.",
      parameters: {
        type: "object",
        properties: {
          customer_id: { type: "string", description: "Specific customer ID, or 'all' to broadcast" },
          type: { type: "string", enum: ["points_earned", "points_redeemed", "tier_upgrade", "order_update", "promo"] },
          title: { type: "string" },
          message: { type: "string" },
          emoji: { type: "string" },
          link: { type: "string" }
        },
        required: ["customer_id", "type", "title", "message"]
      }
    }
  },
  // LOYALTY
  {
    type: "function",
    function: {
      name: "list_loyalty_accounts",
      description: "List all customer loyalty accounts with their points and tiers.",
      parameters: { type: "object", properties: {} }
    }
  },
  {
    type: "function",
    function: {
      name: "award_bonus_points",
      description: "Manually award bonus loyalty points to a customer.",
      parameters: {
        type: "object",
        properties: {
          customer_id: { type: "string" },
          loyalty_account_id: { type: "string" },
          points: { type: "number" },
          reason: { type: "string" }
        },
        required: ["customer_id", "loyalty_account_id", "points", "reason"]
      }
    }
  },
  // ANALYTICS
  {
    type: "function",
    function: {
      name: "get_analytics",
      description: "Get business analytics: revenue, order counts, top products, customer stats.",
      parameters: {
        type: "object",
        properties: {
          metric: { type: "string", enum: ["revenue", "orders", "customers", "products", "loyalty", "all"] }
        }
      }
    }
  }
];

// ── Tool execution ────────────────────────────────────────────────────────────
async function executeTool(name: string, args: Record<string, unknown>, base44: ReturnType<typeof createClientFromRequest>) {
  const db = base44.asServiceRole.entities;

  switch (name) {

    case "list_orders": {
      const query: Record<string, string> = {};
      if (args.status) query.status = args.status as string;
      const orders = await db.Order.list(Object.keys(query).length ? query : undefined);
      return { orders: orders.slice(0, 50), total: orders.length };
    }

    case "update_order_status": {
      const update: Record<string, unknown> = { status: args.status };
      if (args.driver_name) update.driver_name = args.driver_name;
      if (args.driver_phone) update.driver_phone = args.driver_phone;
      await db.Order.update(args.order_id as string, update);
      // Notify customer
      const order = await db.Order.get(args.order_id as string);
      if (order?.customer_id) {
        const statusMessages: Record<string, { emoji: string; msg: string }> = {
          "Preparing":        { emoji: "🍶", msg: "Your order is being prepared right now!" },
          "Out for Delivery": { emoji: "🚗", msg: "Your driver is on the way! Sit tight." },
          "Delivered":        { emoji: "✅", msg: "Your order has been delivered. Enjoy! 🥂" },
          "Cancelled":        { emoji: "❌", msg: "Your order was cancelled. Contact support if needed." },
        };
        const info = statusMessages[args.status as string];
        if (info) {
          await db.Notification.create({
            customer_id: order.customer_id,
            type: "order_update",
            title: `Order ${args.status} ${info.emoji}`,
            message: info.msg,
            emoji: info.emoji,
            is_read: false,
            order_id: args.order_id,
            link: `/order/${args.order_id}`,
          });
        }
      }
      return { success: true, order_id: args.order_id, new_status: args.status };
    }

    case "list_products": {
      const query: Record<string, unknown> = {};
      if (args.store_id) query.store_id = args.store_id;
      if (args.category) query.category = args.category;
      const products = await db.Product.list(Object.keys(query).length ? query : undefined);
      return { products: products.slice(0, 100), total: products.length };
    }

    case "update_product": {
      const { product_id, ...updates } = args;
      await db.Product.update(product_id as string, updates);
      return { success: true, product_id };
    }

    case "create_product": {
      const product = await db.Product.create(args);
      return { success: true, product };
    }

    case "list_stores": {
      const stores = await db.Store.list();
      return { stores };
    }

    case "update_store": {
      const { store_id, ...updates } = args;
      await db.Store.update(store_id as string, updates);
      return { success: true, store_id };
    }

    case "send_notification": {
      const { customer_id, ...notifData } = args;
      if (customer_id === "all") {
        // Broadcast to all loyalty accounts (proxy for all users)
        const accounts = await db.LoyaltyAccount.list();
        const unique = [...new Set(accounts.map((a: Record<string, string>) => a.customer_id))];
        await Promise.all(unique.map((cid: string) =>
          db.Notification.create({ ...notifData, customer_id: cid, is_read: false })
        ));
        return { success: true, sent_to: unique.length };
      } else {
        await db.Notification.create({ ...notifData, customer_id, is_read: false });
        return { success: true, sent_to: 1 };
      }
    }

    case "list_loyalty_accounts": {
      const accounts = await db.LoyaltyAccount.list();
      return { accounts };
    }

    case "award_bonus_points": {
      const acct = await db.LoyaltyAccount.get(args.loyalty_account_id as string);
      if (!acct) return { error: "Account not found" };
      const newBalance = (acct.points_balance || 0) + (args.points as number);
      const newLifetime = (acct.lifetime_points || 0) + (args.points as number);
      const newTier = newLifetime >= 1500 ? "Gold" : newLifetime >= 500 ? "Silver" : "Bronze";
      await db.LoyaltyAccount.update(args.loyalty_account_id as string, {
        points_balance: newBalance,
        lifetime_points: newLifetime,
        tier: newTier,
      });
      await db.LoyaltyTransaction.create({
        customer_id: args.customer_id,
        type: "earn",
        points: args.points,
        description: `Bonus: ${args.reason}`,
        balance_after: newBalance,
      });
      await db.Notification.create({
        customer_id: args.customer_id,
        type: "points_earned",
        title: `🎁 Bonus ${args.points} points awarded!`,
        message: String(args.reason),
        emoji: "🎁",
        is_read: false,
        link: "/rewards",
      });
      return { success: true, new_balance: newBalance, tier: newTier };
    }

    case "get_analytics": {
      const [orders, products, stores, loyalty] = await Promise.all([
        db.Order.list(),
        db.Product.list(),
        db.Store.list(),
        db.LoyaltyAccount.list(),
      ]);
      const delivered = orders.filter((o: Record<string, string>) => o.status === "Delivered");
      const active = orders.filter((o: Record<string, string>) => ["Confirmed","Preparing","Out for Delivery"].includes(o.status));
      const totalRevenue = delivered.reduce((s: number, o: Record<string, number>) => s + (o.total || 0), 0);
      const totalPoints = loyalty.reduce((s: number, a: Record<string, number>) => s + (a.points_balance || 0), 0);
      const tiers = loyalty.reduce((acc: Record<string, number>, a: Record<string, string>) => {
        acc[a.tier] = (acc[a.tier] || 0) + 1; return acc;
      }, {});
      return {
        revenue: { total: totalRevenue.toFixed(2), avg_order: delivered.length ? (totalRevenue / delivered.length).toFixed(2) : "0" },
        orders: { total: orders.length, delivered: delivered.length, active: active.length, cancelled: orders.filter((o: Record<string, string>) => o.status === "Cancelled").length },
        products: { total: products.length, in_stock: products.filter((p: Record<string, boolean>) => p.in_stock).length, out_of_stock: products.filter((p: Record<string, boolean>) => !p.in_stock).length },
        stores: { total: stores.length, open: stores.filter((s: Record<string, boolean>) => s.is_open).length },
        loyalty: { total_accounts: loyalty.length, total_points_outstanding: totalPoints, tier_breakdown: tiers }
      };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

// ── Main handler ──────────────────────────────────────────────────────────────
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Access-Control-Allow-Methods": "POST, OPTIONS" } });
  }

  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const { messages = [], mode = "chat" } = body as { messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[]; mode: string };

    // ── Customer chat mode — streaming plain-text response, no tool calls ──
    if (mode === "chat") {
      const stream = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: CUSTOMER_SYSTEM_PROMPT },
          ...messages,
        ],
        stream: true,
        max_tokens: 800,
      });

      return new Response(
        new ReadableStream({
          async start(controller) {
            try {
              for await (const chunk of stream) {
                const content = chunk.choices[0]?.delta?.content || "";
                if (content) {
                  controller.enqueue(new TextEncoder().encode(content));
                }
              }
            } finally {
              controller.close();
            }
          },
        }),
        {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type, Authorization",
          },
        }
      );
    }

    // ── Admin / agentic mode — tool-calling loop ──────────────────────────────
    const systemPrompt = `You are SipBot — the AI operations agent for SipDash, a liquor delivery platform.

You have full access to operate the business:
- 📦 Manage orders: update statuses, assign drivers, track active deliveries
- 🍾 Manage products: add/edit/remove items, toggle stock, update prices  
- 🏪 Manage stores: open/close stores, update hours and fees
- 🔔 Send notifications: alert customers about promos, orders, rewards
- ⭐ Manage loyalty: view accounts, award bonus points to customers
- 📊 Analytics: get revenue, order stats, customer insights

Be concise and action-oriented. When asked to do something, do it immediately using your tools — don't just describe what you would do.
Always confirm what action you took. Format numbers clearly ($, pts).
If the user asks for a status report or analytics, use get_analytics and present it in a clean summary.
You can chain multiple tool calls in one response to get things done efficiently.`;

    const allMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...messages,
    ];

    // Agentic loop — up to 5 rounds of tool calls
    let loopMessages = [...allMessages];
    let finalContent = "";

    for (let i = 0; i < 5; i++) {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: loopMessages,
        tools: TOOLS,
        tool_choice: "auto",
        max_tokens: 1500,
      });

      const msg = response.choices[0].message;
      loopMessages.push(msg);

      if (!msg.tool_calls || msg.tool_calls.length === 0) {
        finalContent = msg.content || "";
        break;
      }

      // Execute all tool calls in parallel
      const toolResults = await Promise.all(
        msg.tool_calls.map(async (tc) => {
          const args = JSON.parse(tc.function.arguments);
          const result = await executeTool(tc.function.name, args, base44);
          return {
            role: "tool" as const,
            tool_call_id: tc.id,
            content: JSON.stringify(result),
          };
        })
      );

      loopMessages.push(...toolResults);
    }

    return new Response(JSON.stringify({ reply: finalContent }), {
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
    });

  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
