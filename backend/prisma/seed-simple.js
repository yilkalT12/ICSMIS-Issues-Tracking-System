const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  try {
    // Check if data already exists
    const existingRoles = await prisma.role.count();
    if (existingRoles > 0) {
      console.log('✅ Database already seeded, skipping...');
      return;
    }

    // Create roles
    const roles = await createRoles();
    console.log('✅ Roles created');

    // Create permissions
    const permissions = await createPermissions();
    console.log('✅ Permissions created');

    // Assign permissions to roles
    await assignPermissionsToRoles(roles, permissions);
    console.log('✅ Permissions assigned to roles');

    // Create default institution
    const institution = await createInstitution();
    console.log('✅ Institution created');

    // Create default department
    const department = await createDepartment(institution.id);
    console.log('✅ Department created');

    // Create modules
    const modules = await createModules();
    console.log('✅ Modules created');

    // Create issue types
    const issueTypes = await createIssueTypes();
    console.log('✅ Issue types created');

    // Create admin user
    await createAdminUser(roles[0].id, institution.id, department.id);
    console.log('✅ Admin user created');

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

async function createRoles() {
  const rolesData = [
    { name: 'SYSTEM_ADMIN', description: 'System Administrator' },
    { name: 'PROJECT_MANAGER', description: 'Project Manager' },
    { name: 'TRACKING_OFFICER', description: 'Tracking Officer' },
    { name: 'CUSTOMER_TEAM', description: 'Customer Team Member' },
    { name: 'COMMISSIONER', description: 'Commissioner' },
    { name: 'ICSMIS_USER', description: 'ICSMIS User' },
  ];

  const roles = [];
  for (const roleData of rolesData) {
    const role = await prisma.role.upsert({
      where: { name: roleData.name },
      update: {},
      create: roleData,
    });
    roles.push(role);
  }
  return roles;
}

async function createPermissions() {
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
    const permission = await prisma.permission.upsert({
      where: { name: permissionData.name },
      update: {},
      create: permissionData,
    });
    permissions.push(permission);
  }
  return permissions;
}

async function assignPermissionsToRoles(roles, permissions) {
  // System Admin gets all permissions
  const systemAdminRole = roles.find(r => r.name === 'SYSTEM_ADMIN');
  if (systemAdminRole) {
    for (const permission of permissions) {
      await prisma.rolePermission.upsert({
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

  // Project Manager gets most permissions
  const projectManagerRole = roles.find(r => r.name === 'PROJECT_MANAGER');
  if (projectManagerRole) {
    const pmPermissions = permissions.filter(p => 
      ['create_issue', 'read_issue', 'update_issue', 'generate_reports', 'verify_issue'].includes(p.name)
    );
    for (const permission of pmPermissions) {
      await prisma.rolePermission.upsert({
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

  // Other roles get basic permissions
  const otherRoles = roles.filter(r => !['SYSTEM_ADMIN', 'PROJECT_MANAGER'].includes(r.name));
  for (const role of otherRoles) {
    const basicPermissions = permissions.filter(p => 
      ['create_issue', 'read_issue', 'update_issue'].includes(p.name)
    );
    for (const permission of basicPermissions) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permission.id,
        },
      });
    }
  }
}

async function createInstitution() {
  return await prisma.institution.upsert({
    where: { code: 'ICSMIS' },
    update: {},
    create: {
      name: 'ICSMIS',
      code: 'ICSMIS',
      description: 'ICSMIS Institution',
      isActive: true,
    },
  });
}

async function createDepartment(institutionId) {
  return await prisma.department.upsert({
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

async function createModules() {
  const modulesData = [
    { name: 'User Management', code: 'USER_MGMT', description: 'User management module' },
    { name: 'Issue Tracking', code: 'ISSUE_TRACK', description: 'Issue tracking module' },
    { name: 'Reporting', code: 'REPORTING', description: 'Reporting module' },
    { name: 'Notifications', code: 'NOTIFICATIONS', description: 'Notifications module' },
  ];

  const modules = [];
  for (const moduleData of modulesData) {
    const module = await prisma.icsMisModule.upsert({
      where: { code: moduleData.code },
      update: {},
      create: moduleData,
    });
    modules.push(module);
  }
  return modules;
}

async function createIssueTypes() {
  const issueTypesData = [
    { name: 'Bug', description: 'Bug report' },
    { name: 'Feature Request', description: 'Feature request' },
    { name: 'Enhancement', description: 'Enhancement request' },
    { name: 'Performance Issue', description: 'Performance issue' },
    { name: 'Security Issue', description: 'Security issue' },
  ];

  const issueTypes = [];
  for (const issueTypeData of issueTypesData) {
    const issueType = await prisma.issueType.upsert({
      where: { name: issueTypeData.name },
      update: {},
      create: issueTypeData,
    });
    issueTypes.push(issueType);
  }
  return issueTypes;
}

async function createAdminUser(roleId, institutionId, departmentId) {
  const hashedPassword = await bcrypt.hash('Admin@123', 10);
  
  await prisma.user.upsert({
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

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
