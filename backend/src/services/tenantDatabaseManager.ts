import mongoose, { Connection } from 'mongoose';
import Tenant, { ITenant } from '../models/Tenant';

// Map to store tenant database connections
const tenantConnections = new Map<string, Connection>();

export class TenantDatabaseManager {
  // Get or create a database connection for a tenant
  static async getTenantConnection(tenantId: string): Promise<Connection> {
    // Check if we already have a connection for this tenant
    if (tenantConnections.has(tenantId)) {
      return tenantConnections.get(tenantId)!;
    }

    // Ensure we're passing a clean ID string, not a serialized object
    let cleanTenantId = tenantId;
    
    // If tenantId looks like a serialized object, extract the _id field
    if (typeof tenantId === 'string' && tenantId.includes('new ObjectId')) {
      try {
        // Extract the ObjectId from the string using regex
        const objectIdMatch = tenantId.match(/new ObjectId\("([^"]+)"\)/);
        if (objectIdMatch && objectIdMatch[1]) {
          cleanTenantId = objectIdMatch[1];
        }
      } catch (e) {
        // If parsing fails, use the original ID
        console.error('Error extracting tenant ID:', e);
      }
    } else if (typeof tenantId === 'string' && tenantId.includes('{')) {
      // Handle other JSON-like formats
      try {
        // Remove the 'new ObjectId(...)' wrappers and parse
        const cleanedString = tenantId.replace(/new ObjectId\("([^"]+)"\)/g, '"$1"');
        const tenantObj = JSON.parse(cleanedString);
        cleanTenantId = tenantObj._id || tenantId;
      } catch (e) {
        console.error('Error parsing tenant ID:', e);
      }
    }
    
    const tenant = await Tenant.findById(cleanTenantId);
    if (!tenant) {
      throw new Error(`Tenant not found: ${cleanTenantId}`);
    }

    if (!tenant.isActive) {
      throw new Error(`Tenant is not active: ${tenant.name}`);
    }

    // Create a new connection for this tenant
    const connection = mongoose.createConnection(tenant.databaseConnectionString, {
      dbName: tenant.databaseName
    });

    // Store the connection
    tenantConnections.set(cleanTenantId, connection);

    console.log(`Created database connection for tenant: ${tenant.name}`);
    return connection;
  }

  // Close a tenant database connection
  static async closeTenantConnection(tenantId: string): Promise<void> {
    // Ensure we're using a clean ID
    let cleanTenantId = tenantId;
    
    // If tenantId looks like a serialized object, extract the _id field
    if (typeof tenantId === 'string' && tenantId.includes('new ObjectId')) {
      try {
        const objectIdMatch = tenantId.match(/new ObjectId\("([^"]+)"\)/);
        if (objectIdMatch && objectIdMatch[1]) {
          cleanTenantId = objectIdMatch[1];
        }
      } catch (e) {
        console.error('Error extracting tenant ID:', e);
      }
    } else if (typeof tenantId === 'string' && tenantId.includes('{')) {
      try {
        const cleanedString = tenantId.replace(/new ObjectId\("([^"]+)"\)/g, '"$1"');
        const tenantObj = JSON.parse(cleanedString);
        cleanTenantId = tenantObj._id || tenantId;
      } catch (e) {
        console.error('Error parsing tenant ID:', e);
      }
    }
    
    if (tenantConnections.has(cleanTenantId)) {
      const connection = tenantConnections.get(cleanTenantId)!;
      await connection.close();
      tenantConnections.delete(cleanTenantId);
      console.log(`Closed database connection for tenant: ${cleanTenantId}`);
    }
  }

  // Close all tenant database connections
  static async closeAllTenantConnections(): Promise<void> {
    for (const [tenantId, connection] of tenantConnections.entries()) {
      await connection.close();
      console.log(`Closed database connection for tenant: ${tenantId}`);
    }
    tenantConnections.clear();
  }

