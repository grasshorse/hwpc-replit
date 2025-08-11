import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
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
import { Checkbox } from "@/components/ui/checkbox";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertCustomerSchema } from "@shared/schema";
import type { CustomerFormData } from "@/lib/types";

const customerFormSchema = insertCustomerSchema.extend({
  customerType: z.enum(['residential', 'commercial']).default('residential'),
});

interface NewCustomerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function NewCustomerModal({ open, onOpenChange }: NewCustomerModalProps) {
  const [useSeparateBilling, setUseSeparateBilling] = useState(false);
  const { toast } = useToast();

  const form = useForm<CustomerFormData>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      customerType: "residential",
      billingAddress: "",
      billingCity: "",
      billingState: "",
      billingZipCode: "",
      notes: "",
    },
  });

  const createCustomerMutation = useMutation({
    mutationFn: async (data: CustomerFormData) => {
      return await apiRequest('POST', '/api/customers', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Customer created",
        description: "The customer has been successfully created.",
      });
      form.reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create customer: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CustomerFormData) => {
    const submitData = {
      ...data,
      // Only include billing address if separate billing is enabled
      ...(useSeparateBilling ? {} : {
        billingAddress: undefined,
        billingCity: undefined,
        billingState: undefined,
        billingZipCode: undefined,
      })
    };
    createCustomerMutation.mutate(submitData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New Customer</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Customer Name *</Label>
              <Input
                id="name"
                {...form.register("name")}
                className="mt-1"
                placeholder="Enter customer name"
              />
              {form.formState.errors.name && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.name.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="customerType">Customer Type</Label>
              <Select
                value={form.watch("customerType")}
                onValueChange={(value: 'residential' | 'commercial') => form.setValue("customerType", value)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="residential">Residential</SelectItem>
                  <SelectItem value="commercial">Commercial</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                {...form.register("email")}
                className="mt-1"
                placeholder="customer@example.com"
              />
            </div>

            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                type="tel"
                {...form.register("phone")}
                className="mt-1"
                placeholder="(555) 123-4567"
              />
            </div>
          </div>

          {/* Service Address */}
          <div>
            <Label htmlFor="address">Service Address *</Label>
            <Input
              id="address"
              {...form.register("address")}
              className="mt-1"
              placeholder="Street address"
            />
            {form.formState.errors.address && (
              <p className="text-sm text-red-600 mt-1">{form.formState.errors.address.message}</p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="city">City *</Label>
              <Input
                id="city"
                {...form.register("city")}
                className="mt-1"
                placeholder="City"
              />
              {form.formState.errors.city && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.city.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="state">State *</Label>
              <Input
                id="state"
                {...form.register("state")}
                className="mt-1"
                placeholder="State"
              />
              {form.formState.errors.state && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.state.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="zipCode">ZIP Code *</Label>
              <Input
                id="zipCode"
                {...form.register("zipCode")}
                className="mt-1"
                placeholder="12345"
              />
              {form.formState.errors.zipCode && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.zipCode.message}</p>
              )}
            </div>
          </div>

          {/* Separate Billing Address */}
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="useSeparateBilling"
              checked={useSeparateBilling}
              onCheckedChange={(checked) => setUseSeparateBilling(!!checked)}
            />
            <Label htmlFor="useSeparateBilling" className="text-sm">
              Use separate billing address
            </Label>
          </div>

          {useSeparateBilling && (
            <div className="space-y-4 p-4 bg-slate-50 rounded-lg">
              <div>
                <Label htmlFor="billingAddress">Billing Address</Label>
                <Input
                  id="billingAddress"
                  {...form.register("billingAddress")}
                  className="mt-1"
                  placeholder="Billing street address"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="billingCity">City</Label>
                  <Input
                    id="billingCity"
                    {...form.register("billingCity")}
                    className="mt-1"
                    placeholder="City"
                  />
                </div>

                <div>
                  <Label htmlFor="billingState">State</Label>
                  <Input
                    id="billingState"
                    {...form.register("billingState")}
                    className="mt-1"
                    placeholder="State"
                  />
                </div>

                <div>
                  <Label htmlFor="billingZipCode">ZIP Code</Label>
                  <Input
                    id="billingZipCode"
                    {...form.register("billingZipCode")}
                    className="mt-1"
                    placeholder="12345"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              {...form.register("notes")}
              className="mt-1"
              rows={3}
              placeholder="Additional notes about the customer..."
            />
          </div>

          {/* Actions */}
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
              disabled={createCustomerMutation.isPending}
              className="bg-pestpro-primary text-white hover:bg-blue-700"
            >
              {createCustomerMutation.isPending ? "Creating..." : "Create Customer"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
