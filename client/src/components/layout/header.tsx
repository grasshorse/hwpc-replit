import { Search, Bell, Plus, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import NewTicketModal from "@/components/modals/new-ticket-modal";
import { useLocation } from "wouter";

const pageNames: Record<string, string> = {
  "/": "Dashboard",
  "/customers": "Customers",
  "/tickets": "Service Tickets",
  "/routes": "Routes",
  "/billing": "Billing",
  "/reports": "Reports",
};

export default function Header() {
  const [location] = useLocation();
  const [isNewTicketModalOpen, setIsNewTicketModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const pageName = pageNames[location] || "Page Not Found";

  return (
    <>
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="icon" className="md:hidden text-slate-500 hover:text-slate-900">
              <Menu className="text-xl" />
            </Button>
            <h2 className="text-2xl font-bold text-slate-900">{pageName}</h2>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Search */}
            <div className="relative">
              <Input
                type="text"
                placeholder="Search customers, tickets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64 pl-10 pr-4 py-2 border-slate-300 focus:ring-2 focus:ring-pestpro-primary focus:border-transparent"
              />
              <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
            </div>
            
            {/* Notifications */}
            <Button variant="ghost" size="icon" className="relative text-slate-500 hover:text-slate-900">
              <Bell size={20} />
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-pestpro-danger rounded-full"></span>
            </Button>
            
            {/* Quick Actions */}
            <Button 
              onClick={() => setIsNewTicketModalOpen(true)}
              className="bg-pestpro-primary text-white hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <Plus size={16} />
              <span>New Ticket</span>
            </Button>
          </div>
        </div>
      </header>

      <NewTicketModal 
        open={isNewTicketModalOpen} 
        onOpenChange={setIsNewTicketModalOpen}
      />
    </>
  );
}
