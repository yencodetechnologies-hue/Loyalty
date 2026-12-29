
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  api,
  clearSession,
  getAccessToken,
  getStoredUser,
  setSession,
} from "../services/api";
import type { AuthUser } from "../types";

interface AuthState {
  user: AuthUser | null;
  loginAdmin: (email: string, password: string) => Promise<void>;
  loginShop: (identifier: string, password: string) => Promise<void>;
  loginCustomer: (identifier: string, password: string) => Promise<void>;
  verifyCustomerOtp: (mobile: string, otp: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());

  useEffect(() => {
    const handleSessionExpired = () => setUser(null);
    window.addEventListener("loyalty:session-expired", handleSessionExpired);
    return () => window.removeEventListener("loyalty:session-expired", handleSessionExpired);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,

      async loginAdmin(email, password) {
        const res = await api.post("/auth/admin/login", {
          email,
          password,
        });

        setSession(res.data.data);
        setUser(res.data.data.user);
      },

      async loginShop(identifier, password) {
        const res = await api.post("/auth/shop/login", {
          identifier,
          password,
        });

        setSession(res.data.data);
        setUser(res.data.data.user);
      },

      async loginCustomer(identifier, password) {
        const res = await api.post("/auth/customer/login-password", {
          identifier,
          password,
        });

        setSession(res.data.data);
        setUser(res.data.data.user);
      },

      async verifyCustomerOtp(mobile, otp) {
        const res = await api.post("/auth/customer/verify-otp", {
          mobile,
          otp,
          purpose: "register",
        });

        setSession(res.data.data);
        setUser(res.data.data.user);
      },

      async logout() {
        const refreshToken = sessionStorage.getItem("lr_refresh");
        const accessToken = getAccessToken();

        clearSession();
        setUser(null);

        if (refreshToken) {
          void api
            .post(
              "/auth/logout",
              { refreshToken },
              {
                headers: accessToken
                  ? { Authorization: `Bearer ${accessToken}` }
                  : undefined,
                timeout: 3000,
              },
            )
            .catch(() => undefined);
        }
      },
    }),
    [user]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("AuthProvider missing");
  }

  return ctx;
}
