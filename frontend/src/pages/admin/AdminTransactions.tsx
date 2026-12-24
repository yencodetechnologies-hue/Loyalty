import { useQuery } from "@tanstack/react-query";
import { api } from "../../services/api";
import adminTransactionHero from "../../assets/admintransaction.png";

function useList(key: string, url: string, params?: Record<string, string>) {
  return useQuery({
    queryKey: [key, params],
    queryFn: async () => (await api.get(url, { params })).data.data,
  });
}

function TransactionsIllustration() {
  return (
    <svg viewBox="0 0 260 150" className="h-[125px] w-[220px]" fill="none">
      <path
        d="M25 120C25 92 52 77 79 83C88 53 126 44 151 65C179 43 224 65 222 99C244 104 246 130 225 135H48C34 135 25 130 25 120Z"
        fill="#F4D9FA"
      />
      <rect
        x="90"
        y="12"
        width="88"
        height="112"
        rx="10"
        fill="#FFF8FF"
        stroke="#B44BC1"
        strokeWidth="3"
      />
      <path
        d="M107 37H160M107 54H160M107 71H145"
        stroke="#C65ACB"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle
        cx="174"
        cy="95"
        r="24"
        fill="#F5C6F1"
        stroke="#9C27B0"
        strokeWidth="4"
      />
      <path
        d="M191 112L210 132"
        stroke="#9C27B0"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path
        d="M65 35L55 24M73 25L70 10"
        stroke="#E72B9B"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function QRIllustration() {
  return (
    <svg viewBox="0 0 260 150" className="h-[125px] w-[220px]" fill="none">
      <path
        d="M23 120C23 92 51 78 78 83C91 51 126 47 151 66C179 45 222 66 222 99C245 104 246 132 222 135H47C32 135 23 130 23 120Z"
        fill="#F4D9FA"
      />
      <rect
        x="83"
        y="23"
        width="94"
        height="94"
        rx="8"
        stroke="#B44BC1"
        strokeWidth="6"
      />
      <path
        d="M83 49V23H109M151 23H177V49M83 91V117H109M151 117H177V91"
        stroke="#B44BC1"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <rect
        x="101"
        y="41"
        width="18"
        height="18"
        rx="2"
        stroke="#55216F"
        strokeWidth="5"
      />
      <rect
        x="141"
        y="41"
        width="18"
        height="18"
        rx="2"
        stroke="#55216F"
        strokeWidth="5"
      />
      <rect
        x="101"
        y="81"
        width="18"
        height="18"
        rx="2"
        stroke="#55216F"
        strokeWidth="5"
      />
      <path
        d="M137 79H147V89H137V101H151V93H163V105H151"
        stroke="#55216F"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M197 43L207 32M207 56L220 52"
        stroke="#E72B9B"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function EmptyTransactionCard({
  type,
  title,
  description,
}: {
  type: "transactions" | "qr";
  title: string;
  description: string;
}) {
  return (
    <section className="flex min-h-[245px] flex-col items-center justify-center rounded-[20px] border border-purple-100 bg-gradient-to-b from-white to-[#fff9fe] px-5 py-6 text-center shadow-[0_10px_28px_rgba(105,55,120,0.09)]">
      {type === "transactions" ? (
        <TransactionsIllustration />
      ) : (
        <QRIllustration />
      )}

      <h3 className="mt-1 text-[25px] font-extrabold tracking-tight text-[#321344]">
        {title}
      </h3>

      <p className="mt-1 text-[16px] text-[#6f5c78]">
        {description}
      </p>
    </section>
  );
}

export function AdminTransactions() {
  const query = useList("admin-transactions", "/admin/transactions", {
    limit: "50",
  });

  const qr = useList("admin-qr", "/admin/qr-activity", {
    limit: "20",
  });

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-7 px-6 py-6 text-[#321344] max-md:px-4">

      {/* Hero section */}
      <section className="relative flex min-h-[162px] items-center overflow-hidden rounded-[20px] border border-purple-100 bg-gradient-to-r from-[#fff0fc] via-[#f8e3fc] to-[#f3d9fa] px-8 py-6 shadow-[0_8px_24px_rgba(105,55,120,0.07)] max-md:px-5">

        <div className="relative z-10">
          <p className="mb-2 text-sm font-extrabold tracking-wide text-[#c21b91]">
            LOYALTY REWARDS
          </p>

          <h1 className="text-[40px] font-extrabold leading-tight tracking-tight text-[#321344] max-md:text-[29px]">
            Transactions
          </h1>

          <p className="mt-2 text-[17px] text-[#66536f] max-md:max-w-[230px] max-md:text-sm">
            Loyalty stamps, adjustments, and redemptions across all shops.
          </p>
        </div>

        {/* Admin Transactions Hero Image */}
        <div className="pointer-events-none absolute inset-y-0 right-5 flex w-[42%] max-w-[440px] items-center justify-center max-md:right-[-10px] max-md:w-[48%]">
          <img
            src={adminTransactionHero}
            alt="Transactions illustration"
            className="h-full max-h-[155px] w-full object-contain object-right"
          />
        </div>
      </section>

      {/* Transactions */}
      {query.data?.items?.length ? (
        <div className="overflow-x-auto rounded-[18px] border border-purple-100 bg-white shadow-[0_8px_24px_rgba(105,55,120,0.08)]">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="bg-[#f2dafa] text-xs font-bold uppercase tracking-wide text-[#8523a0]">
              <tr>
                {["Type", "Shop", "Customer", "Offer", "Stamps", "When"].map(
                  (column) => (
                    <th key={column} className="px-5 py-4">
                      {column}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody>
              {query.data.items.map(
                (
                  item: {
                    _id?: string;
                    type: string;
                    shopId?: { name?: string };
                    customerId?: { name?: string; mobile?: string };
                    offerId?: { title?: string };
                    stampsEarned: number;
                    createdAt: string;
                  },
                  index: number
                ) => (
                  <tr
                    key={item._id ?? index}
                    className="border-t border-purple-50 hover:bg-[#fff5fd]"
                  >
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-800">
                        {item.type}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      {item.shopId?.name ?? ""}
                    </td>

                    <td className="px-5 py-4">
                      {item.customerId?.name ?? ""}{" "}
                      {item.customerId?.mobile ?? ""}
                    </td>

                    <td className="px-5 py-4">
                      {item.offerId?.title ?? ""}
                    </td>

                    <td className="px-5 py-4">
                      {item.stampsEarned}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyTransactionCard
          type="transactions"
          title="No transactions"
          description="Stamp and redemption activity will appear here."
        />
      )}

      {/* QR activity heading */}
      <div className="px-1 pt-2">
        <p className="mb-1 text-sm font-extrabold tracking-wide text-[#c21b91]">
          LOYALTY REWARDS
        </p>

        <h2 className="text-[30px] font-extrabold tracking-tight text-[#321344] max-md:text-[24px]">
          QR scanning activity
        </h2>
      </div>

      {/* QR activity */}
      {qr.data?.items?.length ? (
        <div className="overflow-x-auto rounded-[18px] border border-purple-100 bg-white shadow-[0_8px_24px_rgba(105,55,120,0.08)]">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-[#f2dafa] text-xs font-bold uppercase tracking-wide text-[#8523a0]">
              <tr>
                {["Customer", "Shop", "Used", "Created"].map((column) => (
                  <th key={column} className="px-5 py-4">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {qr.data.items.map(
                (
                  item: {
                    _id?: string;
                    customerId?: { name?: string };
                    verifiedByShopId?: { name?: string };
                    consumed: boolean;
                    createdAt: string;
                  },
                  index: number
                ) => (
                  <tr
                    key={item._id ?? index}
                    className="border-t border-purple-50 hover:bg-[#fff5fd]"
                  >
                    <td className="px-5 py-4">
                      {item.customerId?.name ?? ""}
                    </td>

                    <td className="px-5 py-4">
                      {item.verifiedByShopId?.name ?? "—"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          item.consumed
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {item.consumed ? "Yes" : "No"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyTransactionCard
          type="qr"
          title="No QR activity"
          description="Generated customer QR codes appear here."
        />
      )}
    </div>
  );
}