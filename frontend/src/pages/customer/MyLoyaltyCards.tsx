
import { useEffect, useState } from "react";
import {
  Gift,
  Clock,
  CheckCircle2,
  CreditCard,
  CalendarDays,
  Check,
  GlassWater,
  CakeSlice,
  Coffee,
  Loader2,
  AlertCircle,
  QrCode,
  X,
} from "lucide-react";
import CustomerLayout from "../../pages/customer/CustomerLayout";
import { QRCodeImage } from "../../components/QRCodeImage";
import { OfferExpiryCountdown } from "../../components/OfferExpiryCountdown";
import { api, apiError } from "../../services/api";

interface LoyaltyCard {
  id: string;
  shopId: string;
  shopName: string;
  offerId: string;
  offerTitle: string;
  rewardType: string;
  rewardDescription: string;
  currentStamps: number;
  spendProgress: number;
  required: number;
  current: number;
  remaining: number;
  cycle: number;
  status: string;
  rewardAvailable: boolean;
  rewardId: string | null;
  expiryDate: string;
}

export function MyLoyaltyCards() {
  const [cards, setCards] = useState<LoyaltyCard[]>([]);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCard, setSelectedCard] = useState<LoyaltyCard | null>(null);
  const [qrToken, setQrToken] = useState("");
  const [qrAccessCode, setQrAccessCode] = useState("");
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState("");
  const [qrExpiresIn, setQrExpiresIn] = useState(0);

  useEffect(() => {
    if (!qrToken || qrExpiresIn <= 0) return;
    const timer = window.setInterval(() => {
      setQrExpiresIn((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [qrToken, qrExpiresIn > 0]);

  const showOfferQr = async (card: LoyaltyCard) => {
    setSelectedCard(card);
    setQrToken("");
    setQrAccessCode("");
    setQrError("");
    setQrLoading(true);
    try {
      const response = await api.post("/qr/generate", { offerId: card.offerId });
      setQrToken(response.data.data.token);
      setQrAccessCode(response.data.data.accessCode);
      setQrExpiresIn(response.data.data.expiresIn);
    } catch (err) {
      setQrError(apiError(err));
    } finally {
      setQrLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    async function fetchCards() {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/loyalty/my-cards");

        if (active) {
          setCards(response.data.data || []);
        }
      } catch (err) {
        if (active) {
          setError(apiError(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchCards();

    return () => {
      active = false;
    };
  }, []);

  const isCompleted = (card: LoyaltyCard) =>
    card.status === "completed" || card.current >= card.required;

  const filteredCards = cards.filter((card) => {
    if (filter === "Completed") return isCompleted(card);
    if (filter === "In Progress") return !isCompleted(card);
    return true;
  });

  const formatDate = (date: string) => {
    if (!date) return "No expiry date";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "No expiry date";

    return parsedDate.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getIcon = (card: LoyaltyCard) => {
    const text = `${card.shopName} ${card.offerTitle}`.toLowerCase();

    if (text.includes("juice") || text.includes("drink")) {
      return GlassWater;
    }

    if (text.includes("bakery") || text.includes("pastry") || text.includes("cake")) {
      return CakeSlice;
    }

    if (text.includes("coffee") || text.includes("cafe") || text.includes("café")) {
      return Coffee;
    }

    return Gift;
  };

  const getColors = (card: LoyaltyCard) => {
    const text = `${card.shopName} ${card.offerTitle}`.toLowerCase();

    if (text.includes("juice") || text.includes("drink")) {
      return {
        color: "from-pink-400 to-rose-500",
        stampColor: "bg-pink-500",
        progressColor: "bg-pink-500",
      };
    }

    if (text.includes("bakery") || text.includes("pastry") || text.includes("cake")) {
      return {
        color: "from-purple-400 to-violet-500",
        stampColor: "bg-purple-500",
        progressColor: "bg-purple-600",
      };
    }

    if (text.includes("coffee") || text.includes("cafe") || text.includes("café")) {
      return {
        color: "from-amber-400 to-orange-500",
        stampColor: "bg-orange-500",
        progressColor: "bg-orange-500",
      };
    }

    return {
      color: "from-fuchsia-400 to-purple-500",
      stampColor: "bg-fuchsia-500",
      progressColor: "bg-purple-500",
    };
  };

  return (
    <CustomerLayout>
      <div className="min-h-screen bg-[#fff8fd] p-5 sm:p-8">
        <div className="mx-auto max-w-[1400px]">
          <p className="text-sm font-bold uppercase tracking-widest text-[#a044b0]">
            Your Collection
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#32183f]">
            My Loyalty Cards
          </h1>

          <p className="mt-2 text-sm text-[#897b8e]">
            Keep track of your stamps and rewards from every shop.
          </p>

          {/* STATISTICS */}
          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Total Cards",
                value: cards.length,
                icon: CreditCard,
              },
              {
                label: "In Progress",
                value: cards.filter((card) => !isCompleted(card)).length,
                icon: Clock,
              },
              {
                label: "Completed",
                value: cards.filter(isCompleted).length,
                icon: CheckCircle2,
              },
            ].map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="flex items-center justify-between rounded-2xl border border-[#f1e1f2] bg-white p-5"
                >
                  <div>
                    <p className="text-sm text-[#897b8e]">{stat.label}</p>
                    <p className="mt-2 text-3xl font-bold text-[#32183f]">
                      {loading ? "—" : stat.value}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#f8eafa] p-3 text-[#963ca5]">
                    <Icon size={23} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* FILTERS */}
          <div className="mt-9 flex flex-wrap gap-2">
            {["All", "In Progress", "Completed"].map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold ${
                  filter === item
                    ? "bg-gradient-to-r from-[#c04db5] to-[#9139b2] text-white"
                    : "border border-[#ead9ed] bg-white text-[#78677f]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {/* LOADING */}
          {loading && (
            <div className="mt-8 flex justify-center rounded-2xl bg-white p-12">
              <Loader2 className="animate-spin text-[#963ca5]" size={30} />
            </div>
          )}

          {/* ERROR */}
          {!loading && error && (
            <div className="mt-8 rounded-2xl border border-red-100 bg-white p-8 text-center">
              <AlertCircle className="mx-auto text-red-500" size={30} />
              <p className="mt-3 text-sm text-red-600">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 rounded-full bg-[#963ca5] px-5 py-2 text-sm font-semibold text-white"
              >
                Try again
              </button>
            </div>
          )}

          {/* LOYALTY CARDS */}
          {!loading && !error && (
            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredCards.map((card) => {
                const completed = isCompleted(card);
                const Icon = getIcon(card);
                const colors = getColors(card);

                const percentage =
                  card.required > 0
                    ? Math.min(
                        100,
                        Math.round((card.current / card.required) * 100)
                      )
                    : 0;

                const isSpendOffer = card.rewardType === "spend";

                return (
                  <div
                    key={card.id}
                    className="overflow-hidden rounded-2xl border border-[#f1e1f2] bg-white shadow-sm"
                  >
                    {/* CARD HEADER */}
                    <div
                      className={`relative overflow-hidden bg-gradient-to-r ${colors.color} p-5 text-white`}
                    >
                      <div className="pointer-events-none absolute -right-4 top-10 h-24 w-24 rounded-full bg-white/10" />
                      <div className="pointer-events-none absolute right-16 top-16 h-12 w-12 rounded-full bg-white/10" />

                      <div className="relative flex items-center justify-between">
                        <Icon size={32} strokeWidth={1.8} />

                        <span className="rounded-full bg-white/25 px-3 py-1 text-xs font-bold">
                          {completed ? "Completed" : "In Progress"}
                        </span>
                      </div>

                      <h2 className="relative mt-5 text-xl font-bold">
                        {card.shopName}
                      </h2>

                      <p className="relative mt-1 text-sm text-white/90">
                        {card.offerTitle}
                      </p>
                    </div>

                    {/* CARD BODY */}
                    <div className="p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#32183f]">
                          Your Progress
                        </span>

                        <span className="text-base font-bold text-[#963ca5]">
                          {card.current}/{card.required}
                          {isSpendOffer ? "" : ""}
                        </span>
                      </div>

                      {/* STAMP ICONS - STAMP OFFERS ONLY */}
                      {!isSpendOffer && (
                        <div className="mt-5 flex flex-wrap items-center gap-2">
                          {Array.from({
                            length: Math.min(Math.max(0, Math.ceil(card.required)), 12),
                          }).map((_, index) => {
                            const earned = index < card.current;

                            return (
                              <div
                                key={index}
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-dashed ${
                                  earned
                                    ? `${colors.stampColor} border-transparent text-white`
                                    : "border-[#d8cbdc] bg-white text-[#c9bdce]"
                                }`}
                              >
                                {earned && <Check size={17} strokeWidth={3} />}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* PROGRESS BAR */}
                      <div className="mt-5 flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#eee1f0]">
                          <div
                            className={`h-full rounded-full ${colors.progressColor} transition-all duration-500`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>

                        <span className="text-xs font-bold text-[#32183f]">
                          {percentage}%
                        </span>
                      </div>

                      {/* EXPIRY */}
                      <div className="mt-5 flex items-center justify-between border-t border-[#f0e8f1] pt-4 text-xs text-[#897b8e]">
                        <span className="flex items-center gap-1.5">
                          <CalendarDays size={15} />
                          Expires: {formatDate(card.expiryDate)}<OfferExpiryCountdown expiryDate={card.expiryDate} />
                        </span>

                        {completed && (
                          <span className="flex items-center gap-1 font-bold text-green-600">
                            <CheckCircle2 size={14} />
                            Reward unlocked
                          </span>
                        )}
                      </div>

                      {/* REWARD MESSAGE */}
                      {(card.rewardAvailable || completed) && (
                        <div className="mt-4 rounded-xl bg-[#f2fbf4] p-3 text-center text-sm font-semibold text-green-700">
                          <Gift className="mr-2 inline" size={17} />
                          {card.rewardAvailable
                            ? "Your reward is ready to redeem!"
                            : card.rewardDescription || "Reward unlocked"}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => void showOfferQr(card)}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c04db5] to-[#9139b2] py-3 text-sm font-bold text-white transition hover:opacity-90"
                      >
                        <QrCode size={17} />
                        Show offer QR
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!loading && !error && filteredCards.length === 0 && (
            <div className="mt-8 rounded-2xl bg-white p-12 text-center text-[#897b8e]">
              {cards.length === 0
                ? "You don't have any loyalty cards yet."
                : "No loyalty cards in this category."}
            </div>
          )}
        </div>
        {selectedCard && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#24152d]/65 p-4 backdrop-blur-sm" onClick={() => setSelectedCard(null)}>
            <div role="dialog" aria-modal="true" aria-labelledby="card-qr-title" className="relative w-full max-w-[390px] rounded-[28px] bg-white p-7 text-center shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <button type="button" onClick={() => setSelectedCard(null)} aria-label="Close offer QR" className="absolute right-5 top-5 rounded-full bg-[#f8eafa] p-2 text-[#8735a5]"><X size={18} /></button>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f8eafa] text-[#963ca5]"><QrCode size={27} /></div>
              <h2 id="card-qr-title" className="mt-4 text-xl font-bold text-[#32183f]">{selectedCard.offerTitle}</h2>
              <p className="mt-1 text-sm text-[#897b8e]">Show this to {selectedCard.shopName} after your purchase.</p>
              <div className="mx-auto mt-5 flex h-[220px] w-[220px] items-center justify-center rounded-2xl border border-[#ead9ed] bg-white p-2">
                {qrLoading ? <Loader2 size={26} className="animate-spin text-[#963ca5]" /> : qrToken && qrExpiresIn > 0 ? <QRCodeImage value={qrToken} size={200} alt={`${selectedCard.offerTitle} offer QR`} className="h-[200px] w-[200px]" /> : qrToken ? <p className="text-sm font-semibold text-rose-600">QR and code expired. Generate a fresh QR.</p> : null}
              </div>
              {qrError && <p className="mt-3 text-sm text-red-600">{qrError}</p>}
              {qrToken && qrExpiresIn > 0 && <><p className="mt-3 text-xs text-[#897b8e]">This QR and code expire in <strong className="text-rose-600">{qrExpiresIn}s</strong>.</p><p className="mt-2 text-xs text-[#897b8e]">If scanning fails, ask the shop staff to enter this code:</p><p className="mt-1 font-mono text-2xl font-bold tracking-[0.25em] text-[#8735a5]">{qrAccessCode}</p></>}
              <button type="button" disabled={qrLoading} onClick={() => void showOfferQr(selectedCard)} className="mt-4 rounded-full border border-[#e8d5eb] px-5 py-2 text-sm font-semibold text-[#8735a5] disabled:opacity-50">Generate a fresh QR</button>
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
}

export default MyLoyaltyCards;
