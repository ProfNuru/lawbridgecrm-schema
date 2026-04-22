import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Users table - synced from Clerk for email access
  users: defineTable({
    clerkId: v.string(), // Clerk user ID
    email: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    fullName: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    phone: v.optional(v.string()), // Added for direct SMS notifications (bypassing Clerk)
    orgIds: v.optional(v.array(v.string())), // Organizations user belongs to
    updatedAt: v.number(),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_email", ["email"]),

  // Clients table - stores individual and corporate clients
  clients: defineTable({
    orgId: v.string(), // Clerk organization ID for multi-tenancy
    name: v.string(),
    type: v.union(v.literal("Individual"), v.literal("Corporate")),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    status: v.union(v.literal("Active"), v.literal("Inactive")),
    notes: v.optional(v.string()),
    // Corporate specific fields
    companyRegistration: v.optional(v.string()),
    contactPerson: v.optional(v.string()),
    // Individual specific fields
    dateOfBirth: v.optional(v.string()),
    occupation: v.optional(v.string()),
    // Attorney assignment
    assignedAttorney: v.optional(v.string()), // Primary attorney username (legacy)
    assignedAttorneyId: v.optional(v.string()), // Primary attorney Clerk user ID
    sharedWith: v.optional(v.array(v.string())), // Array of attorney usernames (legacy)
    sharedWithIds: v.optional(v.array(v.string())), // Array of attorney Clerk user IDs
    // Document verification status
    verificationStatus: v.optional(v.union(
      v.literal("Pending"),
      v.literal("Verified")
    )), // Default: Verified for backwards compatibility
    verifiedAt: v.optional(v.number()),
    // Metadata
    createdBy: v.string(), // User ID who created
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_status", ["orgId", "status"])
    .index("by_org_type", ["orgId", "type"])
    .searchIndex("search_name", {
      searchField: "name",
      filterFields: ["orgId", "status", "type"],
    }),

  // Matters table - stores legal cases/matters
  matters: defineTable({
    orgId: v.string(),
    clientId: v.id("clients"),
    title: v.string(),
    description: v.optional(v.string()),
    type: v.string(), // Litigation, Corporate, Conveyancing, Family Law, etc.
    status: v.union(
      v.literal("Open"),
      v.literal("Pending"),
      v.literal("Document Pending"), // Waiting for required documents
      v.literal("In Court"),
      v.literal("Closed")
    ),
    reference: v.string(), // Matter reference number (e.g., M001)
    leadAttorney: v.optional(v.string()), // User name (legacy)
    leadAttorneyId: v.optional(v.string()), // Clerk user ID
    teamMembers: v.optional(v.array(v.string())), // User names (legacy)
    teamMemberIds: v.optional(v.array(v.string())), // Clerk user IDs
    openDate: v.number(),
    closeDate: v.optional(v.number()),
    // Court information
    courtName: v.optional(v.string()),
    caseNumber: v.optional(v.string()),
    // Related parties
    opposingCounsel: v.optional(v.string()),
    opposingParty: v.optional(v.string()),
    // Conflict of interest tracking
    hasConflict: v.optional(v.boolean()),
    conflictDetails: v.optional(v.string()),
    conflictWaiverDocId: v.optional(v.id("documents")),
    // Billing info
    billingType: v.optional(v.union(
      v.literal("Hourly"),
      v.literal("Fixed"),
      v.literal("Retainer"),
      v.literal("Contingency")
    )),
    estimatedValue: v.optional(v.number()),
    // Metadata
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_client", ["clientId"])
    .index("by_org_status", ["orgId", "status"])
    .index("by_org_type", ["orgId", "type"])
    .searchIndex("search_title", {
      searchField: "title",
      filterFields: ["orgId", "status", "type"],
    }),

  // Matter Notes - notes/journal entries for each matter
  matterNotes: defineTable({
    orgId: v.string(),
    matterId: v.id("matters"),
    content: v.string(),
    date: v.number(), // Date the note refers to
    createdBy: v.string(),
    createdByName: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_matter", ["matterId"])
    .index("by_org", ["orgId"])
    .index("by_matter_date", ["matterId", "date"]),

  // Leads table - prospective clients in intake pipeline
  leads: defineTable({
    orgId: v.string(),
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    source: v.string(), // Referral, Website, Walk-in, Phone, Social Media, etc.
    status: v.string(), // New, Contacted, Consultation Scheduled, etc.
    caseType: v.optional(v.string()), // Type of legal matter they're interested in
    description: v.optional(v.string()), // Brief description of their legal issue
    notes: v.optional(v.string()),
    estimatedValue: v.optional(v.number()),
    consultationDate: v.optional(v.number()),
    assignedTo: v.optional(v.string()), // User name (legacy)
    assignedToId: v.optional(v.string()), // Clerk user ID
    referredBy: v.optional(v.string()), // Who referred this lead
    lastContactDate: v.optional(v.number()),
    nextFollowUp: v.optional(v.number()),
    // If converted
    convertedToClientId: v.optional(v.id("clients")),
    conversionDate: v.optional(v.number()),
    // Metadata
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_status", ["orgId", "status"])
    .searchIndex("search_name", {
      searchField: "name",
      filterFields: ["orgId", "status", "source"],
    }),


  // Calendar Events table
  events: defineTable({
    orgId: v.string(),
    title: v.string(),
    description: v.optional(v.string()),
    type: v.optional(v.string()), // Event type - now optional
    startTime: v.number(), // Timestamp
    endTime: v.optional(v.number()),
    allDay: v.optional(v.boolean()),
    location: v.optional(v.string()),
    // Linked entities
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    // Attendees
    attendees: v.optional(v.array(v.string())),
    // Reminders (minutes before event)
    reminders: v.optional(v.array(v.number())),
    remindersSent: v.optional(v.array(v.number())), // Track which reminders have been sent
    // Notes
    notes: v.optional(v.string()),
    // Recurring
    isRecurring: v.optional(v.boolean()),
    recurrenceRule: v.optional(v.string()),
    // Metadata
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_date", ["orgId", "startTime"])
    .index("by_matter", ["matterId"])
    .index("by_client", ["clientId"]),

  // Tasks table - dedicated task management
  tasks: defineTable({
    orgId: v.string(),
    title: v.string(),
    description: v.optional(v.string()),

    // Assignment
    assignedTo: v.array(v.string()),           // User names (legacy)
    assignedToIds: v.optional(v.array(v.string())), // Clerk user IDs
    assignedToEmail: v.optional(v.array(v.string())),
    assignedBy: v.string(), // User name (legacy)
    assignedById: v.optional(v.string()), // Clerk user ID

    // Timing
    dueDate: v.number(),              // Timestamp
    reminderSent: v.optional(v.boolean()),      // 1-day reminder
    dueDateReminderSent: v.optional(v.boolean()), // Same-day reminder
    overdueReminderCount: v.optional(v.number()), // Track overdue reminders (max 7)

    // Status
    notifyEmail: v.optional(v.boolean()),
    notifySms: v.optional(v.boolean()),

    status: v.union(
      v.literal("Pending"),
      v.literal("In Progress"),
      v.literal("Completed"),
      v.literal("Cancelled")
    ),
    priority: v.union(
      v.literal("Low"),
      v.literal("Medium"),
      v.literal("High"),
      v.literal("Urgent")
    ),
    completedAt: v.optional(v.number()),
    completedBy: v.optional(v.string()), // User name (legacy)
    completedById: v.optional(v.string()), // Clerk user ID

    // Links
    clientId: v.optional(v.id("clients")),
    matterId: v.optional(v.id("matters")),
    workflowExecutionId: v.optional(v.id("workflowExecutions")),

    // Metadata
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_status", ["orgId", "status"])
    .index("by_org_assignee", ["orgId", "assignedTo"])
    .index("by_org_due_date", ["orgId", "dueDate"])
    .index("by_matter", ["matterId"])
    .index("by_client", ["clientId"]),

  // Invoices table
  invoices: defineTable({
    orgId: v.string(),
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    invoiceNumber: v.string(), // INV-2024-001
    amount: v.number(), // Total amount
    currency: v.string(), // GHS
    status: v.string(), // Draft, Sent, Paid, Pending, Overdue, Cancelled
    issueDate: v.number(),
    dueDate: v.number(),
    paidDate: v.optional(v.number()),
    description: v.optional(v.string()),
    items: v.optional(v.array(v.object({
      description: v.string(),
      quantity: v.number(),
      rate: v.number(),
      amount: v.number(),
    }))),
    // Billing details
    subtotal: v.optional(v.number()),
    taxRate: v.optional(v.number()),
    taxAmount: v.optional(v.number()),
    discount: v.optional(v.number()),
    // Notes and terms
    notes: v.optional(v.string()),
    terms: v.optional(v.string()),
    // Payment info
    paymentMethod: v.optional(v.string()),
    paymentReference: v.optional(v.string()),
    // Metadata
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_client", ["clientId"])
    .index("by_matter", ["matterId"])
    .index("by_org_status", ["orgId", "status"]),

  // Time Entries table
  timeEntries: defineTable({
    orgId: v.string(),
    matterId: v.id("matters"),
    userId: v.string(), // Clerk user ID
    userName: v.string(),
    date: v.number(),
    duration: v.number(), // In minutes
    description: v.string(),
    billable: v.boolean(),
    billed: v.optional(v.boolean()),
    invoiceId: v.optional(v.id("invoices")),
    rate: v.optional(v.number()), // Hourly rate at time of entry
    // Metadata
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_matter", ["matterId"])
    .index("by_user", ["userId"])
    .index("by_org_date", ["orgId", "date"]),

  // Documents table (files stored in Convex storage)
  documents: defineTable({
    orgId: v.string(),
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    name: v.string(),
    description: v.optional(v.string()),
    category: v.string(), // Identity Document, Engagement Letter, Court Filing, etc.
    storageId: v.optional(v.id("_storage")), // Convex storage ID
    fileUrl: v.optional(v.string()), // Fallback for external URLs
    fileType: v.optional(v.string()), // File extension or MIME type
    fileSize: v.optional(v.number()), // In bytes
    tags: v.optional(v.array(v.string())),
    // Document requirement tracking
    documentType: v.optional(v.union(
      v.literal("requirement"), // Required intake/matter document
      v.literal("case")         // Case-related document
    )),
    requirementId: v.optional(v.id("documentRequirements")), // Link to requirement config
    // Metadata
    uploadedBy: v.string(),
    uploaderName: v.string(),
    uploadedAt: v.number(),
    updatedAt: v.number(),
    // Permissions
    visibility: v.optional(v.string()), // "private" | "shared" | "org" (default: private)
    sharedWith: v.optional(v.array(v.string())), // Array of user IDs
    sharedAt: v.optional(v.number()),
  })
    .index("by_org", ["orgId"])
    .index("by_matter", ["matterId"])
    .index("by_client", ["clientId"])
    .index("by_uploader", ["uploadedBy"])
    .index("by_org_category", ["orgId", "category"]),

  // Activity Log for audit trail
  activityLog: defineTable({
    orgId: v.string(),
    userId: v.string(),
    userName: v.string(),
    action: v.string(), // created, updated, deleted, viewed, etc.
    entityType: v.string(), // client, matter, invoice, document, event, etc.
    entityId: v.string(),
    entityName: v.optional(v.string()),
    details: v.optional(v.string()),
    // Related entities for filtering
    clientId: v.optional(v.id("clients")),
    matterId: v.optional(v.id("matters")),
    timestamp: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_timestamp", ["orgId", "timestamp"])
    .index("by_entity", ["entityType", "entityId"])
    .index("by_client", ["clientId"])
    .index("by_matter", ["matterId"]),

  // Widget Settings for customer support widget
  widgetSettings: defineTable({
    orgId: v.string(),
    greetMessage: v.string(),
    widgetColor: v.optional(v.string()),
    aiEnabled: v.optional(v.boolean()),
    aiProvider: v.optional(v.string()), // openai, gemini, anthropic
    aiModel: v.optional(v.string()), // gpt-4o, gemini-1.5-pro, claude-3-sonnet, etc.
    aiApiKeyEncrypted: v.optional(v.string()), // Encrypted API key (iv:tag:ciphertext)
    aiUseOwnKey: v.optional(v.boolean()), // true = own key, false = platform's key
    aiSystemPrompt: v.optional(v.string()), // Custom system prompt for AI
    // Secondary embedding key for Anthropic users (Anthropic has no embeddings API)
    aiEmbeddingProvider: v.optional(v.string()), // "gemini" | "openai" - only for Anthropic users
    aiEmbeddingApiKeyEncrypted: v.optional(v.string()), // Encrypted API key for embedding provider
    allowedHosts: v.optional(v.array(v.string())),
    widgetHeading: v.optional(v.object({
      mainTitle: v.optional(v.string()),
      subTitle: v.optional(v.string()),
    })),
    // Working hours settings
    workingHours: v.optional(v.object({
      enabled: v.optional(v.boolean()),
      timezone: v.optional(v.string()), // e.g. "Africa/Accra"
      schedule: v.optional(v.array(v.object({
        day: v.number(), // 0=Sunday, 1=Monday, etc.
        enabled: v.boolean(),
        startTime: v.string(), // "09:00"
        endTime: v.string(), // "17:00"
      }))),
    })),
    awayMessage: v.optional(v.string()), // Message shown outside working hours
    notificationEmail: v.optional(v.string()), // Email to receive conversation notifications
    // WhatsApp integration (future - via Arkesel)
    whatsappEnabled: v.optional(v.boolean()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"]),

  // Widget Conversations from website visitors
  widgetConversations: defineTable({
    orgId: v.string(),
    visitorName: v.string(),
    visitorEmail: v.string(),
    visitorPhone: v.optional(v.string()),
    status: v.string(), // active, resolved, converted
    leadId: v.optional(v.id("leads")),
    source: v.optional(v.string()), // widget hostname
    // Channel type
    channel: v.optional(v.string()), // "widget" | "whatsapp"
    whatsappContactNumber: v.optional(v.string()), // Contact's WhatsApp number (e.g., "+233XXXXXXXXX")
    clientId: v.optional(v.id("clients")), // Link to client record if converted
    metadata: v.optional(v.object({
      userAgent: v.optional(v.string()),
      referrer: v.optional(v.string()),
    })),
    lastReadAt: v.optional(v.number()), // Timestamp when last read by agent
    lastVisitorActivityAt: v.optional(v.number()), // Track when visitor was last active
    adminNotifiedAt: v.optional(v.number()), // When admin was last notified
    isEscalated: v.optional(v.boolean()), // Whether conversation was escalated to human
    escalatedAt: v.optional(v.number()), // When conversation was escalated
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_status", ["orgId", "status"])
    .index("by_lead", ["leadId"])
    .index("by_client", ["clientId"])
    .index("by_org_whatsapp", ["orgId", "whatsappContactNumber"]),

  // Widget Messages in conversations
  widgetMessages: defineTable({
    conversationId: v.id("widgetConversations"),
    role: v.string(), // visitor, agent, ai, system
    content: v.string(),
    agentId: v.optional(v.string()), // Clerk user ID if agent
    agentName: v.optional(v.string()),
    timestamp: v.number(),
    notificationSentAt: v.optional(v.number()), // When notification was sent for this message
    pendingNotification: v.optional(v.boolean()), // Whether notification is pending
  })
    .index("by_conversation", ["conversationId"])
    .index("by_conversation_timestamp", ["conversationId", "timestamp"]),

  // Subscriptions table for trial and subscription management
  subscriptions: defineTable({
    orgId: v.string(),
    plan: v.string(), // "starter" | "professional" | "enterprise"
    status: v.string(), // "trial" | "active" | "expired" | "cancelled" | "past_due"
    trialStartDate: v.number(),
    trialEndDate: v.number(),
    subscriptionStartDate: v.optional(v.number()),
    subscriptionEndDate: v.optional(v.number()),
    requestedPlan: v.optional(v.string()), // When user requests a plan (enterprise)
    requestedAt: v.optional(v.number()),
    // User allocation
    allocatedUsers: v.optional(v.number()), // Number of users the organization has paid for
    billingCycle: v.optional(v.string()), // "monthly" | "sixMonth" | "annual"
    // Paystack integration
    paystackCustomerCode: v.optional(v.string()),
    paystackAuthorizationCode: v.optional(v.string()),
    paystackEmail: v.optional(v.string()),
    lastPaymentDate: v.optional(v.number()),
    lastPaymentAmount: v.optional(v.number()), // Amount in pesewas
    lastPaymentReference: v.optional(v.string()),
    // Grace period for failed payments
    gracePeriodEnd: v.optional(v.number()),
    // Email reminder tracking
    userEmail: v.optional(v.string()), // Primary contact email
    orgName: v.optional(v.string()), // Organization name for emails
    lastReminderDay: v.optional(v.number()), // Last reminder sent (1, 7, 12, 13, 14)
    // Downgrade scheduling
    pendingDowngrade: v.optional(v.string()), // Plan to downgrade to at end of cycle
    pendingDowngradeUsers: v.optional(v.number()), // Number of users for downgrade
    // Cancellation tracking
    cancelledAt: v.optional(v.number()), // When user requested cancellation
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_status", ["status"])
    .index("by_end_date", ["subscriptionEndDate"]),

  // Subscription requests log
  subscriptionRequests: defineTable({
    orgId: v.string(),
    userId: v.string(),
    userEmail: v.string(),
    userName: v.string(),
    orgName: v.string(),
    plan: v.string(),
    createdAt: v.number(),
  })
    .index("by_org", ["orgId"]),

  // Subscription Payments history
  subscriptionPayments: defineTable({
    orgId: v.string(),
    userId: v.string(),
    userEmail: v.string(),
    // Payment reference from Paystack
    reference: v.string(),
    // Payment details
    plan: v.string(), // starter, professional, enterprise
    users: v.number(), // Number of users
    billingCycle: v.string(), // monthly, sixMonth, annual
    // Amount in pesewas (smallest currency unit)
    expectedAmount: v.number(),
    paidAmount: v.optional(v.number()),
    currency: v.optional(v.string()), // GHS
    // Status tracking
    status: v.union(
      v.literal("pending"),
      v.literal("paid"),
      v.literal("failed"),
      v.literal("cancelled")
    ),
    // Paystack data
    paystackCustomerCode: v.optional(v.string()),
    paystackAuthorizationCode: v.optional(v.string()),
    gatewayResponse: v.optional(v.string()),
    channel: v.optional(v.string()), // mobile_money, card, etc.
    // Subscription period this payment covers
    periodStart: v.optional(v.number()),
    periodEnd: v.optional(v.number()),
    // Timestamps
    initiatedAt: v.number(), // When checkout started
    paidAt: v.optional(v.number()), // When payment confirmed
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_reference", ["reference"])
    .index("by_status", ["status"])
    .index("by_org_status", ["orgId", "status"]),

  // Services table - reusable invoice line item templates
  services: defineTable({
    orgId: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    rate: v.number(),
    unit: v.optional(v.string()), // "hour", "flat", "per document", etc.
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_active", ["orgId", "isActive"]),

  // WhatsApp Message Templates
  whatsappTemplates: defineTable({
    orgId: v.string(),
    name: v.string(),
    friendlyName: v.string(),
    category: v.string(),
    language: v.string(),
    body: v.string(),
    variables: v.optional(v.array(v.string())),
    approvalStatus: v.string(),
    rejectionReason: v.optional(v.string()),
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_status", ["orgId", "approvalStatus"]),

  // SMS Credits - tracks per-org SMS credit balances
  smsCredits: defineTable({
    orgId: v.string(),
    balance: v.number(),        // Current available credits
    totalPurchased: v.number(), // Lifetime purchased
    totalUsed: v.number(),      // Lifetime used
    lastDepletedNotificationAt: v.optional(v.number()), // When admin was last notified about depletion
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"]),

  // SMS Credit Purchases - payment history
  smsCreditPurchases: defineTable({
    orgId: v.string(),
    userId: v.string(),
    userEmail: v.string(),
    credits: v.number(),        // e.g., 100, 1000, 10000
    amountPesewas: v.number(),  // GHS 15 = 1500 pesewas
    reference: v.string(),      // Paystack reference
    status: v.union(
      v.literal("pending"),
      v.literal("paid"),
      v.literal("failed")
    ),
    paidAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_reference", ["reference"])
    .index("by_org_status", ["orgId", "status"]),

  // SMS Messages - delivery log
  smsMessages: defineTable({
    orgId: v.string(),
    to: v.string(),             // Recipient phone
    message: v.string(),        // Message content
    status: v.union(
      v.literal("sent"),
      v.literal("failed"),
      v.literal("pending")
    ),
    arkeselMessageId: v.optional(v.string()),
    context: v.optional(v.string()), // "manual" | "task_reminder" | "event_reminder" | "invoice"
    sentBy: v.optional(v.string()),  // User ID (for manual sends)
    errorMessage: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_date", ["orgId", "createdAt"]),

  // Organization Settings - stores firm-level configuration
  organizationSettings: defineTable({
    orgId: v.string(), // Clerk organization ID
    // Currency settings
    currency: v.string(), // e.g., "GHS", "USD", "EUR"
    currencySymbol: v.string(), // e.g., "GHS", "$", "€"
    currencyLocale: v.string(), // e.g., "en-GH", "en-US"
    // Timezone settings
    timezone: v.string(), // e.g., "Africa/Accra"
    dateFormat: v.string(), // e.g., "DD/MM/YYYY", "MM/DD/YYYY"
    timeFormat: v.string(), // e.g., "12h", "24h"
    // Tax settings
    taxEnabled: v.boolean(),
    taxName: v.optional(v.string()), // e.g., "VAT", "Sales Tax", "GST"
    taxRate: v.optional(v.number()), // e.g., 12.5 for 12.5%
    taxNumber: v.optional(v.string()), // Tax identification number
    // Invoice settings
    invoicePrefix: v.optional(v.string()), // e.g., "INV-"
    invoiceStartNumber: v.optional(v.number()), // Starting invoice number
    defaultPaymentTerms: v.optional(v.number()), // Days until due (e.g., 30)
    invoiceNotes: v.optional(v.string()), // Default notes on invoices
    invoiceTerms: v.optional(v.string()), // Default terms and conditions
    // Firm details for invoices
    firmAddress: v.optional(v.string()),
    firmPhone: v.optional(v.string()),
    firmEmail: v.optional(v.string()),
    firmWebsite: v.optional(v.string()),
    firmLogo: v.optional(v.string()), // URL to logo
    // Default billing rate
    defaultHourlyRate: v.optional(v.number()),
    // Custom Email Domain Settings (Add-on)
    customDomainStatus: v.optional(v.union(
      v.literal("None"),
      v.literal("Pending"),
      v.literal("Verified"),
      v.literal("Expired"),
      v.literal("Cancelled")
    )),
    customDomain: v.optional(v.string()),
    customEmailApiKey: v.optional(v.string()), // Manual entry by admin
    customDomainExpiry: v.optional(v.number()),
    customDomainPaystackAuth: v.optional(v.string()), // Authorization code for auto-renewal
    customDomainBillingMonths: v.optional(v.number()), // Billing cycle length in months
    customDomainAutoRenew: v.optional(v.boolean()),
    // Notification channel preferences (for automated reminders)
    notificationPreference: v.optional(v.string()), // "email" | "sms" | "both" (default: "email")
    // Metadata
    updatedBy: v.optional(v.string()),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"]),

  // Knowledge Documents for AI context
  knowledgeDocuments: defineTable({
    orgId: v.string(),
    name: v.string(),
    storageId: v.id("_storage"),
    fileType: v.string(), // txt, pdf, doc, docx
    fileSize: v.number(), // in bytes
    extractedText: v.optional(v.string()), // Extracted text content for AI context
    status: v.string(), // processing, ready, failed
    uploadedBy: v.string(), // Clerk user ID
    uploaderName: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_status", ["orgId", "status"]),

  // AI Feature Subscriptions - for organizations using platform's API key
  aiSubscriptions: defineTable({
    orgId: v.string(),
    status: v.string(), // active, expired, cancelled
    startDate: v.number(),
    endDate: v.number(),
    monthlyAmount: v.number(), // Amount in pesewas (15000 = GHC 150)
    // Payment tracking
    lastPaymentDate: v.optional(v.number()),
    lastPaymentAmount: v.optional(v.number()),
    lastPaymentReference: v.optional(v.string()),
    // Paystack integration
    paystackCustomerCode: v.optional(v.string()),
    paystackAuthorizationCode: v.optional(v.string()),
    paystackEmail: v.optional(v.string()),
    // Metadata
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_status", ["status"])
    .index("by_end_date", ["endDate"]),

  // AI Error tracking - single record per org (upsert pattern)
  aiErrors: defineTable({
    orgId: v.string(),
    errorMessage: v.string(),
    provider: v.string(),
    model: v.optional(v.string()),
    isOwnKey: v.boolean(),
    dismissed: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"]),

  // Document Requirements - configurable required documents per organization
  documentRequirements: defineTable({
    orgId: v.string(),
    name: v.string(), // "Ghana Card", "Engagement Letter", etc.
    description: v.optional(v.string()),
    level: v.union(v.literal("client"), v.literal("matter")),
    // For client-level requirements: which client type does this apply to?
    clientType: v.optional(v.union(
      v.literal("Individual"),
      v.literal("Corporate"),
      v.literal("Both")
    )),
    // Requirement options
    isRequired: v.boolean(),
    requiresSignature: v.boolean(), // TODO: e-signing integration
    // Document submission type
    submissionType: v.optional(v.union(
      v.literal("client_provides"),     // Client provides this document entirely
      v.literal("sign_only"),           // Firm attaches, client signs and returns
      v.literal("complete_and_sign"),   // Firm attaches, client completes, signs and returns
      v.literal("complete_only")        // Firm attaches, client completes and returns
    )), // Default: client_provides
    order: v.number(), // Display order
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_level", ["orgId", "level"]),

  // ============================================================================
  // WORKFLOW AUTOMATION
  // ============================================================================

  // Email Queue for rate-limited sending
  emailQueue: defineTable({
    orgId: v.string(),
    to: v.string(),
    cc: v.optional(v.string()),
    subject: v.string(),
    body: v.string(),
    senderName: v.optional(v.string()),
    replyTo: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("sent"),
      v.literal("failed")
    ),
    attempts: v.number(),
    maxAttempts: v.optional(v.number()), // Default: 3
    scheduledFor: v.number(), // When to send (timestamp)
    sentAt: v.optional(v.number()),
    error: v.optional(v.string()),
    metadata: v.optional(v.object({
      workflowId: v.optional(v.id("workflowTemplates")),
      entityType: v.optional(v.string()),
      entityId: v.optional(v.string()),
      taskId: v.optional(v.string()),
      type: v.optional(v.string()), // e.g., "task_assignment", "task_reminder_overdue"
    })),
    attachments: v.optional(v.array(v.object({
      filename: v.string(),
      storageId: v.id("_storage"),
      mimeType: v.string(),
    }))),
    createdAt: v.number(),
  })
    .index("by_status_scheduled", ["status", "scheduledFor"])
    .index("by_org", ["orgId"])
    .index("by_org_status", ["orgId", "status"]),

  // SMS Queue for rate-limited sending (mirrors emailQueue pattern)
  smsQueue: defineTable({
    orgId: v.string(),
    to: v.string(),              // Recipient phone number
    message: v.string(),         // SMS message content
    status: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("sent"),
      v.literal("failed")
    ),
    attempts: v.number(),
    maxAttempts: v.optional(v.number()), // Default: 3
    scheduledFor: v.number(),    // When to send (timestamp)
    sentAt: v.optional(v.number()),
    error: v.optional(v.string()),
    context: v.optional(v.string()), // "manual" | "task_reminder" | "event_reminder" | "invoice"
    sentBy: v.optional(v.string()),  // User ID (for manual sends)
    createdAt: v.number(),
  })
    .index("by_status_scheduled", ["status", "scheduledFor"])
    .index("by_org", ["orgId"])
    .index("by_org_status", ["orgId", "status"]),

  // Workflow Trigger Types (extensible per org)
  workflowTriggerTypes: defineTable({
    orgId: v.optional(v.string()), // null = system-wide built-in trigger
    name: v.string(), // "client_created", "matter_created", etc.
    label: v.string(), // "Client Created", "Matter Created", etc.
    description: v.optional(v.string()),
    category: v.optional(v.string()), // "client", "matter", "document", "custom"
    availableConditions: v.optional(v.array(v.string())), // ["clientType", "matterType"]
    isSystem: v.boolean(), // true = built-in, cannot be deleted
    isActive: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_name", ["name"]),

  // Workflow Templates
  workflowTemplates: defineTable({
    orgId: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    triggerId: v.id("workflowTriggerTypes"),
    // Conditions (when to run)
    conditions: v.optional(v.object({
      clientType: v.optional(v.union(
        v.literal("Individual"),
        v.literal("Corporate"),
        v.literal("Both")
      )),
      matterType: v.optional(v.string()),
      matterStatus: v.optional(v.string()),
      documentCategory: v.optional(v.string()),
    })),
    isActive: v.boolean(),
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_active", ["orgId", "isActive"])
    .index("by_org_trigger", ["orgId", "triggerId"]),

  // Workflow Actions (linked to templates)
  workflowActions: defineTable({
    orgId: v.string(),
    workflowId: v.id("workflowTemplates"),
    order: v.number(), // Execution order
    actionType: v.union(
      v.literal("create_event"),
      v.literal("send_email"),
      v.literal("send_sms"),
      v.literal("send_whatsapp"),
      v.literal("assign_task"),
      v.literal("request_documents")
    ),
    config: v.object({
      // For create_event
      eventTitle: v.optional(v.string()),
      eventType: v.optional(v.string()),
      eventDescription: v.optional(v.string()),
      daysFromTrigger: v.optional(v.number()), // Days offset from trigger date
      eventDuration: v.optional(v.number()), // In minutes
      // For send_email (uses queue)
      emailSubject: v.optional(v.string()),
      emailBody: v.optional(v.string()),
      emailRecipient: v.optional(v.string()), // "client", "lead_attorney", "team", or email
      // For send_sms
      smsMessage: v.optional(v.string()),
      smsRecipient: v.optional(v.string()),
      // For send_whatsapp
      whatsappMessage: v.optional(v.string()),
      whatsappRecipient: v.optional(v.string()), // "client" or phone number
      // For assign_task
      taskTitle: v.optional(v.string()),
      taskDescription: v.optional(v.string()),
      taskDueInDays: v.optional(v.number()),
      assignTo: v.optional(v.string()), // "lead_attorney", "creator", or specific name
      // For request_documents
      documentRequestMessage: v.optional(v.string()),
      requestClientDocs: v.optional(v.boolean()),
      requestMatterDocs: v.optional(v.boolean()),
      assignFollowUpTo: v.optional(v.string()),
      followUpDueInDays: v.optional(v.number()),
      // Attachments (for send_email and request_documents)
      attachments: v.optional(v.array(v.object({
        storageId: v.string(), // Using string to be flexible (id of _storage)
        filename: v.string(),
        mimeType: v.optional(v.string()),
        requirementId: v.optional(v.string()), // Links to documentRequirements
      }))),
    }),
    createdAt: v.number(),
  })
    .index("by_workflow", ["workflowId"])
    .index("by_org", ["orgId"]),

  // Workflow Execution Log (audit trail)
  workflowExecutions: defineTable({
    orgId: v.string(),
    workflowId: v.id("workflowTemplates"),
    workflowName: v.string(),
    triggeredBy: v.string(), // User who triggered (or "system")
    triggerType: v.string(), // "client_created", etc.
    entityType: v.string(), // "client", "matter", "document"
    entityId: v.string(),
    entityName: v.optional(v.string()), // Client/matter name for display
    status: v.union(
      v.literal("processing"),
      v.literal("success"),
      v.literal("partial"),
      v.literal("failed")
    ),
    actionsExecuted: v.number(),
    totalActions: v.number(),
    errors: v.optional(v.array(v.string())),
    logs: v.optional(v.array(v.string())), // Step-by-step execution trace
    executedAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_org_date", ["orgId", "executedAt"])
    .index("by_workflow", ["workflowId"]),
});


