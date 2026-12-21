import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SeedService implements OnModuleInit {
  constructor(private prisma: PrismaService) {}

  async onModuleInit() {
    // Always run seed on startup, but only if database is empty
    await this.seedDatabase();
  }

  private async seedDatabase() {
    try {
      console.log('🌱 Starting database seed...');

      // Check if data already exists
      const existingRoles = await this.prisma.role.count();
      const existingUsers = await this.prisma.user.count();
      
      if (existingRoles === 0) {
        console.log('Database not seeded, running full seed...');
      } else {
        console.log('Database already seeded, adding missing users...');
      }

      // Create roles
      const roles = await this.createRoles();
      console.log('✅ Roles created');

      // Create permissions
      const permissions = await this.createPermissions();
      console.log('✅ Permissions created');

      // Assign permissions to roles
      await this.assignPermissionsToRoles(roles, permissions);
      console.log('✅ Permissions assigned to roles');

      // Create default institution
      const institution = await this.createInstitution();
      console.log('✅ Institution created');

      // Create default department
      const department = await this.createDepartment(institution.id);
      console.log('✅ Department created');

      // Create modules
      const modules = await this.createModules();
      console.log('✅ Modules created');

      // Create issue types
      const issueTypes = await this.createIssueTypes();
      console.log('✅ Issue types created');

      // Create admin user
      await this.createAdminUser(roles[0].id, institution.id, department.id);
      console.log('✅ Admin user created');

      // Create test users for each role
      await this.createTestUsers(roles, institution.id, department.id);
      console.log('✅ Test users created');

      console.log('🎉 Database seeding completed successfully!');
    } catch (error) {
      console.error('❌ Database seeding failed:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name,
      });
    }
  }

  private async createRoles() {
    const rolesData = [
      { name: 'SYSTEM_ADMIN', description: 'System Administrator with full access' },
      { name: 'PROJECT_MANAGER', description: 'Project Manager overseeing issue resolution' },
      { name: 'TRACKING_OFFICER', description: 'Issues Track Officer managing issue workflow' },
      { name: 'DEVELOPER_TEAM', description: 'Developer Team handling technical implementation' },
      { name: 'INSTITUTION_USER', description: 'Institution User submitting and tracking issues' },
      { name: 'INSTITUTION_HEAD', description: 'Institution Head / Authorized Representative' },
    ];

    const roles = [];
    for (const roleData of rolesData) {
      const role = await this.prisma.role.upsert({
        where: { name: roleData.name },
        update: {},
        create: roleData,
      });
      roles.push(role);
    }
    return roles;
  }

  private async createPermissions() {
    const permissionsData = [
      { name: 'create_issue', description: 'Create issues', resource: 'issue', action: 'create' },
      { name: 'read_issue', description: 'Read issues', resource: 'issue', action: 'read' },
      { name: 'update_issue', description: 'Update issues', resource: 'issue', action: 'update' },
      { name: 'delete_issue', description: 'Delete issues', resource: 'issue', action: 'delete' },
      { name: 'manage_users', description: 'Manage users', resource: 'user', action: 'manage' },
      { name: 'manage_institutions', description: 'Manage institutions', resource: 'institution', action: 'manage' },
      { name: 'generate_reports', description: 'Generate reports', resource: 'report', action: 'generate' },
      { name: 'verify_issue', description: 'Verify issues', resource: 'issue', action: 'verify' },
    ];

    const permissions = [];
    for (const permissionData of permissionsData) {
      const permission = await this.prisma.permission.upsert({
        where: { name: permissionData.name },
        update: {},
        create: permissionData,
      });
      permissions.push(permission);
    }
    return permissions;
  }

  private async assignPermissionsToRoles(roles: any[], permissions: any[]) {
    const systemAdminRole = roles.find(r => r.name === 'SYSTEM_ADMIN');
    const projectManagerRole = roles.find(r => r.name === 'PROJECT_MANAGER');
    const trackingOfficerRole = roles.find(r => r.name === 'TRACKING_OFFICER');
    const developerTeamRole = roles.find(r => r.name === 'DEVELOPER_TEAM');
    const institutionUserRole = roles.find(r => r.name === 'INSTITUTION_USER');
    const institutionHeadRole = roles.find(r => r.name === 'INSTITUTION_HEAD');

    // System Admin gets all permissions
    if (systemAdminRole) {
      for (const permission of permissions) {
        await this.prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: systemAdminRole.id,
              permissionId: permission.id,
            },
          },
          update: {},
          create: {
            roleId: systemAdminRole.id,
            permissionId: permission.id,
          },
        });
      }
    }

    // Project Manager permissions
    if (projectManagerRole) {
      const pmPermissions = ['create_issue', 'read_issue', 'update_issue', 'generate_reports', 'verify_issue'];
      for (const permission of permissions.filter(p => pmPermissions.includes(p.name))) {
        await this.prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: projectManagerRole.id,
              permissionId: permission.id,
            },
          },
          update: {},
          create: {
            roleId: projectManagerRole.id,
            permissionId: permission.id,
          },
        });
      }
    }

    // Tracking Officer permissions
    if (trackingOfficerRole) {
      const toPermissions = ['read_issue', 'update_issue', 'generate_reports'];
      for (const permission of permissions.filter(p => toPermissions.includes(p.name))) {
        await this.prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: trackingOfficerRole.id,
              permissionId: permission.id,
            },
          },
          update: {},
          create: {
            roleId: trackingOfficerRole.id,
            permissionId: permission.id,
          },
        });
      }
    }

    // Developer Team permissions
    if (developerTeamRole) {
      const dtPermissions = ['create_issue', 'read_issue', 'update_issue', 'verify_issue'];
      for (const permission of permissions.filter(p => dtPermissions.includes(p.name))) {
        await this.prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: developerTeamRole.id,
              permissionId: permission.id,
            },
          },
          update: {},
          create: {
            roleId: developerTeamRole.id,
            permissionId: permission.id,
          },
        });
      }
    }

    // Institution User permissions
    if (institutionUserRole) {
      const iuPermissions = ['create_issue', 'read_issue'];
      for (const permission of permissions.filter(p => iuPermissions.includes(p.name))) {
        await this.prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: institutionUserRole.id,
              permissionId: permission.id,
            },
          },
          update: {},
          create: {
            roleId: institutionUserRole.id,
            permissionId: permission.id,
          },
        });
      }
    }

    // Institution Head permissions
    if (institutionHeadRole) {
      const ihPermissions = ['read_issue', 'generate_reports'];
      for (const permission of permissions.filter(p => ihPermissions.includes(p.name))) {
        await this.prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: institutionHeadRole.id,
              permissionId: permission.id,
            },
          },
          update: {},
          create: {
            roleId: institutionHeadRole.id,
            permissionId: permission.id,
          },
        });
      }
    }
  }

  private async createInstitution() {
    return await this.prisma.institution.upsert({
      where: { code: 'ICSMIS-HQ' },
      update: {},
      create: {
        name: 'ICSMIS Headquarters',
        code: 'ICSMIS-HQ',
        description: 'Main ICSMIS institution',
        address: 'Freetown, Sierra Leone',
        phone: '+232-76-123456',
        email: 'info@icsmis.sl',
        isActive: true,
      },
    });
  }

  private async createDepartment(institutionId: string) {
    return await this.prisma.department.upsert({
      where: { 
        institutionId_code: {
          institutionId,
          code: 'IT',
        },
      },
      update: {},
      create: {
        name: 'IT Department',
        code: 'IT',
        institutionId,
        isActive: true,
      },
    });
  }

  private async createModules() {
    const modulesData = [
      { name: 'Tax Administration', code: 'TAX', description: 'Tax management and administration module' },
      { name: 'Customs Management', code: 'CUSTOMS', description: 'Customs and border management module' },
      { name: 'Revenue Collection', code: 'REVENUE', description: 'Revenue collection and management module' },
      { name: 'Audit Management', code: 'AUDIT', description: 'Audit and compliance module' },
      { name: 'Reporting', code: 'REPORT', description: 'Reporting and analytics module' },
    ];

    const modules = [];
    for (const moduleData of modulesData) {
      const module = await this.prisma.icsMisModule.upsert({
        where: { code: moduleData.code },
        update: {},
        create: moduleData,
      });
      modules.push(module);
    }
    return modules;
  }

  private async createIssueTypes() {
    const issueTypesData = [
      { name: 'Bug', description: 'Software defect or error' },
      { name: 'Enhancement', description: 'Improvement to existing functionality' },
      { name: 'New Feature', description: 'New functionality request' },
      { name: 'Configuration', description: 'System configuration issue' },
      { name: 'Performance', description: 'Performance-related issue' },
      { name: 'Access', description: 'Access and permission issue' },
    ];

    const issueTypes = [];
    for (const issueTypeData of issueTypesData) {
      const issueType = await this.prisma.issueType.upsert({
        where: { name: issueTypeData.name },
        update: {},
        create: issueTypeData,
      });
      issueTypes.push(issueType);
    }
    return issueTypes;
  }

  private async createAdminUser(roleId: string, institutionId: string, departmentId: string) {
    const hashedPassword = await bcrypt.hash('Admin@123', 10);
    
    await this.prisma.user.upsert({
      where: { email: 'admin@fcsc.com' },
      update: {},
      create: {
        email: 'admin@fcsc.com',
        password: hashedPassword,
        firstName: 'System',
        lastName: 'Administrator',
        roleId,
        institutionId,
        departmentId,
        isActive: true,
      },
    });
  }

  private async createTestUsers(roles: any[], institutionId: string, departmentId: string) {
    const hashedPassword = await bcrypt.hash('Admin@123', 10);
    
    const testUsers = [
      {
        email: 'pm@fcsc.com',
        firstName: 'Project',
        lastName: 'Manager',
        roleId: roles.find(r => r.name === 'PROJECT_MANAGER')?.id,
      },
      {
        email: 'officer@fcsc.com',
        firstName: 'Tracking',
        lastName: 'Officer',
        roleId: roles.find(r => r.name === 'TRACKING_OFFICER')?.id,
      },
      {
        email: 'developer@fcsc.com',
        firstName: 'Developer',
        lastName: 'Team',
        roleId: roles.find(r => r.name === 'DEVELOPER_TEAM')?.id,
      },
      {
        email: 'user@fcsc.com',
        firstName: 'Institution',
        lastName: 'User',
        roleId: roles.find(r => r.name === 'INSTITUTION_USER')?.id,
      },
      {
        email: 'head@fcsc.com',
        firstName: 'Institution',
        lastName: 'Head',
        roleId: roles.find(r => r.name === 'INSTITUTION_HEAD')?.id,
      },
    ];

    for (const userData of testUsers) {
      if (userData.roleId) {
        await this.prisma.user.upsert({
          where: { email: userData.email },
          update: {},
          create: {
            email: userData.email,
            password: hashedPassword,
            firstName: userData.firstName,
            lastName: userData.lastName,
            roleId: userData.roleId,
            institutionId,
            departmentId,
            isActive: true,
          },
        });
        console.log(`✅ Created user: ${userData.email}`);
      }
    }
  }
}
