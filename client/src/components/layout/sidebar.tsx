import { Link, useLocation } from "wouter";
import { Bug, LayoutDashboard, Users, Ticket, Route, FileText, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard, current: false },
  { name: "Customers", href: "/customers", icon: Users, current: false },
  { name: "Service Tickets", href: "/tickets", icon: Ticket, current: false },
  { name: "Routes", href: "/routes", icon: Route, current: false },
  { name: "Billing", href: "/billing", icon: CreditCard, current: false },
  { name: "Reports", href: "/reports", icon: FileText, current: false },
];

export default function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="hidden md:flex md:flex-shrink-0">
      <div className="flex flex-col w-64 bg-white border-r border-slate-200">
        {/* Logo Header */}
        <div className="flex items-center justify-center h-16 px-4 bg-pestpro-primary text-white">
          <Bug className="text-2xl mr-3" size={32} />
          <h1 className="text-xl font-bold">PestPro</h1>
        </div>
        
        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-2">
          {navigation.map((item) => {
            const isActive = location === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center px-4 py-3 text-sm font-medium rounded-lg hover-transition",
                  isActive
                    ? "text-white bg-pestpro-primary"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                )}
              >
                <item.icon className="w-5 h-5 mr-3" />
                {item.name}
              </Link>
            );
          })}
        </nav>
        
        {/* User Profile */}
        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-pestpro-primary rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-medium">JM</span>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-slate-900">John Manager</p>
              <p className="text-xs text-slate-500">Administrator</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
