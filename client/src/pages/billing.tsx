import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Plus, DollarSign, Calendar, User, FileText, Edit, Send, Check } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { BillWithRelations, Customer } from "@shared/schema";

export default function Billing() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const { toast } = useToast();

  const { data: bills, isLoading } = useQuery<BillWithRelations[]>({
    queryKey: ["/api/bills", statusFilter],
    queryFn: async () => {
      const params = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const res = await fetch(`/api/bills${params}`, { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${res.statusText}`);
      return res.json();
    },
  });

  const { data: customers } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const updateBillStatusMutation = useMutation({
    mutationFn: async ({ billId, status, paidDate }: { billId: string; status: string; paidDate?: Date }) => {
      const res = await fetch(`/api/bills/${billId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ 
          status,
          paidDate: status === 'paid' ? (paidDate || new Date()) : undefined
        }),
      });
      if (!res.ok) throw new Error(`${res.status}: ${res.statusText}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bills"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Bill updated",
        description: "The bill status has been updated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update bill: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const formatCurrency = (amount: number | string) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(num);
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'pending': return 'status-pending';
      case 'sent': return 'status-scheduled';
      case 'paid': return 'status-completed';
      case 'overdue': return 'status-cancelled';
      default: return 'secondary';
    }
  };

  const filteredBills = bills?.filter(bill => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        bill.billNumber.toLowerCase().includes(query) ||
        bill.customer.name.toLowerCase().includes(query) ||
        bill.customer.email?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const handleStatusChange = (billId: string, newStatus: string) => {
    updateBillStatusMutation.mutate({ 
      billId, 
      status: newStatus,
      paidDate: newStatus === 'paid' ? new Date() : undefined
    });
  };

  const totalRevenue = filteredBills?.reduce((sum, bill) => {
    if (bill.status === 'paid') {
      return sum + parseFloat(bill.totalAmount.toString());
    }
    return sum;
  }, 0) || 0;

  const pendingAmount = filteredBills?.reduce((sum, bill) => {
    if (bill.status !== 'paid') {
      return sum + parseFloat(bill.totalAmount.toString());
    }
    return sum;
  }, 0) || 0;

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Billing & Invoices</h1>
          <p className="text-slate-600">Manage customer billing and payments</p>
        </div>
        <Button className="bg-pestpro-primary text-white hover:bg-blue-700">
          <Plus className="w-4 h-4 mr-2" />
          Create Bill
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Revenue</p>
                <p className="text-2xl font-bold text-slate-900">{formatCurrency(totalRevenue)}</p>
              </div>
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="text-pestpro-accent text-lg" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Pending Payment</p>
                <p className="text-2xl font-bold text-slate-900">{formatCurrency(pendingAmount)}</p>
              </div>
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <Calendar className="text-pestpro-warning text-lg" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Bills</p>
                <p className="text-2xl font-bold text-slate-900">{filteredBills?.length || 0}</p>
              </div>
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <FileText className="text-pestpro-primary text-lg" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Paid This Month</p>
                <p className="text-2xl font-bold text-slate-900">
                  {filteredBills?.filter(b => 
                    b.status === 'paid' && 
                    b.paidDate && 
                    new Date(b.paidDate).getMonth() === new Date().getMonth()
                  ).length || 0}
                </p>
              </div>
              <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                <Check className="text-pestpro-accent text-lg" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <Input
                placeholder="Search bills by number or customer name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Bills Table */}
      <Card>
        <CardHeader>
          <CardTitle>Bills & Invoices</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredBills && filteredBills.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bill Number</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date Paid</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBills.map((bill) => (
                  <TableRow key={bill.id}>
                    <TableCell>
                      <div className="font-medium text-slate-900">#{bill.billNumber}</div>
                      <div className="text-sm text-slate-500">
                        {bill.billItems.length} item{bill.billItems.length !== 1 ? 's' : ''}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium text-slate-900">{bill.customer.name}</div>
                        {bill.customer.email && (
                          <div className="text-sm text-slate-500">{bill.customer.email}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-slate-900">{formatCurrency(bill.totalAmount)}</div>
                    </TableCell>
                    <TableCell>
                      {bill.dueDate ? (
                        <div className="flex items-center text-sm">
                          <Calendar className="w-4 h-4 mr-1" />
                          {new Date(bill.dueDate).toLocaleDateString()}
                        </div>
                      ) : (
                        <div className="text-sm text-slate-500">No due date</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={bill.status}
                        onValueChange={(value) => handleStatusChange(bill.id, value)}
                        disabled={updateBillStatusMutation.isPending}
                      >
                        <SelectTrigger className="w-28">
                          <Badge className={getStatusBadgeVariant(bill.status)}>
                            {bill.status}
                          </Badge>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="sent">Sent</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="overdue">Overdue</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      {bill.paidDate ? (
                        <div className="text-sm text-slate-600">
                          {new Date(bill.paidDate).toLocaleDateString()}
                        </div>
                      ) : (
                        <div className="text-sm text-slate-500">-</div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button variant="ghost" size="sm">
                          <FileText className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Send className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Edit className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="p-8 text-center text-slate-500">
              <div className="mb-4">
                <FileText className="mx-auto h-12 w-12 text-slate-300" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-2">No bills found</h3>
              <p className="text-slate-500 mb-4">
                {searchQuery || statusFilter !== 'all' 
                  ? 'No bills match your current filters.' 
                  : 'Create your first bill to get started with billing.'}
              </p>
              {!searchQuery && statusFilter === 'all' && (
                <Button className="bg-pestpro-primary text-white hover:bg-blue-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Bill
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
