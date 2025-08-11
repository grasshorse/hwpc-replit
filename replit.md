# Overview

PestPro is a comprehensive pest control management system designed for professional pest control companies. The application provides a complete business management solution with customer relationship management, service ticket tracking, route optimization, billing capabilities, and comprehensive reporting features. Built as a full-stack web application, it enables pest control businesses to efficiently manage their operations from customer onboarding through service delivery and billing.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The frontend is built using React with TypeScript, employing a modern component-based architecture. The application uses Vite as the build tool for fast development and optimized production builds. State management is handled through TanStack Query for server state and React's built-in hooks for local state. The UI is constructed using shadcn/ui components built on top of Radix UI primitives, providing accessible and customizable interface elements. Styling is implemented with Tailwind CSS using a custom design system with CSS custom properties for theming.

## Backend Architecture
The backend follows a RESTful API design using Express.js with TypeScript. The server implements a layered architecture with route handlers, storage abstraction layer, and database access. All API endpoints are organized under the `/api` prefix with resource-based routing for customers, tickets, technicians, routes, and billing. The storage layer provides a clean interface for database operations, abstracting the specific database implementation details from the route handlers.

## Database Design
The system uses PostgreSQL as the primary database with Drizzle ORM for type-safe database operations. The schema includes core entities: customers, technicians, service types, tickets, routes, and billing. Relationships are properly established with foreign keys, supporting complex queries for route assignments, ticket tracking, and financial reporting. Database migrations are managed through Drizzle Kit, ensuring consistent schema evolution across environments.

## Authentication & Authorization
Currently, the application appears to be designed for internal use without complex authentication mechanisms. The system relies on session-based authentication using PostgreSQL session storage with the `connect-pg-simple` package. All API routes assume authenticated access and include credential handling for secure communication.

## Component Organization
The frontend follows a well-structured component hierarchy with reusable UI components in `/components/ui`, business logic components in `/components`, and page-level components in `/pages`. Modal components handle form interactions for creating new records, while the layout components provide consistent navigation and header functionality. The application uses Wouter for client-side routing, providing a lightweight navigation solution.

## Data Flow & State Management
Server state is managed through TanStack Query, providing caching, background updates, and optimistic updates. Form state is handled using React Hook Form with Zod validation schemas, ensuring type safety from frontend to backend. The application implements real-time updates through query invalidation patterns, keeping the UI synchronized with backend changes.

# External Dependencies

## Database & ORM
- **PostgreSQL**: Primary database using Neon's serverless PostgreSQL service
- **Drizzle ORM**: Type-safe database operations with schema validation
- **Drizzle Kit**: Database migration management and schema generation

## UI Framework & Styling
- **React**: Frontend framework with TypeScript support
- **Vite**: Build tool and development server
- **Tailwind CSS**: Utility-first CSS framework with custom design tokens
- **shadcn/ui**: Component library built on Radix UI primitives
- **Radix UI**: Accessible component primitives for dialogs, dropdowns, and form elements

## Form Management & Validation
- **React Hook Form**: Form state management and validation
- **Zod**: Schema validation for type safety across frontend and backend
- **@hookform/resolvers**: Integration between React Hook Form and Zod

## State Management & API
- **TanStack Query**: Server state management with caching and synchronization
- **Express.js**: Backend web framework for RESTful API
- **Wouter**: Lightweight client-side routing

## Development & Deployment
- **TypeScript**: Type safety across the entire application stack
- **ESBuild**: Fast bundling for production builds
- **PostCSS**: CSS processing with Autoprefixer
- **Replit**: Development environment with integrated deployment

## Session & Security
- **connect-pg-simple**: PostgreSQL session store for Express sessions
- **ws**: WebSocket support for Neon database connections

## Utilities & Helpers
- **date-fns**: Date manipulation and formatting
- **clsx & class-variance-authority**: Dynamic className generation
- **cmdk**: Command palette functionality
- **Recharts**: Charts and data visualization components