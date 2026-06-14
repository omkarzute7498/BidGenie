
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Landing() {
  const navigate = useNavigate();

  const [timeLeft, setTimeLeft] = useState(12258);
  const [bids, setBids] = useState([]);
  const [highestBid, setHighestBid] = useState(10800);

  /* ---------------- TIMER ---------------- */
  useEffect(() => {
    const t = setInterval(() => {
      setTimeLeft(prev => prev > 0 ? prev - 1 : 0)
    }, 1000)
    return () => clearInterval(t)
  }, [])

  /* ----------- LIVE BIDS ON RAISED HANDS ---------- */
  useEffect(() => {
    const paddles = [
      { x: 14, y: 68, id: 21 },
      { x: 27, y: 61, id: 27 },
      { x: 49, y: 76, id: 37 },
      { x: 71, y: 62, id: 42 },
      { x: 82, y: 66, id: 13 },
      { x: 91, y: 68, id: 18 }
    ]

    const labels = [
      "New Bid!",
      "Leading",
      "Outbid!",
      "AutoBid"
    ]

    const interval = setInterval(() => {
      setBids(prev => {
        const nextAmount = highestBid + 100 * (Math.floor(Math.random() * 3) + 1)
        setHighestBid(nextAmount)

        const coord = paddles[Math.floor(Math.random() * paddles.length)]

        const newBid = {
          amount: nextAmount,
          label: labels[Math.floor(Math.random() * labels.length)],
          ...coord,
          id: Date.now() + Math.random()
        }

        return [...prev.slice(-4), newBid]
      })
    }, 2200)

    return () => clearInterval(interval)
  }, [highestBid])

  const format = (s) => ({
    h: String(Math.floor(s / 3600)).padStart(2, "0"),
    m: String(Math.floor((s % 3600) / 60)).padStart(2, "0"),
    s: String(s % 60).padStart(2, "0")
  })

  const t = format(timeLeft)

  return (
    <div className="bg-[#090112] text-white overflow-x-hidden">

      {/* ================= HERO ONLY ================= */}
      <section className="relative h-screen overflow-hidden isolate">

        {/* image confined only to hero */}
        <div className="absolute inset-0">
          <img
            src="/bg-auction.jpg"
            alt="auction"
            className="w-full h-full object-cover object-center"
          />

          {/* left readability gradient */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#090112] via-[#090112cc] to-transparent" />

          {/* fade image before next section */}
          <div className="absolute bottom-0 left-0 w-full h-48 bg-gradient-to-b from-transparent to-[#0a0314]" />

          {/* subtle purple overlay */}
          <div className="absolute inset-0 bg-violet-900/15" />
        </div>

        {/* NAV */}
        <nav className="absolute top-0 z-50 w-full px-6 md:px-16 py-6 flex justify-between items-center">
          <div className="text-2xl font-bold">BidGenie</div>
          <div className="flex gap-4">
            <button onClick={() => navigate("/login")} className="border border-white/20 px-6 py-2 rounded-xl transition-all hover:bg-white/5">Log In</button>
            <button onClick={() => navigate("/register")} className="bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-2 rounded-xl transition-all hover:opacity-90">Sign Up</button>
          </div>
        </nav>

        {/* HERO CONTENT */}
        <div className="relative z-20 h-full max-w-7xl mx-auto px-6 md:px-16 flex items-center">

          <div className="grid lg:grid-cols-2 items-center gap-12 w-full">

            {/* LEFT */}
            <div>
              <div className="inline-flex gap-4 mb-6 items-center">
                <div className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm">
                  ● LIVE AUCTION
                </div>
                <div className="text-sm text-slate-400">243 watching</div>
              </div>

              <h1 className="text-5xl md:text-7xl font-bold leading-tight mb-6">
                Bid Smarter.<br />
                <span className="bg-gradient-to-r from-violet-300 to-fuchsia-500 bg-clip-text text-transparent">
                  Win Bigger.
                </span>
              </h1>

              <p className="text-slate-300 text-lg max-w-xl mb-10">
                Real-time bidding, AI powered AutoBid and powerful insights to help you win every auction.
              </p>

              <button onClick={() => navigate("/login")} className="px-8 py-4 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 shadow-xl transition-all hover:-translate-y-1 hover:shadow-fuchsia-500/25">
                Start Bidding →
              </button>

              <div className="flex gap-10 mt-14 text-sm flex-wrap">
                <div>
                  <div className="text-2xl font-bold">10K+</div>
                  Auctions Live
                </div>
                <div>
                  <div className="text-2xl font-bold">25K+</div>
                  Active Bidders
                </div>
                <div>
                  <div className="text-2xl font-bold">95%</div>
                  Win Accuracy
                </div>
              </div>
            </div>

            {/* RIGHT SIDE FLOATING CARDS */}
            <div className="hidden lg:block relative h-[600px]">

              <div className="absolute right-10 top-10 bg-[#0c0415]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-2xl">
                <div className="text-xs uppercase text-slate-400 mb-4 text-center">
                  Auction Ends In
                </div>
                <div className="text-4xl font-mono flex gap-3">
                  <span>{t.h}</span>
                  <span>:</span>
                  <span>{t.m}</span>
                  <span>:</span>
                  <span>{t.s}</span>
                </div>
              </div>

              <div className="absolute right-10 top-64 bg-[#0c0415]/80 backdrop-blur-xl rounded-3xl p-6 w-72 border border-white/10 shadow-2xl">
                <h3 className="text-2xl font-bold mb-2">Starry Peaks</h3>
                <p className="text-slate-400">Acrylic on Canvas</p>
                <p className="mb-5 text-slate-500">24 × 36 in</p>
                <button className="px-4 py-2 rounded-xl bg-white/5 border border-white/10">
                  View Details
                </button>
              </div>

            </div>

          </div>
        </div>

        {/* Speech bubble near auctioneer */}
        <div className="hidden lg:block absolute top-[28%] left-[61%] z-30 bg-[#12061f]/90 rounded-2xl p-4 border border-white/10 shadow-xl">
          <p>Going once...</p>
          <p>Going twice...</p>
          <p className="text-fuchsia-400 font-bold text-xl">Sold!</p>
        </div>


        {/* LIVE BID POPUPS ANCHORED TO HANDS */}
        {bids.map(b => (
          <div
            key={b.id}
            className="absolute z-30 bidFloat"
            style={{ left: `${b.x}%`, top: `${b.y}%` }}
          >
            <div className="relative -translate-x-1/2 -translate-y-full">

              <div className="bg-[#12061f]/95 backdrop-blur-xl border border-fuchsia-500/40 rounded-2xl px-4 py-3 shadow-[0_0_30px_rgba(168,85,247,.35)]">
                <div className="font-bold text-lg">
                  ₹{b.amount.toLocaleString()}
                </div>
                <div className="text-fuchsia-400 text-xs font-semibold">
                  {b.label}
                </div>

                <div className="absolute left-1/2 -bottom-2 w-4 h-4 bg-[#12061f] rotate-45 -translate-x-1/2" />
              </div>

            </div>
          </div>
        ))}

      </section>


      {/* ===== REST OF SITE SIMPLE PURPLE BACKGROUND ONLY ===== */}
      <section className="bg-[#0a0314] py-32 px-6 md:px-16">

        <div className="max-w-7xl mx-auto">

          <h2 className="text-4xl font-bold mb-16">
            Smarter Than The Market
          </h2>

          <div className="grid md:grid-cols-3 gap-8 mb-32">
            <div className="bg-[#12061f] border border-white/10 p-10 rounded-3xl">
              <h3 className="text-2xl font-bold mb-4">Predictive Bidding</h3>
              <p className="text-slate-400">
                AI estimates realistic bid ceilings.
              </p>
            </div>

            <div className="bg-[#12061f] border border-white/10 p-10 rounded-3xl">
              <h3 className="text-2xl font-bold mb-4">Fraud Protection</h3>
              <p className="text-slate-400">
                Shill detection protects every auction.
              </p>
            </div>

            <div className="bg-[#12061f] border border-white/10 p-10 rounded-3xl">
              <h3 className="text-2xl font-bold mb-4">Millisecond Broadcasts</h3>
              <p className="text-slate-400">
                Real-time WebSocket bidding.
              </p>
            </div>
          </div>

        </div>

      </section>


      {/* ===== FEATURED AUCTIONS ===== */}
      <section className="bg-[#0a0314] py-28 px-6 md:px-16">
        <div className="max-w-7xl mx-auto">
          <p className="text-sm font-medium uppercase tracking-widest text-violet-400 mb-3">Browse Categories</p>
          <h2 className="text-4xl md:text-5xl font-bold mb-14">Featured Auctions</h2>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { name: "MacBook Pro M4", cat: "Electronics", price: "₹1,42,000", bids: 127, img: "💻" },
              { name: "Samsung Refrigerator", cat: "Home Appliances", price: "₹58,500", bids: 89, img: "🧊" },
              { name: "Ergonomic Office Chair", cat: "Furniture", price: "₹24,000", bids: 64, img: "🪑" },
              { name: "Fender Electric Guitar", cat: "Musical Instruments", price: "₹72,000", bids: 103, img: "🎸" },
              { name: "Dolby Home Theater", cat: "Entertainment Systems", price: "₹1,85,000", bids: 156, img: "🎬" },
              { name: "Bosch Power Tools Kit", cat: "Accessories & Tools", price: "₹18,500", bids: 47, img: "🔧" },
            ].map((item, i) => (
              <div key={i} className="group bg-[#12061f] border border-white/10 rounded-3xl p-6 transition-all duration-300 hover:-translate-y-2 hover:border-violet-500/30 hover:shadow-xl hover:shadow-violet-500/10">
                <div className="h-36 flex items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/10 to-fuchsia-500/5 text-6xl mb-5">{item.img}</div>
                <h3 className="text-lg font-semibold mb-1">{item.name}</h3>
                <p className="text-xs text-slate-500 mb-4">{item.cat} · {item.bids} bids</p>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-violet-300">{item.price}</span>
                  <button onClick={() => navigate("/register")} className="rounded-xl bg-violet-500/15 px-4 py-2 text-xs font-semibold text-violet-300 transition-all hover:bg-violet-500/25">Bid Now</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* ===== HOW AUTOBID WORKS ===== */}
      <section className="bg-[#090112] py-28 px-6 md:px-16">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-sm font-medium uppercase tracking-widest text-fuchsia-400 mb-3">Simple & Powerful</p>
            <h2 className="text-4xl md:text-5xl font-bold">How AutoBid Works</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: "01", title: "Set Your Budget", desc: "Define your maximum amount. AutoBid will never exceed your limit.", icon: "🎯" },
              { step: "02", title: "AI Takes Over", desc: "Our ML engine places optimal bids at the right moment with confidence gating.", icon: "🤖" },
              { step: "03", title: "Win & Celebrate", desc: "Get notified when you win. Outbid? You get an instant refund to your wallet.", icon: "🏆" },
            ].map((s, i) => (
              <div key={i} className="relative text-center bg-[#12061f] border border-white/10 rounded-3xl p-8 transition-all duration-300 hover:border-violet-500/30 hover:shadow-[0_0_40px_rgba(139,92,246,0.25)]">
                <div className="mx-auto mb-5 h-16 w-16 flex items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/15 to-fuchsia-500/10 text-3xl">{s.icon}</div>
                <div className="text-xs font-bold tracking-widest text-violet-500/50 mb-2">{s.step}</div>
                <h3 className="text-xl font-semibold mb-3">{s.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{s.desc}</p>
                {i < 2 && <div className="hidden md:block absolute -right-5 top-1/2 -translate-y-1/2 text-xl text-slate-700">→</div>}
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* ===== AI INTELLIGENCE ===== */}
      <section className="bg-[#0a0314] py-28 px-6 md:px-16">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-sm font-medium uppercase tracking-widest text-violet-400 mb-3">AI-Powered Intelligence</p>
            <h2 className="text-4xl md:text-5xl font-bold">Smarter Bidding with AI</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: "🧠", title: "Price Prediction", desc: "ML models predict final auction prices using real-time market signals and historical patterns.", color: "violet" },
              { icon: "🛡️", title: "Fraud Detection", desc: "Every bid is scanned by our fraud classifier. Suspicious activity is flagged and blocked instantly.", color: "emerald" },
              { icon: "⚡", title: "Real-Time Updates", desc: "WebSocket-powered live feeds deliver bid updates in milliseconds. Zero refresh, zero delay.", color: "amber" },
              { icon: "🤖", title: "AutoBid Engine", desc: "Set a budget and let AI bid strategically for you with confidence-gated increments.", color: "fuchsia" },
              { icon: "📊", title: "Market Intelligence", desc: "Projected prices, winning probability, and market gap analysis — your bidding command center.", color: "indigo" },
              { icon: "💰", title: "Escrow Wallet", desc: "Atomic wallet transactions with instant refunds when outbid. Your funds are always protected.", color: "pink" },
            ].map((f, i) => (
              <div key={i} className="bg-[#12061f] border border-white/10 rounded-3xl p-8 transition-all duration-300 hover:-translate-y-1 hover:border-white/20 hover:shadow-xl hover:shadow-violet-500/5">
                <div className="text-3xl mb-4">{f.icon}</div>
                <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* ===== CTA ===== */}
      <section className="bg-[#090112] py-28 px-6 md:px-16">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            Ready to bid with{" "}
            <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">intelligence?</span>
          </h2>
          <p className="text-slate-400 text-lg mb-10 max-w-xl mx-auto">
            Join thousands of smart bidders on BidGenie. Start winning auctions today.
          </p>
          <button onClick={() => navigate("/register")} className="px-10 py-4 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-lg font-semibold shadow-xl shadow-violet-600/25 transition-all hover:-translate-y-1 hover:shadow-2xl hover:shadow-fuchsia-500/30">
            Get Started Free
          </button>
        </div>
      </section>


      {/* ===== FOOTER ===== */}
      <footer className="bg-[#060010] border-t border-white/5 py-8 px-6 md:px-16">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <span></span>
          <div className="flex gap-6">
            <button onClick={() => navigate("/login")} className="transition hover:text-slate-400">Login</button>
            <button onClick={() => navigate("/register")} className="transition hover:text-slate-400">Register</button>
          </div>
        </div>
      </footer>

      <style>{`
@keyframes bidFloat{
0%{
opacity:0;
transform:translateY(20px) scale(.85);
}
20%{opacity:1}
80%{opacity:1}
100%{
opacity:0;
transform:translateY(-35px) scale(1);
}
}

.bidFloat{
animation:bidFloat 2.2s ease-out forwards;
}

@media(max-width:1024px){
.bidFloat{
display:none;
}
}

@media(max-width:768px){
h1{
font-size:3rem;
}
section{
height:100svh;
}
}
`}</style>

    </div>
  )
}