  // Get tenant-specific models
  static async getTenantModels(tenantId: string) {
    const connection = await this.getTenantConnection(tenantId);
    
    // Define tenant-specific schemas (simplified versions of the main schemas)
    const tenantOrganizationSchema = new mongoose.Schema({
      name: { type: String, required: true },
      description: { type: String, required: true },
      owner: { type: mongoose.Schema.Types.ObjectId, required: true },
      members: [{
        user: { type: mongoose.Schema.Types.ObjectId, required: true },
        role: { 
          type: String, 
          enum: ['systemAdmin', 'projectManager', 'developer', 'maintainer', 'tester', 'admin', 'member'], 
          default: 'member' 
        },
        joinedAt: { type: Date, default: Date.now }
      }],
      projects: [{ type: mongoose.Schema.Types.ObjectId }],
      settings: {
        // Additional organization settings that only exist in tenant database
        timezone: String,
        language: String,
        notifications: {
          email: Boolean,
          slack: Boolean
        }
      },
      billing: {
        // Billing information that only exists in tenant database
        plan: { type: String, enum: ['free', 'pro', 'enterprise'] },
        subscriptionId: String,
        nextBillingDate: Date
      }
    }, { timestamps: true });

    const tenantProjectSchema = new mongoose.Schema({
      name: { type: String, required: true },
      description: { type: String, required: true },
      createdDate: { type: Date, default: Date.now },
      organization: { type: mongoose.Schema.Types.ObjectId, required: true },
      settings: {
        visibility: { type: String, enum: ['public', 'private'], default: 'private' },
        tags: [String]
      },
      // Project manager assigned to this project
      projectManager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
    }, { timestamps: true });

    const tenantTaskSchema = new mongoose.Schema({
      title: { type: String, required: true },
      description: { type: String, required: true },
      status: { type: String, required: true, default: 'To Do' }, // Dynamic status matching KanbanBoardSection title
      projectId: { type: mongoose.Schema.Types.ObjectId, required: true },
      organization: { type: mongoose.Schema.Types.ObjectId, required: true },
      // Assignee for this task
      assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      dueDate: Date,
      priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
      attachments: [{
        name: String,
        url: String,
        uploadedAt: { type: Date, default: Date.now }
      }],
      // User who created the task
      createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
    }, { timestamps: true });

    const tenantKanbanBoardSectionSchema = new mongoose.Schema({
      title: { type: String, required: true },
      color: { type: String, required: true },
      order: { type: Number, required: true, default: 0 },
      organization: { type: mongoose.Schema.Types.ObjectId, required: true },
      tenant: { type: mongoose.Schema.Types.ObjectId }
    }, { timestamps: true });

    // Create models for this tenant
    const TenantOrganization = connection.model('Organization', tenantOrganizationSchema);
    const TenantProject = connection.model('Project', tenantProjectSchema);
    const TenantTask = connection.model('Task', tenantTaskSchema);
    const TenantKanbanBoardSection = connection.model('KanbanBoardSection', tenantKanbanBoardSectionSchema);

    return {
      Organization: TenantOrganization,
      Project: TenantProject,
      Task: TenantTask,
      KanbanBoardSection: TenantKanbanBoardSection
    };
  }

  // Provision a new tenant database
  static async provisionTenantDatabase(tenant: ITenant): Promise<void> {
    try {
      // Create connection to tenant database
      const connection = mongoose.createConnection(tenant.databaseConnectionString, {
        dbName: tenant.databaseName
      });

      // Create collections and indexes
      await connection.createCollection('organizations');
      await connection.createCollection('projects');
      await connection.createCollection('tasks');
      await connection.createCollection('kanbanboardsections');

      // Close the provisioning connection
      await connection.close();

      console.log(`Provisioned database for tenant: ${tenant.name}`);
    } catch (error) {
      console.error(`Error provisioning database for tenant ${tenant.name}:`, error);
      throw error;
    }
  }

  // Delete a tenant database
  static async deleteTenantDatabase(tenant: ITenant): Promise<void> {
    try {
      // Close any existing connections to this tenant database
      await this.closeTenantConnection(tenant._id.toString());
      
      // Create connection to tenant database
      const connection = mongoose.createConnection(tenant.databaseConnectionString, {
        dbName: tenant.databaseName
      });

      // Drop the entire database
      await connection.dropDatabase();

      // Close the connection
      await connection.close();

      console.log(`Deleted database for tenant: ${tenant.name}`);
    } catch (error) {
      console.error(`Error deleting database for tenant ${tenant.name}:`, error);
      throw error;
    }
  }
}