import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Clock, CheckCircle, DollarSign, Plus, FileText, Route as RouteIcon, CreditCard } from "lucide-react";
import { useState } from "react";
import NewCustomerModal from "@/components/modals/new-customer-modal";
import NewTicketModal from "@/components/modals/new-ticket-modal";
import type { TicketWithRelations, RouteWithRelations } from "@shared/schema";

export default function Dashboard() {
  const [isNewCustomerModalOpen, setIsNewCustomerModalOpen] = useState(false);
  const [isNewTicketModalOpen, setIsNewTicketModalOpen] = useState(false);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: recentTickets, isLoading: ticketsLoading } = useQuery<TicketWithRelations[]>({
    queryKey: ["/api/tickets"],
  });

  const { data: todayRoutes, isLoading: routesLoading } = useQuery<RouteWithRelations[]>({
    queryKey: ["/api/routes"],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const res = await fetch(`/api/routes?date=${today}`, { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${res.statusText}`);
      return res.json();
    }
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'pending': return 'status-pending';
      case 'scheduled': return 'status-scheduled';
      case 'in_progress': return 'status-in-progress';
      case 'completed': return 'status-completed';
      case 'cancelled': return 'status-cancelled';
      default: return 'secondary';
    }
  };

  const getRouteStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-pestpro-accent';
      case 'scheduled': return 'bg-pestpro-warning';
      case 'completed': return 'bg-pestpro-primary';
      default: return 'bg-gray-400';
    }
  };

  return (
    <div className="p-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Active Customers</p>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16 mt-2" />
                ) : (
                  <p className="text-3xl font-bold text-slate-900">{stats?.activeCustomers || 0}</p>
                )}
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="text-pestpro-primary text-xl" />
              </div>
            </div>
            {!statsLoading && (
              <div className="mt-4 flex items-center">
                <span className="text-sm text-pestpro-accent font-medium">Active</span>
                <span className="text-sm text-slate-500 ml-2">customers in system</span>
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Pending Tickets</p>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16 mt-2" />
                ) : (
                  <p className="text-3xl font-bold text-slate-900">{stats?.pendingTickets || 0}</p>
                )}
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Clock className="text-pestpro-warning text-xl" />
              </div>
            </div>
            {!statsLoading && (
              <div className="mt-4 flex items-center">
                <span className="text-sm text-pestpro-warning font-medium">Awaiting</span>
                <span className="text-sm text-slate-500 ml-2">assignment</span>
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Completed Today</p>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16 mt-2" />
                ) : (
                  <p className="text-3xl font-bold text-slate-900">{stats?.completedToday || 0}</p>
                )}
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="text-pestpro-accent text-xl" />
              </div>
            </div>
            {!statsLoading && (
              <div className="mt-4 flex items-center">
                <span className="text-sm text-pestpro-accent font-medium">Services</span>
                <span className="text-sm text-slate-500 ml-2">completed today</span>
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Monthly Revenue</p>
                {statsLoading ? (
                  <Skeleton className="h-8 w-24 mt-2" />
                ) : (
                  <p className="text-3xl font-bold text-slate-900">{formatCurrency(stats?.monthlyRevenue || 0)}</p>
                )}
              </div>
              <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                <DollarSign className="text-pestpro-accent text-xl" />
              </div>
            </div>
            {!statsLoading && (
              <div className="mt-4 flex items-center">
                <span className="text-sm text-pestpro-accent font-medium">Paid</span>
                <span className="text-sm text-slate-500 ml-2">this month</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Recent Tickets */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Service Tickets</CardTitle>
              <Button variant="link" size="sm" className="text-pestpro-primary hover:text-blue-700">
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {ticketsLoading ? (
              <div className="space-y-4 p-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <Skeleton className="h-12 w-full" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {recentTickets?.slice(0, 5).map((ticket) => (
                  <div key={ticket.id} className="p-6 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3">
                          <span className="text-sm font-medium text-slate-900">#{ticket.ticketNumber}</span>
                          <Badge className={getStatusBadgeVariant(ticket.status)}>
                            {ticket.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-600 mt-1">
                          {ticket.customer.name} - {ticket.serviceType.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">{ticket.serviceAddress || ticket.customer.address}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-slate-900">
                          {ticket.technician?.name || 'Unassigned'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {ticket.scheduledDate ? new Date(ticket.scheduledDate).toLocaleDateString() : 'No date set'}
                        </p>
                      </div>
                    </div>
                  </div>
                )) || (
                  <div className="p-6 text-center text-slate-500">
                    No recent tickets found
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={() => setIsNewCustomerModalOpen(true)}
              className="w-full flex items-center space-x-3 p-4 bg-pestpro-primary text-white hover:bg-blue-700 transition-colors"
            >
              <Plus className="text-lg" />
              <span className="font-medium">Add New Customer</span>
            </Button>
            
            <Button
              onClick={() => setIsNewTicketModalOpen(true)}
              className="w-full flex items-center space-x-3 p-4 bg-pestpro-accent text-white hover:bg-emerald-700 transition-colors"
            >
              <Plus className="text-lg" />
              <span className="font-medium">Create Service Ticket</span>
            </Button>
            
            <Button
              variant="outline"
              className="w-full flex items-center space-x-3 p-4 bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
            >
              <RouteIcon className="text-lg" />
              <span className="font-medium">Manage Routes</span>
            </Button>
            
            <Button
              variant="outline"
              className="w-full flex items-center space-x-3 p-4 bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
            >
              <FileText className="text-lg" />
              <span className="font-medium">Generate Reports</span>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Active Routes Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Active Routes Today</CardTitle>
            <Button variant="link" size="sm" className="text-pestpro-primary hover:text-blue-700">
              View Route Details
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {routesLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-32 w-full" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {todayRoutes?.map((route) => (
                <div key={route.id} className="border border-slate-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <div className={`w-3 h-3 rounded-full ${getRouteStatusColor(route.status)}`}></div>
                      <span className="font-medium text-slate-900">{route.name}</span>
                    </div>
                    <Badge className={getStatusBadgeVariant(route.status)}>
                      {route.status}
                    </Badge>
                  </div>
                  <div className="space-y-2 text-sm text-slate-600">
                    <div className="flex justify-between">
                      <span>Technician:</span>
                      <span className="font-medium">{route.technician.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Stops:</span>
                      <span>{route.routeTickets?.length || 0} scheduled</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Status:</span>
                      <span className="capitalize">{route.status}</span>
                    </div>
                  </div>
                </div>
              )) || (
                <div className="col-span-full text-center text-slate-500 py-8">
                  No routes scheduled for today
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <NewCustomerModal 
        open={isNewCustomerModalOpen} 
        onOpenChange={setIsNewCustomerModalOpen}
      />

      <NewTicketModal 
        open={isNewTicketModalOpen} 
        onOpenChange={setIsNewTicketModalOpen}
      />
    </div>
  );
}
