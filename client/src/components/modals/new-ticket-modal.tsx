import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertTicketSchema } from "@shared/schema";
import type { Customer, Technician, ServiceType } from "@shared/schema";
import type { TicketFormData } from "@/lib/types";

const ticketFormSchema = insertTicketSchema.extend({
  scheduledDate: z.string().optional().or(z.literal("")),
  scheduledTime: z.string().optional().or(z.literal("")),
  price: z.string().optional().or(z.literal("")),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
}).transform((data) => ({
  ...data,
  scheduledDate: data.scheduledDate && data.scheduledDate !== "" ? data.scheduledDate : undefined,
  scheduledTime: data.scheduledTime && data.scheduledTime !== "" ? data.scheduledTime : undefined,
  price: data.price && data.price !== "" ? data.price : undefined,
}));

interface NewTicketModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function NewTicketModal({ open, onOpenChange }: NewTicketModalProps) {
  const { toast } = useToast();

  const form = useForm<TicketFormData>({
    resolver: zodResolver(ticketFormSchema),
    defaultValues: {
      customerId: "",
      serviceTypeId: "",
      technicianId: "",
      scheduledDate: "",
      scheduledTime: "",
      serviceAddress: "",
      description: "",
      notes: "",
      price: "",
      priority: "normal",
    },
  });

  const { data: customers } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const { data: technicians } = useQuery<Technician[]>({
    queryKey: ["/api/technicians"],
  });

  const { data: serviceTypes } = useQuery<ServiceType[]>({
    queryKey: ["/api/service-types"],
  });

  const createTicketMutation = useMutation({
    mutationFn: async (data: TicketFormData) => {
      const submitData = {
        customerId: data.customerId,
        serviceTypeId: data.serviceTypeId,
        priority: data.priority,
        status: 'pending',
        scheduledDate: data.scheduledDate ? new Date(data.scheduledDate) : undefined,
        scheduledTime: data.scheduledTime || undefined,
        price: data.price ? parseFloat(data.price) : undefined,
        technicianId: data.technicianId === "unassigned" ? undefined : data.technicianId || undefined,
        serviceAddress: data.serviceAddress || undefined,
        description: data.description || undefined,
        notes: data.notes || undefined,
      };
      
      // Remove undefined values
      const cleanedData = Object.fromEntries(
        Object.entries(submitData).filter(([_, value]) => value !== undefined)
      );
      
      return await apiRequest('POST', '/api/tickets', cleanedData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tickets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Ticket created",
        description: "The service ticket has been successfully created.",
      });
      form.reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create ticket: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: TicketFormData) => {
    createTicketMutation.mutate(data);
  };

  const selectedCustomer = customers?.find(c => c.id === form.watch("customerId"));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Service Ticket</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="customerId">Customer *</Label>
              <Select
                value={form.watch("customerId")}
                onValueChange={(value) => form.setValue("customerId", value)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select a customer..." />
                </SelectTrigger>
                <SelectContent>
                  {customers?.map((customer) => (
                    <SelectItem key={customer.id} value={customer.id}>
                      {customer.name} - {customer.customerType}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.customerId && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.customerId.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="serviceTypeId">Service Type *</Label>
              <Select
                value={form.watch("serviceTypeId")}
                onValueChange={(value) => form.setValue("serviceTypeId", value)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select service type..." />
                </SelectTrigger>
                <SelectContent>
                  {serviceTypes?.map((serviceType) => (
                    <SelectItem key={serviceType.id} value={serviceType.id}>
                      {serviceType.name}
                      {serviceType.defaultPrice && ` - $${serviceType.defaultPrice}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.serviceTypeId && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.serviceTypeId.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="scheduledDate">Scheduled Date</Label>
              <Input
                id="scheduledDate"
                type="date"
                {...form.register("scheduledDate")}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="scheduledTime">Scheduled Time</Label>
              <Input
                id="scheduledTime"
                type="time"
                {...form.register("scheduledTime")}
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="technicianId">Assign to Technician</Label>
              <Select
                value={form.watch("technicianId")}
                onValueChange={(value) => form.setValue("technicianId", value)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select technician..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {technicians?.map((technician) => (
                    <SelectItem key={technician.id} value={technician.id}>
                      {technician.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={form.watch("priority")}
                onValueChange={(value: 'low' | 'normal' | 'high' | 'urgent') => form.setValue("priority", value)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="serviceAddress">Service Address</Label>
            <Input
              id="serviceAddress"
              {...form.register("serviceAddress")}
              className="mt-1"
              placeholder={selectedCustomer ? `Default: ${selectedCustomer.address}, ${selectedCustomer.city}, ${selectedCustomer.state}` : "Enter service address if different from customer address"}
            />
            <p className="text-sm text-slate-500 mt-1">
              Leave blank to use customer's default address
            </p>
          </div>

          <div>
            <Label htmlFor="price">Service Price</Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              min="0"
              {...form.register("price")}
              className="mt-1"
              placeholder="0.00"
            />
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...form.register("description")}
              className="mt-1"
              rows={3}
              placeholder="Describe the service requirements..."
            />
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              {...form.register("notes")}
              className="mt-1"
              rows={3}
              placeholder="Additional notes about the service..."
            />
          </div>

          <div className="flex justify-end space-x-4 pt-4 border-t border-slate-200">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createTicketMutation.isPending}
              className="bg-pestpro-primary text-white hover:bg-blue-700"
            >
              {createTicketMutation.isPending ? "Creating..." : "Create Ticket"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
