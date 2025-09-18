# Overview

TeamEval is a comprehensive team project evaluation system built as a web application. It provides a structured platform for teams to submit their projects and conduct peer evaluations using standardized criteria. The system focuses on code quality, functionality, UI/UX, technical implementation, testing, and documentation assessment.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React.js with TypeScript for type safety and better development experience
- **UI Library**: Shadcn/ui components built on Radix UI primitives for accessible, customizable interface components
- **Styling**: Tailwind CSS with CSS variables for theming and responsive design
- **Routing**: Wouter for lightweight client-side routing without the overhead of React Router
- **State Management**: React Context API for authentication state and TanStack React Query for server state management
- **Form Handling**: React Hook Form with Zod for validation to ensure type-safe form management

## Backend Architecture
- **Server Framework**: Express.js with TypeScript for RESTful API endpoints
- **Database ORM**: Drizzle ORM configured for PostgreSQL with type-safe database operations
- **Authentication**: Firebase Authentication for user management and session handling
- **Real-time Features**: Firebase Firestore for real-time data synchronization across clients
- **Development Setup**: Vite for fast development server and hot module replacement

## Data Storage Solutions
- **Primary Database**: PostgreSQL (configured via Drizzle) for relational data like teams, projects, and evaluations
- **Real-time Database**: Firebase Firestore for live updates and collaborative features
- **Session Storage**: In-memory storage during development with planned migration to persistent storage
- **Schema Management**: Shared TypeScript schemas using Zod for validation across client and server

## Authentication and Authorization
- **Authentication Provider**: Firebase Authentication supporting email/password authentication
- **Authorization Pattern**: Context-based user state management with protected routes
- **Team Management**: Team-based access control where users belong to teams and can only evaluate other teams' projects
- **Session Management**: Firebase handles token refresh and session persistence automatically

## External Dependencies
- **Firebase Services**: Authentication, Firestore database, and hosting capabilities
- **Neon Database**: PostgreSQL hosting service for production database (configured in Drizzle)
- **Radix UI**: Accessible component primitives for complex UI elements like dialogs, dropdowns, and form controls
- **Lucide React**: Icon library providing consistent iconography across the application
- **TanStack Query**: Server state management for caching, background updates, and optimistic updates