import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, User, MapPin, Clock, Plus, Route as RouteIcon } from "lucide-react";
import type { RouteWithRelations, Technician } from "@shared/schema";

export default function Routes() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedTechnician, setSelectedTechnician] = useState("all");

  const { data: routes, isLoading: routesLoading } = useQuery<RouteWithRelations[]>({
    queryKey: ["/api/routes", selectedDate, selectedTechnician],
    queryFn: async () => {
      let url = `/api/routes`;
      const params = new URLSearchParams();
      
      if (selectedDate) {
        params.append('date', selectedDate);
      }
      if (selectedTechnician !== 'all') {
        params.append('technicianId', selectedTechnician);
      }
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }
      
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${res.statusText}`);
      return res.json();
    },
  });

  const { data: technicians } = useQuery<Technician[]>({
    queryKey: ["/api/technicians"],
  });

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'scheduled': return 'status-pending';
      case 'active': return 'status-in-progress';
      case 'completed': return 'status-completed';
      default: return 'secondary';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-pestpro-accent';
      case 'scheduled': return 'bg-pestpro-warning';
      case 'completed': return 'bg-pestpro-primary';
      default: return 'bg-gray-400';
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Routes</h1>
          <p className="text-slate-600">Manage service routes and schedules</p>
        </div>
        <Button className="bg-pestpro-primary text-white hover:bg-blue-700">
          <Plus className="w-4 h-4 mr-2" />
          Create Route
        </Button>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-slate-500" />
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-48"
              />
            </div>
            <Select value={selectedTechnician} onValueChange={setSelectedTechnician}>
              <SelectTrigger className="w-48">
                <User className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Technicians</SelectItem>
                {technicians?.map((tech) => (
                  <SelectItem key={tech.id} value={tech.id}>
                    {tech.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Routes Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {routesLoading ? (
          [1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))
        ) : routes && routes.length > 0 ? (
          routes.map((route) => (
            <Card key={route.id} className="relative overflow-hidden">
              <div className={`absolute top-0 left-0 w-1 h-full ${getStatusColor(route.status)}`}></div>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{route.name}</CardTitle>
                  <Badge className={getStatusBadgeVariant(route.status)}>
                    {route.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-slate-600">
                    <User className="w-4 h-4 mr-2" />
                    <span className="font-medium">{route.technician.name}</span>
                  </div>
                  <div className="flex items-center text-sm text-slate-600">
                    <RouteIcon className="w-4 h-4 mr-2" />
                    <span>{route.routeTickets?.length || 0} stops scheduled</span>
                  </div>
                  <div className="flex items-center text-sm text-slate-600">
                    <Calendar className="w-4 h-4 mr-2" />
                    <span>{new Date(route.date).toLocaleDateString()}</span>
                  </div>
                  {route.estimatedDuration && (
                    <div className="flex items-center text-sm text-slate-600">
                      <Clock className="w-4 h-4 mr-2" />
                      <span>{Math.floor(route.estimatedDuration / 60)}h {route.estimatedDuration % 60}m estimated</span>
                    </div>
                  )}
                </div>

                {/* Route Tickets */}
                {route.routeTickets && route.routeTickets.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-200">
                    <h4 className="text-sm font-medium text-slate-900 mb-2">Scheduled Stops</h4>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {route.routeTickets.slice(0, 3).map((routeTicket, index) => (
                        <div key={routeTicket.id} className="flex items-center text-sm">
                          <div className="w-6 h-6 bg-slate-100 rounded-full flex items-center justify-center text-xs font-medium mr-2">
                            {index + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-slate-900 truncate">
                              {routeTicket.ticket.customer.name}
                            </p>
                            <p className="text-slate-500 truncate">
                              {routeTicket.ticket.serviceType.name}
                            </p>
                          </div>
                        </div>
                      ))}
                      {route.routeTickets.length > 3 && (
                        <div className="text-sm text-slate-500 pl-8">
                          +{route.routeTickets.length - 3} more stops
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex justify-end mt-4 pt-4 border-t border-slate-200">
                  <Button variant="outline" size="sm">
                    View Details
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full">
            <Card className="text-center py-12">
              <CardContent>
                <RouteIcon className="mx-auto h-12 w-12 text-slate-300 mb-4" />
                <h3 className="text-lg font-medium text-slate-900 mb-2">No routes found</h3>
                <p className="text-slate-500 mb-4">
                  No routes are scheduled for the selected date and technician.
                </p>
                <Button className="bg-pestpro-primary text-white hover:bg-blue-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Route
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Route Details Modal would go here */}
    </div>
  );
}
