'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/lib/auth-context';
import Link from 'next/link';

interface Role {
  id: string;
  name: string;
  description?: string;
  _count?: { users: number };
}

interface Institution {
  id: string;
  name: string;
  code: string;
}

interface System {
  id: string;
  name: string;
  code: string;
}

export default function CreateUserPage() {
  const { toast } = useToast();
  const router = useRouter();
  const { user } = useAuth();
  const [roles, setRoles] = useState<Role[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [systems, setSystems] = useState<System[]>([]);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [institutionsLoading, setInstitutionsLoading] = useState(false);
  const [systemsLoading, setSystemsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    roleId: '',
    institutionId: '',
    systemId: '',
  });

  useEffect(() => {
    if (user && user.role !== 'SYSTEM_ADMIN') {
      router.push('/users');
      return;
    }
    fetchRoles();
    fetchInstitutions();
  }, [user, router]);

  const fetchRoles = async () => {
    try {
      setRolesLoading(true);
      const response = await api.get('/users/roles/all');
      setRoles(response.data);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch roles',
        variant: 'destructive',
      });
    } finally {
      setRolesLoading(false);
    }
  };

  const fetchInstitutions = async () => {
    try {
      setInstitutionsLoading(true);
      const response = await api.get('/institutions/active');
      setInstitutions(response.data);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch institutions',
        variant: 'destructive',
      });
    } finally {
      setInstitutionsLoading(false);
    }
  };

  const fetchSystems = async () => {
    try {
      setSystemsLoading(true);
      const response = await api.get('/modules');
      setSystems(response.data);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch systems',
        variant: 'destructive',
      });
    } finally {
      setSystemsLoading(false);
    }
  };

  useEffect(() => {
    const selectedRole = roles.find(r => r.id === formData.roleId);
    if (selectedRole?.name === 'TRACKING_OFFICER') {
      fetchSystems();
    } else {
      setSystems([]);
      setFormData(prev => ({ ...prev, systemId: '' }));
    }
  }, [formData.roleId, roles]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const payload = {
        ...formData,
        institutionId: formData.institutionId || undefined,
        systemId: formData.systemId || undefined,
      };
      await api.post('/users', payload);
      toast({
        title: 'Success',
        description: 'User created successfully',
      });
      router.push('/users');
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to create user',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/users">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Create New User</h1>
          <p className="text-muted-foreground">Add a new user to the system</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>User Information</CardTitle>
          <CardDescription>
            Fill in the details to create a new user account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                minLength={6}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="roleId">Role</Label>
              <Select
                value={formData.roleId}
                onValueChange={(value) => setFormData({ ...formData, roleId: value })}
                required
                disabled={rolesLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={rolesLoading ? "Loading roles..." : "Select a role"} />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="institutionId">Institution</Label>
              <Select
                value={formData.institutionId}
                onValueChange={(value) => setFormData({ ...formData, institutionId: value })}
                disabled={institutionsLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={institutionsLoading ? "Loading institutions..." : "Select an institution"} />
                </SelectTrigger>
                <SelectContent>
                  {institutions.map((institution) => (
                    <SelectItem key={institution.id} value={institution.id}>
                      {institution.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {roles.find(r => r.id === formData.roleId)?.name === 'TRACKING_OFFICER' && (
              <div className="space-y-2">
                <Label htmlFor="systemId">System (for issue assignment)</Label>
                <Select
                  value={formData.systemId}
                  onValueChange={(value) => setFormData({ ...formData, systemId: value })}
                  disabled={systemsLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={systemsLoading ? "Loading systems..." : "Select a system"} />
                  </SelectTrigger>
                  <SelectContent>
                    {systems.map((system) => (
                      <SelectItem key={system.id} value={system.id}>
                        {system.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  This system will be used for assigning issues to this tracking officer
                </p>
              </div>
            )}

            <div className="flex gap-4">
              <Button type="button" variant="outline" onClick={() => router.push('/users')}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || rolesLoading || institutionsLoading}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create User'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
