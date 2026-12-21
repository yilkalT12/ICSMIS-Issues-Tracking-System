const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // Check if data already exists
  const existingRoles = await prisma.role.count();
  const existingUsers = await prisma.user.count();
  
  if (existingRoles === 0) {
    console.log('Database not seeded, running full seed...');
  } else {
    console.log('Database already seeded, adding missing users...');
  }

  // Create roles
  const roles = await Promise.all([
    prisma.role.upsert({
      where: { name: 'SYSTEM_ADMIN' },
      update: {},
      create: {
        name: 'SYSTEM_ADMIN',
        description: 'System Administrator with full access',
      },
    }),
    prisma.role.upsert({
      where: { name: 'PROJECT_MANAGER' },
      update: {},
      create: {
        name: 'PROJECT_MANAGER',
        description: 'Project Manager overseeing issue resolution',
      },
    }),
    prisma.role.upsert({
      where: { name: 'TRACKING_OFFICER' },
      update: {},
      create: {
        name: 'TRACKING_OFFICER',
        description: 'Issues Track Officer managing issue workflow',
      },
    }),
    prisma.role.upsert({
      where: { name: 'DEVELOPER_TEAM' },
      update: {},
      create: {
        name: 'DEVELOPER_TEAM',
        description: 'Developer Team handling technical implementation',
      },
    }),
    prisma.role.upsert({
      where: { name: 'INSTITUTION_USER' },
      update: {},
      create: {
        name: 'INSTITUTION_USER',
        description: 'Institution User submitting and tracking issues',
      },
    }),
    prisma.role.upsert({
      where: { name: 'INSTITUTION_HEAD' },
      update: {},
      create: {
        name: 'INSTITUTION_HEAD',
        description: 'Institution Head / Authorized Representative',
      },
    }),
  ]);

  console.log('Created roles:', roles.map(r => r.name).join(', '));

  // Create permissions
  const permissions = await Promise.all([
    prisma.permission.upsert({
      where: { name: 'create_issue' },
      update: {},
      create: {
        name: 'create_issue',
        description: 'Create new issues',
        resource: 'issue',
        action: 'create',
      },
    }),
    prisma.permission.upsert({
      where: { name: 'read_issue' },
      update: {},
      create: {
        name: 'read_issue',
        description: 'View issues',
        resource: 'issue',
        action: 'read',
      },
    }),
    prisma.permission.upsert({
      where: { name: 'update_issue' },
      update: {},
      create: {
        name: 'update_issue',
        description: 'Update issues',
        resource: 'issue',
        action: 'update',
      },
    }),
    prisma.permission.upsert({
      where: { name: 'delete_issue' },
      update: {},
      create: {
        name: 'delete_issue',
        description: 'Delete issues',
        resource: 'issue',
        action: 'delete',
      },
    }),
    prisma.permission.upsert({
      where: { name: 'manage_users' },
      update: {},
      create: {
        name: 'manage_users',
        description: 'Manage user accounts',
        resource: 'user',
        action: 'manage',
      },
    }),
    prisma.permission.upsert({
      where: { name: 'manage_institutions' },
      update: {},
      create: {
        name: 'manage_institutions',
        description: 'Manage institutions',
        resource: 'institution',
        action: 'manage',
      },
    }),
    prisma.permission.upsert({
      where: { name: 'generate_reports' },
      update: {},
      create: {
        name: 'generate_reports',
        description: 'Generate and export reports',
        resource: 'report',
        action: 'generate',
      },
    }),
    prisma.permission.upsert({
      where: { name: 'verify_issue' },
      update: {},
      create: {
        name: 'verify_issue',
        description: 'Verify issue solutions',
        resource: 'issue',
        action: 'verify',
      },
    }),
  ]);

  console.log('Created permissions:', permissions.map(p => p.name).join(', '));

  // Assign permissions to roles
  const systemAdminRole = roles.find(r => r.name === 'SYSTEM_ADMIN');
  const projectManagerRole = roles.find(r => r.name === 'PROJECT_MANAGER');
  const trackingOfficerRole = roles.find(r => r.name === 'TRACKING_OFFICER');
  const developerTeamRole = roles.find(r => r.name === 'DEVELOPER_TEAM');
  const institutionUserRole = roles.find(r => r.name === 'INSTITUTION_USER');
  const institutionHeadRole = roles.find(r => r.name === 'INSTITUTION_HEAD');

  // System Admin gets all permissions
  await Promise.all(
    permissions.map(permission =>
      prisma.rolePermission.upsert({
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
      })
    )
  );

  // Project Manager permissions
  const pmPermissions = ['create_issue', 'read_issue', 'update_issue', 'generate_reports', 'verify_issue'];
  await Promise.all(
    permissions
      .filter(p => pmPermissions.includes(p.name))
      .map(permission =>
        prisma.rolePermission.upsert({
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
        })
      )
  );

  // Tracking Officer permissions
  const toPermissions = ['read_issue', 'update_issue', 'generate_reports'];
  await Promise.all(
    permissions
      .filter(p => toPermissions.includes(p.name))
      .map(permission =>
        prisma.rolePermission.upsert({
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
        })
      )
  );

  // Developer Team permissions
  const dtPermissions = ['create_issue', 'read_issue', 'update_issue', 'verify_issue'];
  await Promise.all(
    permissions
      .filter(p => dtPermissions.includes(p.name))
      .map(permission =>
        prisma.rolePermission.upsert({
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
        })
      )
  );

  // Institution User permissions
  const iuPermissions = ['create_issue', 'read_issue'];
  await Promise.all(
    permissions
      .filter(p => iuPermissions.includes(p.name))
      .map(permission =>
        prisma.rolePermission.upsert({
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
        })
      )
  );

  // Institution Head permissions
  const ihPermissions = ['read_issue', 'generate_reports'];
  await Promise.all(
    permissions
      .filter(p => ihPermissions.includes(p.name))
      .map(permission =>
        prisma.rolePermission.upsert({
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
        })
      )
  );

  console.log('Assigned permissions to roles');

  // Create default institution
  const institution = await prisma.institution.upsert({
    where: { code: 'ICSMIS-HQ' },
    update: {},
    create: {
      name: 'ICSMIS Headquarters',
      code: 'ICSMIS-HQ',
      description: 'Main ICSMIS institution',
      address: 'Freetown, Sierra Leone',
      phone: '+232-76-123456',
      email: 'info@icsmis.sl',
    },
  });

  console.log('Created institution:', institution.name);

  // Create default department
  const department = await prisma.department.upsert({
    where: {
      institutionId_code: {
        institutionId: institution.id,
        code: 'IT',
      },
    },
    update: {},
    create: {
      name: 'IT Department',
      code: 'IT',
      institutionId: institution.id,
    },
  });

  console.log('Created department:', department.name);

  // Create ICSMIS modules
  const modules = await Promise.all([
    prisma.icsMisModule.upsert({
      where: { code: 'TAX' },
      update: {},
      create: {
        name: 'Tax Administration',
        code: 'TAX',
        description: 'Tax management and administration module',
      },
    }),
    prisma.icsMisModule.upsert({
      where: { code: 'CUSTOMS' },
      update: {},
      create: {
        name: 'Customs Management',
        code: 'CUSTOMS',
        description: 'Customs and border management module',
      },
    }),
    prisma.icsMisModule.upsert({
      where: { code: 'REVENUE' },
      update: {},
      create: {
        name: 'Revenue Collection',
        code: 'REVENUE',
        description: 'Revenue collection and management module',
      },
    }),
    prisma.icsMisModule.upsert({
      where: { code: 'AUDIT' },
      update: {},
      create: {
        name: 'Audit Management',
        code: 'AUDIT',
        description: 'Audit and compliance module',
      },
    }),
    prisma.icsMisModule.upsert({
      where: { code: 'REPORT' },
      update: {},
      create: {
        name: 'Reporting',
        code: 'REPORT',
        description: 'Reporting and analytics module',
      },
    }),
  ]);

  console.log('Created modules:', modules.map(m => m.name).join(', '));

  // Create issue types
  const issueTypes = await Promise.all([
    prisma.issueType.upsert({
      where: { name: 'Bug' },
      update: {},
      create: {
        name: 'Bug',
        description: 'Software defect or error',
      },
    }),
    prisma.issueType.upsert({
      where: { name: 'Enhancement' },
      update: {},
      create: {
        name: 'Enhancement',
        description: 'Improvement to existing functionality',
      },
    }),
    prisma.issueType.upsert({
      where: { name: 'New Feature' },
      update: {},
      create: {
        name: 'New Feature',
        description: 'New functionality request',
      },
    }),
    prisma.issueType.upsert({
      where: { name: 'Configuration' },
      update: {},
      create: {
        name: 'Configuration',
        description: 'System configuration issue',
      },
    }),
    prisma.issueType.upsert({
      where: { name: 'Performance' },
      update: {},
      create: {
        name: 'Performance',
        description: 'Performance-related issue',
      },
    }),
    prisma.issueType.upsert({
      where: { name: 'Access' },
      update: {},
      create: {
        name: 'Access',
        description: 'Access and permission issue',
      },
    }),
  ]);

  console.log('Created issue types:', issueTypes.map(t => t.name).join(', '));

  // Create default admin user
  const hashedPassword = await bcrypt.hash('Admin@123', 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@fcsc.com' },
    update: {},
    create: {
      email: 'admin@fcsc.com',
      password: hashedPassword,
      firstName: 'System',
      lastName: 'Administrator',
      institutionId: institution.id,
      departmentId: department.id,
      roleId: systemAdminRole.id,
    },
  });

  console.log('Created admin user:', adminUser.email);

  // Create test users for each role
  const testUsers = [
    {
      email: 'pm@fcsc.com',
      firstName: 'Project',
      lastName: 'Manager',
      roleId: projectManagerRole.id,
    },
    {
      email: 'officer@fcsc.com',
      firstName: 'Tracking',
      lastName: 'Officer',
      roleId: trackingOfficerRole.id,
    },
    {
      email: 'developer@fcsc.com',
      firstName: 'Developer',
      lastName: 'Team',
      roleId: developerTeamRole.id,
    },
    {
      email: 'user@fcsc.com',
      firstName: 'Institution',
      lastName: 'User',
      roleId: institutionUserRole.id,
    },
    {
      email: 'head@fcsc.com',
      firstName: 'Institution',
      lastName: 'Head',
      roleId: institutionHeadRole.id,
    },
  ];

  for (const userData of testUsers) {
    await prisma.user.upsert({
      where: { email: userData.email },
      update: {},
      create: {
        email: userData.email,
        password: hashedPassword,
        firstName: userData.firstName,
        lastName: userData.lastName,
        institutionId: institution.id,
        departmentId: department.id,
        roleId: userData.roleId,
      },
    });
    console.log('Created user:', userData.email);
  }

  console.log('Database seed completed successfully!');
  console.log('\nDefault login credentials:');
  console.log('Admin: admin@fcsc.com / Admin@123');
  console.log('Project Manager: pm@fcsc.com / Admin@123');
  console.log('Tracking Officer: officer@fcsc.com / Admin@123');
  console.log('Developer: developer@fcsc.com / Admin@123');
  console.log('Institution User: user@fcsc.com / Admin@123');
  console.log('Institution Head: head@fcsc.com / Admin@123');
}

main()
  .catch((e) => {
    console.error('Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
