import { 
  customers, technicians, serviceTypes, tickets, routes, routeTickets, bills, billItems,
  type Customer, type InsertCustomer, type Technician, type InsertTechnician,
  type ServiceType, type InsertServiceType, type Ticket, type InsertTicket,
  type Route, type InsertRoute, type Bill, type InsertBill,
  type TicketWithRelations, type RouteWithRelations, type BillWithRelations
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, and, or, gte, lte, count, sql } from "drizzle-orm";

export interface IStorage {
  // Customers
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, customer: Partial<InsertCustomer>): Promise<Customer>;
  deleteCustomer(id: string): Promise<void>;
  searchCustomers(query: string): Promise<Customer[]>;

  // Technicians
  getTechnicians(): Promise<Technician[]>;
  getTechnician(id: string): Promise<Technician | undefined>;
  createTechnician(technician: InsertTechnician): Promise<Technician>;
  updateTechnician(id: string, technician: Partial<InsertTechnician>): Promise<Technician>;
  
  // Service Types
  getServiceTypes(): Promise<ServiceType[]>;
  createServiceType(serviceType: InsertServiceType): Promise<ServiceType>;
  
  // Tickets
  getTickets(): Promise<TicketWithRelations[]>;
  getTicket(id: string): Promise<TicketWithRelations | undefined>;
  getTicketsByCustomer(customerId: string): Promise<TicketWithRelations[]>;
  getTicketsByTechnician(technicianId: string): Promise<TicketWithRelations[]>;
  getTicketsByStatus(status: string): Promise<TicketWithRelations[]>;
  getTicketsByDateRange(startDate: Date, endDate: Date): Promise<TicketWithRelations[]>;
  createTicket(ticket: InsertTicket): Promise<Ticket>;
  updateTicket(id: string, ticket: Partial<InsertTicket>): Promise<Ticket>;
  deleteTicket(id: string): Promise<void>;
  
  // Routes
  getRoutes(): Promise<RouteWithRelations[]>;
  getRoute(id: string): Promise<RouteWithRelations | undefined>;
  getRoutesByTechnician(technicianId: string): Promise<RouteWithRelations[]>;
  getRoutesByDate(date: Date): Promise<RouteWithRelations[]>;
  createRoute(route: InsertRoute): Promise<Route>;
  updateRoute(id: string, route: Partial<InsertRoute>): Promise<Route>;
  addTicketToRoute(routeId: string, ticketId: string, orderIndex: number): Promise<void>;
  removeTicketFromRoute(routeId: string, ticketId: string): Promise<void>;
  
  // Bills
  getBills(): Promise<BillWithRelations[]>;
  getBill(id: string): Promise<BillWithRelations | undefined>;
  getBillsByCustomer(customerId: string): Promise<BillWithRelations[]>;
  createBill(bill: InsertBill, items: { ticketId?: string; description: string; quantity: number; unitPrice: number; totalPrice: number; }[]): Promise<Bill>;
  updateBill(id: string, bill: Partial<InsertBill>): Promise<Bill>;
  
  // Dashboard stats
  getDashboardStats(): Promise<{
    activeCustomers: number;
    pendingTickets: number;
    completedToday: number;
    monthlyRevenue: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // Customers
  async getCustomers(): Promise<Customer[]> {
    return await db.select().from(customers).where(eq(customers.isActive, true)).orderBy(asc(customers.name));
  }

  async getCustomer(id: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer || undefined;
  }

  async createCustomer(insertCustomer: InsertCustomer): Promise<Customer> {
    const [customer] = await db.insert(customers).values(insertCustomer).returning();
    return customer;
  }

  async updateCustomer(id: string, insertCustomer: Partial<InsertCustomer>): Promise<Customer> {
    const [customer] = await db
      .update(customers)
      .set({ ...insertCustomer, updatedAt: new Date() })
      .where(eq(customers.id, id))
      .returning();
    return customer;
  }

  async deleteCustomer(id: string): Promise<void> {
    await db.update(customers).set({ isActive: false }).where(eq(customers.id, id));
  }

  async searchCustomers(query: string): Promise<Customer[]> {
    return await db
      .select()
      .from(customers)
      .where(
        and(
          eq(customers.isActive, true),
          or(
            sql`${customers.name} ILIKE ${`%${query}%`}`,
            sql`${customers.email} ILIKE ${`%${query}%`}`,
            sql`${customers.phone} ILIKE ${`%${query}%`}`,
            sql`${customers.address} ILIKE ${`%${query}%`}`
          )
        )
      )
      .orderBy(asc(customers.name));
  }

  // Technicians
  async getTechnicians(): Promise<Technician[]> {
    return await db.select().from(technicians).where(eq(technicians.isActive, true)).orderBy(asc(technicians.name));
  }

  async getTechnician(id: string): Promise<Technician | undefined> {
    const [technician] = await db.select().from(technicians).where(eq(technicians.id, id));
    return technician || undefined;
  }

  async createTechnician(insertTechnician: InsertTechnician): Promise<Technician> {
    const [technician] = await db.insert(technicians).values(insertTechnician).returning();
    return technician;
  }

  async updateTechnician(id: string, insertTechnician: Partial<InsertTechnician>): Promise<Technician> {
    const [technician] = await db
      .update(technicians)
      .set(insertTechnician)
      .where(eq(technicians.id, id))
      .returning();
    return technician;
  }

  // Service Types
  async getServiceTypes(): Promise<ServiceType[]> {
    return await db.select().from(serviceTypes).where(eq(serviceTypes.isActive, true)).orderBy(asc(serviceTypes.name));
  }

  async createServiceType(insertServiceType: InsertServiceType): Promise<ServiceType> {
    const [serviceType] = await db.insert(serviceTypes).values(insertServiceType).returning();
    return serviceType;
  }

  // Tickets
  async getTickets(): Promise<TicketWithRelations[]> {
    return await db
      .select()
      .from(tickets)
      .leftJoin(customers, eq(tickets.customerId, customers.id))
      .leftJoin(technicians, eq(tickets.technicianId, technicians.id))
      .leftJoin(serviceTypes, eq(tickets.serviceTypeId, serviceTypes.id))
      .orderBy(desc(tickets.createdAt))
      .then(rows => rows.map(row => ({
        ...row.tickets,
        customer: row.customers!,
        technician: row.technicians || undefined,
        serviceType: row.service_types!,
      })));
  }

  async getTicket(id: string): Promise<TicketWithRelations | undefined> {
    const rows = await db
      .select()
      .from(tickets)
      .leftJoin(customers, eq(tickets.customerId, customers.id))
      .leftJoin(technicians, eq(tickets.technicianId, technicians.id))
      .leftJoin(serviceTypes, eq(tickets.serviceTypeId, serviceTypes.id))
      .where(eq(tickets.id, id));
    
    if (rows.length === 0) return undefined;
    
    const row = rows[0];
    return {
      ...row.tickets,
      customer: row.customers!,
      technician: row.technicians || undefined,
      serviceType: row.service_types!,
    };
  }

  async getTicketsByCustomer(customerId: string): Promise<TicketWithRelations[]> {
    return await db
      .select()
      .from(tickets)
      .leftJoin(customers, eq(tickets.customerId, customers.id))
      .leftJoin(technicians, eq(tickets.technicianId, technicians.id))
      .leftJoin(serviceTypes, eq(tickets.serviceTypeId, serviceTypes.id))
      .where(eq(tickets.customerId, customerId))
      .orderBy(desc(tickets.createdAt))
      .then(rows => rows.map(row => ({
        ...row.tickets,
        customer: row.customers!,
        technician: row.technicians || undefined,
        serviceType: row.service_types!,
      })));
  }

  async getTicketsByTechnician(technicianId: string): Promise<TicketWithRelations[]> {
    return await db
      .select()
      .from(tickets)
      .leftJoin(customers, eq(tickets.customerId, customers.id))
      .leftJoin(technicians, eq(tickets.technicianId, technicians.id))
      .leftJoin(serviceTypes, eq(tickets.serviceTypeId, serviceTypes.id))
      .where(eq(tickets.technicianId, technicianId))
      .orderBy(desc(tickets.createdAt))
      .then(rows => rows.map(row => ({
        ...row.tickets,
        customer: row.customers!,
        technician: row.technicians || undefined,
        serviceType: row.service_types!,
      })));
  }

  async getTicketsByStatus(status: string): Promise<TicketWithRelations[]> {
    return await db
      .select()
      .from(tickets)
      .leftJoin(customers, eq(tickets.customerId, customers.id))
      .leftJoin(technicians, eq(tickets.technicianId, technicians.id))
      .leftJoin(serviceTypes, eq(tickets.serviceTypeId, serviceTypes.id))
      .where(eq(tickets.status, status))
      .orderBy(desc(tickets.createdAt))
      .then(rows => rows.map(row => ({
        ...row.tickets,
        customer: row.customers!,
        technician: row.technicians || undefined,
        serviceType: row.service_types!,
      })));
  }

  async getTicketsByDateRange(startDate: Date, endDate: Date): Promise<TicketWithRelations[]> {
    return await db
      .select()
      .from(tickets)
      .leftJoin(customers, eq(tickets.customerId, customers.id))
      .leftJoin(technicians, eq(tickets.technicianId, technicians.id))
      .leftJoin(serviceTypes, eq(tickets.serviceTypeId, serviceTypes.id))
      .where(and(
        gte(tickets.scheduledDate, startDate),
        lte(tickets.scheduledDate, endDate)
      ))
      .orderBy(desc(tickets.createdAt))
      .then(rows => rows.map(row => ({
        ...row.tickets,
        customer: row.customers!,
        technician: row.technicians || undefined,
        serviceType: row.service_types!,
      })));
  }

  async createTicket(insertTicket: InsertTicket): Promise<Ticket> {
    // Generate ticket number
    const ticketCount = await db.select({ count: count() }).from(tickets);
    const ticketNumber = `TK-${new Date().getFullYear()}-${String(ticketCount[0].count + 1).padStart(4, '0')}`;
    
    const [ticket] = await db
      .insert(tickets)
      .values({ ...insertTicket, ticketNumber })
      .returning();
    return ticket;
  }

  async updateTicket(id: string, insertTicket: Partial<InsertTicket>): Promise<Ticket> {
    const [ticket] = await db
      .update(tickets)
      .set({ ...insertTicket, updatedAt: new Date() })
      .where(eq(tickets.id, id))
      .returning();
    return ticket;
  }

  async deleteTicket(id: string): Promise<void> {
    await db.delete(tickets).where(eq(tickets.id, id));
  }

  // Routes
  async getRoutes(): Promise<RouteWithRelations[]> {
    const routesData = await db
      .select()
      .from(routes)
      .leftJoin(technicians, eq(routes.technicianId, technicians.id))
      .orderBy(desc(routes.date));

    const routeIds = routesData.map(r => r.routes.id);
    
    const routeTicketsData = await db
      .select()
      .from(routeTickets)
      .leftJoin(tickets, eq(routeTickets.ticketId, tickets.id))
      .leftJoin(customers, eq(tickets.customerId, customers.id))
      .leftJoin(serviceTypes, eq(tickets.serviceTypeId, serviceTypes.id))
      .where(sql`${routeTickets.routeId} = ANY(${routeIds})`)
      .orderBy(asc(routeTickets.orderIndex));

    return routesData.map(row => ({
      ...row.routes,
      technician: row.technicians!,
      routeTickets: routeTicketsData
        .filter(rt => rt.route_tickets.routeId === row.routes.id)
        .map(rt => ({
          ...rt.route_tickets,
          ticket: {
            ...rt.tickets!,
            customer: rt.customers!,
            serviceType: rt.service_types!,
            technician: undefined,
          }
        }))
    }));
  }

  async getRoute(id: string): Promise<RouteWithRelations | undefined> {
    const routeData = await db
      .select()
      .from(routes)
      .leftJoin(technicians, eq(routes.technicianId, technicians.id))
      .where(eq(routes.id, id));

    if (routeData.length === 0) return undefined;

    const routeTicketsData = await db
      .select()
      .from(routeTickets)
      .leftJoin(tickets, eq(routeTickets.ticketId, tickets.id))
      .leftJoin(customers, eq(tickets.customerId, customers.id))
      .leftJoin(serviceTypes, eq(tickets.serviceTypeId, serviceTypes.id))
      .where(eq(routeTickets.routeId, id))
      .orderBy(asc(routeTickets.orderIndex));

    const row = routeData[0];
    return {
      ...row.routes,
      technician: row.technicians!,
      routeTickets: routeTicketsData.map(rt => ({
        ...rt.route_tickets,
        ticket: {
          ...rt.tickets!,
          customer: rt.customers!,
          serviceType: rt.service_types!,
          technician: undefined,
        }
      }))
    };
  }

  async getRoutesByTechnician(technicianId: string): Promise<RouteWithRelations[]> {
    // Implementation similar to getRoutes but filtered by technicianId
    const routesData = await db
      .select()
      .from(routes)
      .leftJoin(technicians, eq(routes.technicianId, technicians.id))
      .where(eq(routes.technicianId, technicianId))
      .orderBy(desc(routes.date));

    // Similar implementation for route tickets...
    return routesData.map(row => ({
      ...row.routes,
      technician: row.technicians!,
      routeTickets: []
    }));
  }

  async getRoutesByDate(date: Date): Promise<RouteWithRelations[]> {
    const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const endOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);

    const routesData = await db
      .select()
      .from(routes)
      .leftJoin(technicians, eq(routes.technicianId, technicians.id))
      .where(and(
        gte(routes.date, startOfDay),
        lte(routes.date, endOfDay)
      ))
      .orderBy(asc(routes.date));

    return routesData.map(row => ({
      ...row.routes,
      technician: row.technicians!,
      routeTickets: []
    }));
  }

  async createRoute(insertRoute: InsertRoute): Promise<Route> {
    const [route] = await db.insert(routes).values(insertRoute).returning();
    return route;
  }

  async updateRoute(id: string, insertRoute: Partial<InsertRoute>): Promise<Route> {
    const [route] = await db
      .update(routes)
      .set(insertRoute)
      .where(eq(routes.id, id))
      .returning();
    return route;
  }

  async addTicketToRoute(routeId: string, ticketId: string, orderIndex: number): Promise<void> {
    await db.insert(routeTickets).values({
      routeId,
      ticketId,
      orderIndex
    });
  }

  async removeTicketFromRoute(routeId: string, ticketId: string): Promise<void> {
    await db.delete(routeTickets).where(
      and(
        eq(routeTickets.routeId, routeId),
        eq(routeTickets.ticketId, ticketId)
      )
    );
  }

  // Bills
  async getBills(): Promise<BillWithRelations[]> {
    const billsData = await db
      .select()
      .from(bills)
      .leftJoin(customers, eq(bills.customerId, customers.id))
      .orderBy(desc(bills.createdAt));

    const billIds = billsData.map(b => b.bills.id);
    
    const billItemsData = await db
      .select()
      .from(billItems)
      .leftJoin(tickets, eq(billItems.ticketId, tickets.id))
      .where(sql`${billItems.billId} = ANY(${billIds})`);

    return billsData.map(row => ({
      ...row.bills,
      customer: row.customers!,
      billItems: billItemsData
        .filter(bi => bi.bill_items.billId === row.bills.id)
        .map(bi => ({
          ...bi.bill_items,
          ticket: bi.tickets || undefined,
        }))
    }));
  }

  async getBill(id: string): Promise<BillWithRelations | undefined> {
    const billData = await db
      .select()
      .from(bills)
      .leftJoin(customers, eq(bills.customerId, customers.id))
      .where(eq(bills.id, id));

    if (billData.length === 0) return undefined;

    const billItemsData = await db
      .select()
      .from(billItems)
      .leftJoin(tickets, eq(billItems.ticketId, tickets.id))
      .where(eq(billItems.billId, id));

    const row = billData[0];
    return {
      ...row.bills,
      customer: row.customers!,
      billItems: billItemsData.map(bi => ({
        ...bi.bill_items,
        ticket: bi.tickets || undefined,
      }))
    };
  }

  async getBillsByCustomer(customerId: string): Promise<BillWithRelations[]> {
    const billsData = await db
      .select()
      .from(bills)
      .leftJoin(customers, eq(bills.customerId, customers.id))
      .where(eq(bills.customerId, customerId))
      .orderBy(desc(bills.createdAt));

    return billsData.map(row => ({
      ...row.bills,
      customer: row.customers!,
      billItems: []
    }));
  }

  async createBill(insertBill: InsertBill, items: { ticketId?: string; description: string; quantity: number; unitPrice: number; totalPrice: number; }[]): Promise<Bill> {
    // Generate bill number
    const billCount = await db.select({ count: count() }).from(bills);
    const billNumber = `BILL-${new Date().getFullYear()}-${String(billCount[0].count + 1).padStart(4, '0')}`;
    
    const [bill] = await db
      .insert(bills)
      .values({ ...insertBill, billNumber })
      .returning();

    // Insert bill items
    if (items.length > 0) {
      await db.insert(billItems).values(
        items.map(item => ({
          billId: bill.id,
          ticketId: item.ticketId,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice.toString(),
          totalPrice: item.totalPrice.toString()
        }))
      );
    }

    return bill;
  }

  async updateBill(id: string, insertBill: Partial<InsertBill>): Promise<Bill> {
    const [bill] = await db
      .update(bills)
      .set({ ...insertBill, updatedAt: new Date() })
      .where(eq(bills.id, id))
      .returning();
    return bill;
  }

  // Dashboard stats
  async getDashboardStats(): Promise<{
    activeCustomers: number;
    pendingTickets: number;
    completedToday: number;
    monthlyRevenue: number;
  }> {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [activeCustomersResult] = await db
      .select({ count: count() })
      .from(customers)
      .where(eq(customers.isActive, true));

    const [pendingTicketsResult] = await db
      .select({ count: count() })
      .from(tickets)
      .where(eq(tickets.status, 'pending'));

    const [completedTodayResult] = await db
      .select({ count: count() })
      .from(tickets)
      .where(
        and(
          eq(tickets.status, 'completed'),
          gte(tickets.completedAt, startOfDay),
          lte(tickets.completedAt, endOfDay)
        )
      );

    const [monthlyRevenueResult] = await db
      .select({ 
        total: sql<string>`COALESCE(SUM(${bills.totalAmount}), 0)` 
      })
      .from(bills)
      .where(
        and(
          eq(bills.status, 'paid'),
          gte(bills.paidDate, startOfMonth)
        )
      );

    return {
      activeCustomers: activeCustomersResult.count,
      pendingTickets: pendingTicketsResult.count,
      completedToday: completedTodayResult.count,
      monthlyRevenue: parseFloat(monthlyRevenueResult.total || '0'),
    };
  }
}

export const storage = new DatabaseStorage();
