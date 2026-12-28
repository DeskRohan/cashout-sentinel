import { useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeftRight,
  Bell,
  FileBarChart,
  FileText,
  KeyRound,
  Landmark,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Shield,
  Sliders,
  Upload,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
}

const GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Operations",
    items: [
      { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
      { label: "Hotspots Map", to: "/heatmap", icon: MapPin },
      { label: "Alerts", to: "/alerts", icon: Bell },
      { label: "Complaints", to: "/records", icon: FileText },
    ],
  },
  {
    title: "Data",
    items: [
      { label: "Import", to: "/data", icon: Upload },
      { label: "ATM Network", to: "/records?tab=atmLocations", icon: Landmark },
      { label: "Transactions", to: "/records?tab=transactions", icon: ArrowLeftRight },
    ],
  },
  {
    title: "Admin",
    items: [
      { label: "Users & Roles", to: "/admin/users", icon: Users, adminOnly: true },
      { label: "Risk Settings", to: "/settings", icon: Sliders },
      { label: "Reports", to: "/reports", icon: FileBarChart },
      { label: "Evaluation", to: "/evaluation", icon: Shield },
      { label: "Integrations", to: "/integrations", icon: KeyRound, adminOnly: true },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/": "System Status",
  "/dashboard": "Operations Dashboard",
  "/heatmap": "Hotspots Map",
  "/alerts": "Alert Centre",
  "/records": "Records",
  "/data": "Data Ingestion",
  "/data/dictionary": "Data Dictionary",
  "/data/imports": "Import History",
  "/settings": "Risk & Alert Settings",
  "/reports": "Reports & Exports",
  "/evaluation": "Model & Rule Evaluation",
  "/integrations": "Integrations & API Keys",
  "/admin/users": "Users & Roles",
};

export function Layout({ children }: { children: ReactNode }) {
  const { user, role, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pageTitle = PAGE_TITLES[location.pathname] || "Case Detail";
  const initials = (user?.email || "U").slice(0, 2).toUpperCase();

  function renderNav(onNavigate?: () => void) {
    return (
      <div className="flex flex-col h-full">
        <div className="px-4 py-4 border-b border-[#E3E0D5] flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-[6px] bg-[#1F3D2B] text-white flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#1A1F1C] leading-tight">
              CashOut Sentinel
            </p>
            <p className="text-[11px] text-[#5A645E]">SIH26184 · MHA / I4C</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {GROUPS.map((group) => {
            const visible = group.items.filter(
              (item) => !item.adminOnly || role === "admin"
            );
            if (visible.length === 0) return null;
            return (
              <div key={group.title}>
                <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5A645E]">
                  {group.title}
                </p>
                <div className="space-y-0.5">
                  {visible.map((item) => {
                    const Icon = item.icon;
                    const active =
                      location.pathname === item.to ||
                      (item.to !== "/" &&
                        location.pathname.startsWith(item.to.split("?")[0]) &&
                        !item.to.includes("?"));
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={onNavigate}
                        className={`flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-xs font-medium transition-colors duration-150 ${
                          active
                            ? "bg-[#1F3D2B] text-white border-l-4 border-[#B08D3C]"
                            : "text-[#1A1F1C] hover:bg-[#F7F6F0]"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E3E0D5] space-y-2">
          <div className="flex items-center gap-2.5 px-2">
            <div className="h-8 w-8 rounded-[6px] bg-[#1F3D2B]/10 text-[#1F3D2B] font-semibold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#1A1F1C] truncate">
                {user?.email}
              </p>
              <p className="text-[11px] text-[#5A645E] capitalize">
                {role || "no-role"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center justify-center gap-2 rounded-[6px] border border-[#E3E0D5] bg-white hover:bg-[#F7F6F0] px-3 py-1.5 text-xs font-medium text-[#1A1F1C] transition-colors duration-150"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F7F6F0] text-[#1A1F1C]">
      {/* Desktop Sidebar (240px) */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#E3E0D5] z-30">
        {renderNav()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-60 max-w-[80vw] bg-white border-r border-[#E3E0D5] z-10">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 p-1 text-[#5A645E] hover:text-[#1A1F1C]"
            >
              <X className="w-4 h-4" />
            </button>
            {renderNav(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0 pb-16 sm:pb-0">
        <header className="sticky top-0 z-20 bg-white border-b border-[#E3E0D5] px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-[6px] border border-[#E3E0D5] p-1.5 text-[#1A1F1C]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <p className="text-[11px] text-[#5A645E]">
                CashOut Sentinel / {pageTitle}
              </p>
              <h2 className="text-sm font-semibold text-[#1A1F1C]">
                {pageTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-block rounded-[4px] border border-[#E3E0D5] bg-[#F7F6F0] px-2 py-0.5 text-[11px] font-medium text-[#1F3D2B] capitalize">
              {role || "no-role"}
            </span>
            <div className="h-7 w-7 rounded-[6px] bg-[#1F3D2B] text-white text-xs font-semibold flex items-center justify-center">
              {initials}
            </div>
          </div>
        </header>

        <div className="flex-1">{children}</div>
      </div>

      {/* Bottom Navigation (< 640px) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="sm:hidden fixed bottom-0 inset-x-0 bg-white border-t border-[#E3E0D5] flex justify-around py-2 z-30"
      >
        {[
          { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
          { label: "Map", to: "/heatmap", icon: MapPin },
          { label: "Alerts", to: "/alerts", icon: Bell },
          { label: "Records", to: "/records", icon: FileText },
        ].map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center gap-0.5 text-[10px] font-medium ${
                active ? "text-[#1F3D2B]" : "text-[#5A645E]"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
