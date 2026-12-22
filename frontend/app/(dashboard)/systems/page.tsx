'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Loader2, Plus, Search, Edit, Trash2, Monitor } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function SystemsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [modules, setModules] = useState<any[]>([]);
  const [issueTypes, setIssueTypes] = useState<any[]>([]);
  const [projectManagers, setProjectManagers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateModuleDialogOpen, setIsCreateModuleDialogOpen] = useState(false);
  const [isCreateIssueTypeDialogOpen, setIsCreateIssueTypeDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedSystem, setSelectedSystem] = useState<any>(null);
  const [isSystemDetailDialogOpen, setIsSystemDetailDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  // Role-based access control
  const canManageSystems = user?.role === 'SYSTEM_ADMIN' || user?.role === 'PROJECT_MANAGER';
  const canCreateSystem = user?.role === 'SYSTEM_ADMIN';
  const canCreateIssueType = user?.role === 'SYSTEM_ADMIN';
  const [editSystemData, setEditSystemData] = useState({
    name: '',
    description: '',
    projectManagerId: '',
  });
  const [editModules, setEditModules] = useState<any[]>([]);

  const [moduleFormData, setModuleFormData] = useState({
    name: '',
    description: '',
    projectManagerId: '',
    modules: [{ name: '', description: '' }],
  });

  const [issueTypeFormData, setIssueTypeFormData] = useState({
    name: '',
    description: '',
  });

  useEffect(() => {
    fetchModules();
    fetchIssueTypes();
    fetchProjectManagers();
  }, []);

  const fetchModules = async () => {
    try {
      setLoading(true);
      const response = await api.get('/modules');
      setModules(response.data);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch modules',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchIssueTypes = async () => {
    try {
      const response = await api.get('/issue-types');
      setIssueTypes(response.data);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch issue types',
        variant: 'destructive',
      });
    }
  };

  const fetchProjectManagers = async () => {
    try {
      const response = await api.get('/users');
      // Filter users with PROJECT_MANAGER role
      const managers = response.data.filter((u: any) => u.role?.name === 'PROJECT_MANAGER');
      setProjectManagers(managers);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch project managers',
        variant: 'destructive',
      });
    }
  };

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Create the system first
      const systemResponse = await api.post('/modules', {
        name: moduleFormData.name,
        description: moduleFormData.description,
      });

      // Create modules for the system
      if (moduleFormData.modules.length > 0 && moduleFormData.modules[0].name) {
        for (const module of moduleFormData.modules) {
          if (module.name) {
            await api.post('/modules', {
              name: `${moduleFormData.name} - ${module.name}`,
              description: module.description,
            });
          }
        }
      }

      toast({
        title: 'Success',
        description: 'System created successfully',
      });
      setIsCreateModuleDialogOpen(false);
      setModuleFormData({ name: '', description: '', projectManagerId: '', modules: [{ name: '', description: '' }] });
      fetchModules();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to create system',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateIssueType = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await api.post('/issue-types', issueTypeFormData);
      toast({
        title: 'Success',
        description: 'Issue type created successfully',
      });
      setIsCreateIssueTypeDialogOpen(false);
      setIssueTypeFormData({ name: '', description: '' });
      fetchIssueTypes();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to create issue type',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteModule = async (id: string) => {
    if (!confirm('Are you sure you want to delete this module?')) return;

    try {
      await api.delete(`/modules/${id}`);
      toast({
        title: 'Success',
        description: 'Module deleted successfully',
      });
      fetchModules();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete module',
        variant: 'destructive',
      });
    }
  };

  const handleSystemClick = (system: any) => {
    setSelectedSystem(system);
    setEditSystemData({
      name: system.name,
      description: system.description || '',
      projectManagerId: system.projectManagerId || '',
    });
    // Get modules that belong to this system (modules with name starting with system name)
    const systemModules = modules.filter(m => m.name.startsWith(system.name + ' - '));
    setEditModules(systemModules.map(m => ({
      id: m.id,
      name: m.name.replace(system.name + ' - ', ''),
      description: m.description || '',
    })));
    setIsEditMode(false);
    setIsSystemDetailDialogOpen(true);
  };

  const handleUpdateSystem = async () => {
    if (!selectedSystem) return;
    setIsSubmitting(true);

    try {
      // Update system
      await api.patch(`/modules/${selectedSystem.id}`, {
        name: editSystemData.name,
        description: editSystemData.description,
        projectManagerId: editSystemData.projectManagerId || undefined,
      });

      // Update existing modules
      for (const module of editModules) {
        if (module.id) {
          await api.patch(`/modules/${module.id}`, {
            name: `${editSystemData.name} - ${module.name}`,
            description: module.description,
          });
        }
      }

      toast({
        title: 'Success',
        description: 'System updated successfully',
      });
      setIsEditMode(false);
      fetchModules();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to update system',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddModuleInEdit = () => {
    setEditModules([...editModules, { name: '', description: '' }]);
  };

  const handleRemoveModuleInEdit = (index: number) => {
    setEditModules(editModules.filter((_, i) => i !== index));
  };

  const handleCreateNewModuleInEdit = async (module: any) => {
    if (!selectedSystem || !module.name) return;

    try {
      await api.post('/modules', {
        name: `${editSystemData.name} - ${module.name}`,
        description: module.description,
      });
      toast({
        title: 'Success',
        description: 'Module created successfully',
      });
      fetchModules();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to create module',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteIssueType = async (id: string) => {
    if (!confirm('Are you sure you want to delete this issue type?')) return;

    try {
      await api.delete(`/issue-types/${id}`);
      toast({
        title: 'Success',
        description: 'Issue type deleted successfully',
      });
      fetchIssueTypes();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete issue type',
        variant: 'destructive',
      });
    }
  };

  const filteredModules = modules.filter(module =>
    module.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    module.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Systems</h1>
          <p className="text-muted-foreground">Manage systems and issue types</p>
        </div>
        <div className="flex gap-2">
          {canCreateSystem && (
            <Dialog open={isCreateModuleDialogOpen} onOpenChange={setIsCreateModuleDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create System
                </Button>
              </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New System</DialogTitle>
                <DialogDescription>
                  Add a new system to the platform
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateModule} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">System Name</Label>
                  <Input
                    id="name"
                    value={moduleFormData.name}
                    onChange={(e) => setModuleFormData({ ...moduleFormData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">System Description</Label>
                  <textarea
                    id="description"
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={moduleFormData.description}
                    onChange={(e) => setModuleFormData({ ...moduleFormData, description: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="projectManagerId">Project Manager</Label>
                  <Select
                    value={moduleFormData.projectManagerId}
                    onValueChange={(value) => setModuleFormData({ ...moduleFormData, projectManagerId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select project manager" />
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

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Modules</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setModuleFormData({
                        ...moduleFormData,
                        modules: [...moduleFormData.modules, { name: '', description: '' }]
                      })}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Module
                    </Button>
                  </div>
                  {moduleFormData.modules.map((module, index) => (
                    <div key={index} className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Module {index + 1}</span>
                        {moduleFormData.modules.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const newModules = moduleFormData.modules.filter((_, i) => i !== index);
                              setModuleFormData({ ...moduleFormData, modules: newModules });
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`module-name-${index}`}>Module Name</Label>
                        <Input
                          id={`module-name-${index}`}
                          value={module.name}
                          onChange={(e) => {
                            const newModules = [...moduleFormData.modules];
                            newModules[index].name = e.target.value;
                            setModuleFormData({ ...moduleFormData, modules: newModules });
                          }}
                          placeholder="Enter module name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`module-description-${index}`}>Module Description</Label>
                        <textarea
                          id={`module-description-${index}`}
                          className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                          value={module.description}
                          onChange={(e) => {
                            const newModules = [...moduleFormData.modules];
                            newModules[index].description = e.target.value;
                            setModuleFormData({ ...moduleFormData, modules: newModules });
                          }}
                          placeholder="Enter module description"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsCreateModuleDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      'Create System'
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          )}
          {canCreateIssueType && (
            <Dialog open={isCreateIssueTypeDialogOpen} onOpenChange={setIsCreateIssueTypeDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Issue Type
                </Button>
              </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Issue Type</DialogTitle>
                <DialogDescription>
                  Add a new issue type to the system
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateIssueType} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="issueTypeName">Name</Label>
                  <Input
                    id="issueTypeName"
                    value={issueTypeFormData.name}
                    onChange={(e) => setIssueTypeFormData({ ...issueTypeFormData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="issueTypeDescription">Description</Label>
                  <textarea
                    id="issueTypeDescription"
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={issueTypeFormData.description}
                    onChange={(e) => setIssueTypeFormData({ ...issueTypeFormData, description: e.target.value })}
                  />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsCreateIssueTypeDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      'Create Issue Type'
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          )}
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search systems..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Systems List */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Systems</h2>
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : filteredModules.length === 0 ? (
          <Card>
            <CardContent className="flex h-64 items-center justify-center">
              <p className="text-muted-foreground">No systems found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredModules.map((module) => (
              <Card
                key={module.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => handleSystemClick(module)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Monitor className="h-8 w-8 text-primary" />
                      <div>
                        <CardTitle className="text-lg">{module.name}</CardTitle>
                        <CardDescription>{module.code}</CardDescription>
                      </div>
                    </div>
                    {canManageSystems && (
                      <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon">
                          <Edit className="h-4 w-4" />
                        </Button>
                        {canCreateSystem && (
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteModule(module.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    {module.description && (
                      <p className="text-muted-foreground">{module.description}</p>
                    )}
                    <div className="flex gap-4 pt-2">
                      <span className="text-sm text-muted-foreground">
                        Issues: {module._count?.issues || 0}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Issue Types List */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Issue Types</h2>
        {issueTypes.length === 0 ? (
          <Card>
            <CardContent className="flex h-64 items-center justify-center">
              <p className="text-muted-foreground">No issue types found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {issueTypes.map((issueType) => (
              <Card key={issueType.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{issueType.name}</CardTitle>
                      <CardDescription>{issueType.description}</CardDescription>
                    </div>
                    {canCreateIssueType && (
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteIssueType(issueType.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4 text-sm text-muted-foreground">
                    <span>Issues: {issueType._count?.issues || 0}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* System Detail Dialog */}
      <Dialog open={isSystemDetailDialogOpen} onOpenChange={setIsSystemDetailDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isEditMode ? 'Edit System' : 'System Details'}</DialogTitle>
            <DialogDescription>
              {isEditMode ? 'Edit system and module information' : 'View system and module information'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            {isEditMode ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="edit-system-name">System Name</Label>
                  <Input
                    id="edit-system-name"
                    value={editSystemData.name}
                    onChange={(e) => setEditSystemData({ ...editSystemData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-system-description">System Description</Label>
                  <textarea
                    id="edit-system-description"
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={editSystemData.description}
                    onChange={(e) => setEditSystemData({ ...editSystemData, description: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-project-manager">Project Manager</Label>
                  <Select
                    value={editSystemData.projectManagerId}
                    onValueChange={(value) => setEditSystemData({ ...editSystemData, projectManagerId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select project manager" />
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

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Modules</Label>
                    <Button type="button" variant="outline" size="sm" onClick={handleAddModuleInEdit}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Module
                    </Button>
                  </div>
                  {editModules.map((module, index) => (
                    <div key={index} className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Module {index + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveModuleInEdit(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`edit-module-name-${index}`}>Module Name</Label>
                        <Input
                          id={`edit-module-name-${index}`}
                          value={module.name}
                          onChange={(e) => {
                            const newModules = [...editModules];
                            newModules[index].name = e.target.value;
                            setEditModules(newModules);
                          }}
                          placeholder="Enter module name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`edit-module-description-${index}`}>Module Description</Label>
                        <textarea
                          id={`edit-module-description-${index}`}
                          className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                          value={module.description}
                          onChange={(e) => {
                            const newModules = [...editModules];
                            newModules[index].description = e.target.value;
                            setEditModules(newModules);
                          }}
                          placeholder="Enter module description"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <Label>System Name</Label>
                  <p className="text-lg font-semibold">{selectedSystem?.name}</p>
                </div>
                <div className="space-y-2">
                  <Label>System Description</Label>
                  <p className="text-muted-foreground">{selectedSystem?.description || 'No description'}</p>
                </div>
                <div className="space-y-2">
                  <Label>System Code</Label>
                  <p className="text-muted-foreground">{selectedSystem?.code}</p>
                </div>
                <div className="space-y-2">
                  <Label>Project Manager</Label>
                  <p className="text-muted-foreground">
                    {selectedSystem?.projectManagerId 
                      ? projectManagers.find(pm => pm.id === selectedSystem.projectManagerId)?.firstName + ' ' + projectManagers.find(pm => pm.id === selectedSystem.projectManagerId)?.lastName
                      : 'Not assigned'}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Issues Count</Label>
                  <p className="text-muted-foreground">{selectedSystem?._count?.issues || 0}</p>
                </div>

                <div className="space-y-4">
                  <Label>Modules ({editModules.length})</Label>
                  {editModules.length === 0 ? (
                    <p className="text-muted-foreground">No modules found for this system</p>
                  ) : (
                    <div className="space-y-3">
                      {editModules.map((module, index) => (
                        <div key={index} className="border rounded-lg p-4 space-y-2">
                          <h4 className="font-medium">{module.name}</h4>
                          {module.description && (
                            <p className="text-sm text-muted-foreground">{module.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            {isEditMode ? (
              <>
                <Button type="button" variant="outline" onClick={() => setIsEditMode(false)}>
                  Cancel
                </Button>
                <Button onClick={handleUpdateSystem} disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={() => setIsSystemDetailDialogOpen(false)}>
                  Close
                </Button>
                <Button onClick={() => setIsEditMode(true)}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
