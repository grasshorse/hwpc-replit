import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const customers = pgTable("customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  address: text("address").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  zipCode: text("zip_code").notNull(),
  customerType: text("customer_type").notNull().default('residential'), // residential, commercial
  billingAddress: text("billing_address"),
  billingCity: text("billing_city"),
  billingState: text("billing_state"),
  billingZipCode: text("billing_zip_code"),
  notes: text("notes"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const technicians = pgTable("technicians", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const serviceTypes = pgTable("service_types", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  defaultPrice: decimal("default_price", { precision: 10, scale: 2 }),
  isActive: boolean("is_active").notNull().default(true),
});

export const tickets = pgTable("tickets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ticketNumber: text("ticket_number").notNull().unique(),
  customerId: varchar("customer_id").notNull().references(() => customers.id),
  serviceTypeId: varchar("service_type_id").notNull().references(() => serviceTypes.id),
  technicianId: varchar("technician_id").references(() => technicians.id),
  status: text("status").notNull().default('pending'), // pending, scheduled, in_progress, completed, cancelled
  priority: text("priority").notNull().default('normal'), // low, normal, high, urgent
  scheduledDate: timestamp("scheduled_date"),
  scheduledTime: text("scheduled_time"),
  completedAt: timestamp("completed_at"),
  serviceAddress: text("service_address"),
  description: text("description"),
  notes: text("notes"),
  price: decimal("price", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const routes = pgTable("routes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  technicianId: varchar("technician_id").notNull().references(() => technicians.id),
  date: timestamp("date").notNull(),
  status: text("status").notNull().default('scheduled'), // scheduled, active, completed
  estimatedDuration: integer("estimated_duration"), // in minutes
  actualStartTime: timestamp("actual_start_time"),
  actualEndTime: timestamp("actual_end_time"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const routeTickets = pgTable("route_tickets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  routeId: varchar("route_id").notNull().references(() => routes.id, { onDelete: 'cascade' }),
  ticketId: varchar("ticket_id").notNull().references(() => tickets.id, { onDelete: 'cascade' }),
  orderIndex: integer("order_index").notNull(),
  estimatedArrival: timestamp("estimated_arrival"),
  actualArrival: timestamp("actual_arrival"),
});

export const bills = pgTable("bills", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  billNumber: text("bill_number").notNull().unique(),
  customerId: varchar("customer_id").notNull().references(() => customers.id),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default('pending'), // pending, sent, paid, overdue
  dueDate: timestamp("due_date"),
  paidDate: timestamp("paid_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const billItems = pgTable("bill_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  billId: varchar("bill_id").notNull().references(() => bills.id, { onDelete: 'cascade' }),
  ticketId: varchar("ticket_id").references(() => tickets.id),
  description: text("description").notNull(),
  quantity: integer("quantity").notNull().default(1),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
});

// Relations
export const customersRelations = relations(customers, ({ many }) => ({
  tickets: many(tickets),
  bills: many(bills),
}));

export const techniciansRelations = relations(technicians, ({ many }) => ({
  tickets: many(tickets),
  routes: many(routes),
}));

export const serviceTypesRelations = relations(serviceTypes, ({ many }) => ({
  tickets: many(tickets),
}));

export const ticketsRelations = relations(tickets, ({ one, many }) => ({
  customer: one(customers, {
    fields: [tickets.customerId],
    references: [customers.id],
  }),
  technician: one(technicians, {
    fields: [tickets.technicianId],
    references: [technicians.id],
  }),
  serviceType: one(serviceTypes, {
    fields: [tickets.serviceTypeId],
    references: [serviceTypes.id],
  }),
  routeTickets: many(routeTickets),
  billItems: many(billItems),
}));

export const routesRelations = relations(routes, ({ one, many }) => ({
  technician: one(technicians, {
    fields: [routes.technicianId],
    references: [technicians.id],
  }),
  routeTickets: many(routeTickets),
}));

export const routeTicketsRelations = relations(routeTickets, ({ one }) => ({
  route: one(routes, {
    fields: [routeTickets.routeId],
    references: [routes.id],
  }),
  ticket: one(tickets, {
    fields: [routeTickets.ticketId],
    references: [tickets.id],
  }),
}));

export const billsRelations = relations(bills, ({ one, many }) => ({
  customer: one(customers, {
    fields: [bills.customerId],
    references: [customers.id],
  }),
  billItems: many(billItems),
}));

export const billItemsRelations = relations(billItems, ({ one }) => ({
  bill: one(bills, {
    fields: [billItems.billId],
    references: [bills.id],
  }),
  ticket: one(tickets, {
    fields: [billItems.ticketId],
    references: [tickets.id],
  }),
}));

// Insert schemas
export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTechnicianSchema = createInsertSchema(technicians).omit({
  id: true,
  createdAt: true,
});

export const insertServiceTypeSchema = createInsertSchema(serviceTypes).omit({
  id: true,
});

export const insertTicketSchema = createInsertSchema(tickets).omit({
  id: true,
  ticketNumber: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  scheduledDate: z.coerce.date().optional(),
  price: z.coerce.number().optional(),
});

export const insertRouteSchema = createInsertSchema(routes).omit({
  id: true,
  createdAt: true,
});

export const insertBillSchema = createInsertSchema(bills).omit({
  id: true,
  billNumber: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;

export type Technician = typeof technicians.$inferSelect;
export type InsertTechnician = z.infer<typeof insertTechnicianSchema>;

export type ServiceType = typeof serviceTypes.$inferSelect;
export type InsertServiceType = z.infer<typeof insertServiceTypeSchema>;

export type Ticket = typeof tickets.$inferSelect;
export type InsertTicket = z.infer<typeof insertTicketSchema>;

export type Route = typeof routes.$inferSelect;
export type InsertRoute = z.infer<typeof insertRouteSchema>;

export type RouteTicket = typeof routeTickets.$inferSelect;

export type Bill = typeof bills.$inferSelect;
export type InsertBill = z.infer<typeof insertBillSchema>;

export type BillItem = typeof billItems.$inferSelect;

// Extended types for API responses
export type TicketWithRelations = Ticket & {
  customer: Customer;
  technician?: Technician;
  serviceType: ServiceType;
};

export type RouteWithRelations = Route & {
  technician: Technician;
  routeTickets: (RouteTicket & {
    ticket: TicketWithRelations;
  })[];
};

export type BillWithRelations = Bill & {
  customer: Customer;
  billItems: (BillItem & {
    ticket?: Ticket;
  })[];
};
