'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Loader2, Plus, Search, Filter } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function IssuesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Role-based access control
  const canCreateIssue = user?.role === 'INSTITUTION_USER' || user?.role === 'INSTITUTION_HEAD' || user?.role === 'SYSTEM_ADMIN';
  const canViewAllIssues = user?.role === 'SYSTEM_ADMIN' || user?.role === 'PROJECT_MANAGER' || user?.role === 'TRACKING_OFFICER' || user?.role === 'DEVELOPER_TEAM';

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM',
    systemId: '',
    moduleId: '',
    issueTypeId: '',
    organizationName: 'FCSC',
    projectManagerId: '',
    expectedCompletionDate: '',
  });

  const [systems, setSystems] = useState<any[]>([]);
  const [issueTypes, setIssueTypes] = useState<any[]>([]);
  const [selectedSystemModules, setSelectedSystemModules] = useState<any[]>([]);
  const [projectManagers, setProjectManagers] = useState<any[]>([]);

  useEffect(() => {
    fetchIssues();
    fetchSystems();
    fetchIssueTypes();
    fetchProjectManagers();
  }, [statusFilter, priorityFilter]);

  const fetchSystems = async () => {
    try {
      const response = await api.get('/modules');
      // Store all modules - we'll filter systems and modules separately
      setSystems(response.data);
    } catch (error) {
      console.error('Failed to fetch systems:', error);
    }
  };

  const fetchIssueTypes = async () => {
    try {
      const response = await api.get('/issue-types');
      setIssueTypes(response.data);
    } catch (error) {
      console.error('Failed to fetch issue types:', error);
    }
  };

  const fetchProjectManagers = async () => {
    try {
      const response = await api.get('/users');
      // Filter users with PROJECT_MANAGER role
      const managers = response.data.filter((u: any) => u.role?.name === 'PROJECT_MANAGER');
      setProjectManagers(managers);
    } catch (error) {
      console.error('Failed to fetch project managers:', error);
    }
  };

  const handleSystemChange = (systemId: string) => {
    setFormData({ ...formData, moduleId: '', systemId, projectManagerId: '' });
    // Find modules for this system
    const system = systems.find(s => s.id === systemId);
    if (system) {
      const modules = systems.filter(m => m.name.startsWith(system.name + ' - '));
      setSelectedSystemModules(modules);
      // Auto-assign project manager from system
      if (system.projectManagerId) {
        setFormData(prev => ({ ...prev, projectManagerId: system.projectManagerId }));
      }
    } else {
      setSelectedSystemModules([]);
    }
  };

  const handleTargetSystemChange = (systemId: string) => {
    setFormData({ ...formData, projectManagerId: '' });
    // Auto-assign project manager based on system
    // For now, we'll show all project managers and let user select
    // In a real implementation, you'd have a mapping between systems and project managers
  };

  const fetchIssues = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (priorityFilter) params.append('priority', priorityFilter);
      if (searchTerm) params.append('search', searchTerm);

      const response = await api.get(`/issues?${params.toString()}`);
      let filteredIssues = response.data.data || [];
      
      // Filter issues based on user role
      if (user?.role === 'INSTITUTION_USER' || user?.role === 'INSTITUTION_HEAD') {
        // Institution users can only see their own submitted issues
        filteredIssues = filteredIssues.filter((issue: any) => issue.submittedById === user.id);
      } else if (user?.role === 'PROJECT_MANAGER') {
        // Project managers can see issues assigned to their systems
        filteredIssues = filteredIssues.filter((issue: any) => issue.projectManagerId === user.id);
      } else if (user?.role === 'TRACKING_OFFICER') {
        // Tracking officers can see issues assigned to them
        filteredIssues = filteredIssues.filter((issue: any) => issue.assignedToId === user.id);
      } else if (user?.role === 'DEVELOPER_TEAM') {
        // Developer team can see issues assigned to them
        filteredIssues = filteredIssues.filter((issue: any) => issue.assignedToId === user.id);
      }
      
      setIssues(filteredIssues);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch issues',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const payload = {
        ...formData,
        contactName: user?.firstName + ' ' + user?.lastName,
        contactEmail: user?.email,
        expectedResult: formData.description,
        actualResult: formData.description,
      };
      await api.post('/issues', payload);
      toast({
        title: 'Success',
        description: 'Issue created successfully',
      });
      setIsCreateDialogOpen(false);
      setFormData({
        title: '',
        description: '',
        priority: 'MEDIUM',
        systemId: '',
        moduleId: '',
        issueTypeId: '',
        organizationName: 'FCSC',
        projectManagerId: '',
        expectedCompletionDate: '',
      });
      fetchIssues();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to create issue',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      SUBMITTED: 'bg-blue-100 text-blue-800',
      UNDER_REVIEW: 'bg-yellow-100 text-yellow-800',
      RETURNED: 'bg-orange-100 text-orange-800',
      APPROVED: 'bg-green-100 text-green-800',
      REJECTED: 'bg-red-100 text-red-800',
      ASSIGNED: 'bg-purple-100 text-purple-800',
      IN_PROGRESS: 'bg-indigo-100 text-indigo-800',
      PENDING_VERIFICATION: 'bg-pink-100 text-pink-800',
      VERIFIED: 'bg-teal-100 text-teal-800',
      CLOSED: 'bg-gray-100 text-gray-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      CRITICAL: 'bg-red-100 text-red-800',
      HIGH: 'bg-orange-100 text-orange-800',
      MEDIUM: 'bg-yellow-100 text-yellow-800',
      LOW: 'bg-green-100 text-green-800',
    };
    return colors[priority] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Issues</h1>
          <p className="text-muted-foreground">Manage and track all issues</p>
        </div>
        {canCreateIssue && (
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Create Issue
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Issue</DialogTitle>
              <DialogDescription>
                Submit a new issue for tracking and resolution
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateIssue} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <textarea
                  id="description"
                  className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => setFormData({ ...formData, priority: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="CRITICAL">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="systemId">System</Label>
                  <Select
                    value={formData.systemId}
                    onValueChange={handleSystemChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select system" />
                    </SelectTrigger>
                    <SelectContent>
                      {systems.filter(s => !s.name.includes(' - ')).map((system) => (
                        <SelectItem key={system.id} value={system.id}>
                          {system.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="moduleId">Module</Label>
                  <Select
                    value={formData.moduleId}
                    onValueChange={(value) => setFormData({ ...formData, moduleId: value })}
                    disabled={!formData.systemId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={formData.systemId ? "Select module" : "Select system first"} />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedSystemModules.map((module) => (
                        <SelectItem key={module.id} value={module.id}>
                          {module.name.replace(systems.find(s => s.id === formData.systemId)?.name + ' - ' || '', '')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="issueTypeId">Issue Type</Label>
                  <Select
                    value={formData.issueTypeId}
                    onValueChange={(value) => setFormData({ ...formData, issueTypeId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select issue type" />
                    </SelectTrigger>
                    <SelectContent>
                      {issueTypes.map((issueType) => (
                        <SelectItem key={issueType.id} value={issueType.id}>
                          {issueType.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="organizationName">Organization Name</Label>
                  <Input
                    id="organizationName"
                    value={formData.organizationName}
                    onChange={(e) => setFormData({ ...formData, organizationName: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="projectManagerId">Project Manager</Label>
                  <Select
                    value={formData.projectManagerId}
                    onValueChange={(value) => setFormData({ ...formData, projectManagerId: value })}
                    disabled={!formData.systemId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={formData.systemId ? "Select project manager" : "Select system first"} />
                    </SelectTrigger>
                    <SelectContent>
                      {projectManagers.map((manager) => (
                        <SelectItem key={manager.id} value={manager.id}>
                          {manager.firstName} {manager.lastName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="expectedCompletionDate">Expected Completion Date (Optional)</Label>
                <Input
                  id="expectedCompletionDate"
                  type="date"
                  value={formData.expectedCompletionDate}
                  onChange={(e) => setFormData({ ...formData, expectedCompletionDate: e.target.value })}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Issue'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 md:flex-row">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search issues..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && fetchIssues()}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Statuses</SelectItem>
                <SelectItem value="SUBMITTED">Submitted</SelectItem>
                <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
                <SelectItem value="ASSIGNED">Assigned</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="PENDING_VERIFICATION">Pending Verification</SelectItem>
                <SelectItem value="VERIFIED">Verified</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Priorities</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="CRITICAL">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Issues List */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : issues.length === 0 ? (
        <Card>
          <CardContent className="flex h-64 items-center justify-center">
            <p className="text-muted-foreground">No issues found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {issues.map((issue) => (
            <Card key={issue.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => router.push(`/issues/${issue.id}`)}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg">{issue.title}</CardTitle>
                    <CardDescription>
                      {issue.trackingNumber} • {issue.category}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusColor(issue.status)}`}>
                      {issue.status.replace('_', ' ')}
                    </span>
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getPriorityColor(issue.priority)}`}>
                      {issue.priority}
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {issue.description}
                </p>
                <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
                  <span>Created: {new Date(issue.createdAt).toLocaleDateString()}</span>
                  {issue.dueDate && (
                    <span>Due: {new Date(issue.dueDate).toLocaleDateString()}</span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
