import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from "recharts";
import { 
  Download, 
  Calendar, 
  Filter, 
  Users, 
  FileText, 
  DollarSign, 
  TrendingUp,
  Activity
} from "lucide-react";
import type { TicketWithRelations, BillWithRelations, Customer, Technician } from "@shared/schema";

export default function Reports() {
  const [dateRange, setDateRange] = useState("30");
  const [reportType, setReportType] = useState("overview");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: tickets } = useQuery<TicketWithRelations[]>({
    queryKey: ["/api/tickets"],
  });

  const { data: bills } = useQuery<BillWithRelations[]>({
    queryKey: ["/api/bills"],
  });

  const { data: customers } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const { data: technicians } = useQuery<Technician[]>({
    queryKey: ["/api/technicians"],
  });

  const { data: dashboardStats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  // Calculate report data
  const getFilteredTickets = () => {
    if (!tickets) return [];
    
    const days = parseInt(dateRange);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    return tickets.filter(ticket => {
      const ticketDate = new Date(ticket.createdAt);
      return ticketDate >= cutoffDate;
    });
  };

  const getFilteredBills = () => {
    if (!bills) return [];
    
    const days = parseInt(dateRange);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    return bills.filter(bill => {
      const billDate = new Date(bill.createdAt);
      return billDate >= cutoffDate;
    });
  };

  const filteredTickets = getFilteredTickets();
  const filteredBills = getFilteredBills();

  // Service type distribution
  const serviceTypeData = filteredTickets.reduce((acc, ticket) => {
    const serviceType = ticket.serviceType.name;
    acc[serviceType] = (acc[serviceType] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const serviceChartData = Object.entries(serviceTypeData).map(([name, value]) => ({
    name,
    value,
  }));

  // Technician performance
  const technicianData = filteredTickets.reduce((acc, ticket) => {
    if (ticket.technician) {
      const name = ticket.technician.name;
      if (!acc[name]) {
        acc[name] = { completed: 0, total: 0 };
      }
      acc[name].total += 1;
      if (ticket.status === 'completed') {
        acc[name].completed += 1;
      }
    }
    return acc;
  }, {} as Record<string, { completed: number; total: number }>);

  const technicianChartData = Object.entries(technicianData).map(([name, data]) => ({
    name,
    completed: data.completed,
    total: data.total,
    completion_rate: Math.round((data.completed / data.total) * 100),
  }));

  // Revenue over time (last 30 days)
  const revenueData = [];
  for (let i = 29; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dayBills = filteredBills.filter(bill => {
      if (!bill.paidDate || bill.status !== 'paid') return false;
      const billDate = new Date(bill.paidDate);
      return billDate.toDateString() === date.toDateString();
    });
    const revenue = dayBills.reduce((sum, bill) => sum + parseFloat(bill.totalAmount.toString()), 0);
    revenueData.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      revenue,
    });
  }

  const statusData = [
    { name: 'Completed', value: filteredTickets.filter(t => t.status === 'completed').length, color: '#059669' },
    { name: 'Pending', value: filteredTickets.filter(t => t.status === 'pending').length, color: '#D97706' },
    { name: 'Scheduled', value: filteredTickets.filter(t => t.status === 'scheduled').length, color: '#2563EB' },
    { name: 'In Progress', value: filteredTickets.filter(t => t.status === 'in_progress').length, color: '#7C3AED' },
  ].filter(item => item.value > 0);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const totalRevenue = filteredBills
    .filter(bill => bill.status === 'paid')
    .reduce((sum, bill) => sum + parseFloat(bill.totalAmount.toString()), 0);

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports & Analytics</h1>
          <p className="text-slate-600">Business insights and performance metrics</p>
        </div>
        <Button className="bg-pestpro-primary text-white hover:bg-blue-700">
          <Download className="w-4 h-4 mr-2" />
          Export Reports
        </Button>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex items-center space-x-4">
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-48">
                <Calendar className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
                <SelectItem value="365">Last year</SelectItem>
              </SelectContent>
            </Select>

            <Select value={reportType} onValueChange={setReportType}>
              <SelectTrigger className="w-48">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="overview">Overview</SelectItem>
                <SelectItem value="performance">Performance</SelectItem>
                <SelectItem value="financial">Financial</SelectItem>
                <SelectItem value="customer">Customer</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Revenue</p>
                <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalRevenue)}</p>
              </div>
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="text-pestpro-accent" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">Last {dateRange} days</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Services Completed</p>
                <p className="text-2xl font-bold text-slate-900">
                  {filteredTickets.filter(t => t.status === 'completed').length}
                </p>
              </div>
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Activity className="text-pestpro-primary" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {Math.round((filteredTickets.filter(t => t.status === 'completed').length / filteredTickets.length) * 100) || 0}% completion rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Active Customers</p>
                <p className="text-2xl font-bold text-slate-900">{customers?.length || 0}</p>
              </div>
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Users className="text-purple-600" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">Total customers</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Avg. Ticket Value</p>
                <p className="text-2xl font-bold text-slate-900">
                  {totalRevenue > 0 ? formatCurrency(totalRevenue / filteredBills.filter(b => b.status === 'paid').length) : '$0'}
                </p>
              </div>
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="text-pestpro-warning" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">Per completed service</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis tickFormatter={(value) => `$${value}`} />
                  <Tooltip formatter={(value) => [formatCurrency(value as number), 'Revenue']} />
                  <Line 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="#2563EB" 
                    strokeWidth={2}
                    dot={{ fill: '#2563EB' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Ticket Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Ticket Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-4 mt-4">
              {statusData.map((entry, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: entry.color }}
                  ></div>
                  <span className="text-sm text-slate-600">{entry.name} ({entry.value})</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Service Types */}
        {serviceChartData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Service Types</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={serviceChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#059669" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Technician Performance */}
        {technicianChartData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Technician Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={technicianChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="completed" fill="#2563EB" name="Completed" />
                    <Bar dataKey="total" fill="#64748B" name="Total" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Detailed Table */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity Summary</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filteredTickets.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Technician</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTickets.slice(0, 10).map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell className="font-medium">#{ticket.ticketNumber}</TableCell>
                    <TableCell>{ticket.customer.name}</TableCell>
                    <TableCell>{ticket.serviceType.name}</TableCell>
                    <TableCell>{ticket.technician?.name || 'Unassigned'}</TableCell>
                    <TableCell>
                      <Badge variant={ticket.status === 'completed' ? 'default' : 'secondary'}>
                        {ticket.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(ticket.createdAt).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="p-8 text-center text-slate-500">
              <FileText className="mx-auto h-12 w-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">No data available</h3>
              <p className="text-slate-500">No tickets found for the selected time period.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
